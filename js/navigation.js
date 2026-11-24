'use strict';

(() => {
  const pages = [...document.querySelectorAll('main > [data-page]')];
  if (!pages.length) return;

  const navigation = [...document.querySelectorAll('[data-nav]')];
  const titles = {
    home: 'RareForm Creative — Form Meets Motion',
    work: 'Selected Work — RareForm Creative',
    services: 'Services — RareForm Creative',
    studio: 'Our Studio — RareForm Creative',
    contact: 'Start a Project — RareForm Creative'
  };
  const descriptions = {
    home: 'An independent creative studio for brand identity, graphic design, and video editing, working worldwide.',
    work: 'Explore logo design, brand identity, graphic design, and video editing projects from RareForm Creative.',
    services: 'Brand identity, graphic design, and video editing services from RareForm Creative.',
    studio: 'Meet the people, principles, and process behind RareForm Creative.',
    contact: 'Tell RareForm Creative about your next design, branding, or video project.'
  };
  let activePage;

  function resolveRoute() {
    const hash = location.hash;
    if (hash.startsWith('#project/')) return { page: 'work', project: true };

    let id;
    try {
      id = decodeURIComponent(hash.slice(1));
    } catch {
      id = '';
    }

    if (id === 'main') return { page: activePage || 'home', target: document.getElementById('main') };
    if (!id || id === 'top') return { page: 'home' };

    const target = document.getElementById(id);
    const page = target?.closest('[data-page]')?.dataset.page;
    return page ? { page, target } : { page: 'home' };
  }

  function renderPage(initial = false) {
    const route = resolveRoute();
    const changed = route.page !== activePage;
    activePage = route.page;
    const current = pages.find(page => page.dataset.page === activePage);
    const routeHash = location.hash;

    pages.forEach(page => {
      page.hidden = page !== current;
    });
    document.body.dataset.activePage = activePage;
    document.body.dataset.pageTitle = titles[activePage];
    if (!route.project) document.title = titles[activePage];
    document.querySelector('meta[name="description"]')?.setAttribute('content', descriptions[activePage]);

    navigation.forEach(link => {
      const selected = link.dataset.nav === activePage;
      link.classList.toggle('active', selected);
      if (selected) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });

    const brand = document.querySelector('.site-header .brand');
    if (activePage === 'home') brand?.setAttribute('aria-current', 'page');
    else brand?.removeAttribute('aria-current');
    document.querySelector('.back-top')?.setAttribute('href', '#' + activePage);

    window.dispatchEvent(new CustomEvent('rareform:pagechange', { detail: { page: activePage } }));

    requestAnimationFrame(() => {
      if (location.hash !== routeHash) return;
      const nestedTarget = route.target && route.target !== current;
      if (nestedTarget) {
        route.target.scrollIntoView({ behavior: 'instant', block: 'start' });
      } else if (changed || initial || !route.project) {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }

      if (changed && !initial && !route.project) {
        const heading = current.querySelector('h1');
        heading?.setAttribute('tabindex', '-1');
        heading?.focus({ preventScroll: true });
      }
    });
  }

  // Keep native hash history so Back, Forward, and copied links select the same view.
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (link.hash.startsWith('#project/')) return;

    event.preventDefault();
    if (location.hash === link.hash) renderPage();
    else location.hash = link.hash;
  });

  window.addEventListener('hashchange', () => renderPage());
  window.addEventListener('load', () => renderPage(true));
  renderPage(true);
})();
