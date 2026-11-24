'use strict';

(() => {
  const header = document.getElementById('site-header');
  const toggle = document.getElementById('menu-toggle');
  const mobile = document.getElementById('mobile-nav');

  function closeMenu(returnFocus = false) {
    toggle?.setAttribute('aria-expanded', 'false');
    toggle?.setAttribute('aria-label', 'Open menu');
    toggle?.classList.remove('open');
    if (mobile) mobile.hidden = true;
    document.body.classList.remove('menu-open');
    if (returnFocus) toggle?.focus();
  }

  toggle?.addEventListener('click', () => {
    const open = toggle.getAttribute('aria-expanded') !== 'true';
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    toggle.classList.toggle('open', open);
    if (mobile) mobile.hidden = !open;
    document.body.classList.toggle('menu-open', open);
    if (open) mobile?.querySelector('a')?.focus();
  });

  mobile?.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => closeMenu());
  });

  window.addEventListener('keydown', event => {
    if (event.key === 'Escape' && toggle?.getAttribute('aria-expanded') === 'true') {
      closeMenu(true);
    }
  });

  function updateHeader() {
    const page = document.body.dataset.activePage;
    header?.classList.toggle('scrolled', (page && page !== 'home') || window.scrollY > 20);
  }

  window.addEventListener('scroll', updateHeader, { passive: true });
  window.addEventListener('rareform:pagechange', () => {
    closeMenu();
    updateHeader();
  });
  window.addEventListener('resize', () => {
    if (window.innerWidth > 1000) closeMenu();
    updateHeader();
  });
  updateHeader();

  document.querySelectorAll('.year').forEach(element => {
    element.textContent = String(new Date().getFullYear());
  });

  const items = [...document.querySelectorAll('.reveal')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window && !reducedMotion) {
    const observer = new IntersectionObserver((entries, instance) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('visible');
        instance.unobserve(entry.target);
      });
    }, { threshold: 0.12 });
    items.forEach(element => observer.observe(element));
  } else {
    items.forEach(element => element.classList.add('visible'));
  }
})();
