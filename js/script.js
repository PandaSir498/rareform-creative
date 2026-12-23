'use strict';

const editorMode = new URLSearchParams(location.search).get('studio') === '1';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
document.documentElement.toggleAttribute('data-editor', editorMode);

// Apply the saved theme before the stylesheet loads.
(() => {
  const root = document.documentElement;
  // The separate local project editor owns its own presentation.
  if (editorMode) return;

  const storageKey = 'rareform-theme';
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  let preference;
  let button;

  function readPreference() {
    try {
      const stored = localStorage.getItem(storageKey);
      return stored === 'dark' || stored === 'light' ? stored : null;
    } catch {
      return null;
    }
  }

  function applyTheme(theme) {
    const dark = theme === 'dark';
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#151613' : '#fcfcfb');
    if (button) {
      button.setAttribute('aria-pressed', String(dark));
      button.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
      button.querySelector('.theme-toggle-label').textContent = dark ? 'Dark' : 'Light';
    }
  }

  function resolveTheme() {
    applyTheme(preference || (systemTheme.matches ? 'dark' : 'light'));
  }

  preference = readPreference();
  // Runs before styles load so a saved dark theme never flashes light.
  resolveTheme();

  systemTheme.addEventListener('change', () => {
    if (!preference) resolveTheme();
  });
  window.addEventListener('storage', event => {
    if (event.key === storageKey || event.key === null) {
      preference = readPreference();
      resolveTheme();
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    button = document.getElementById('theme-toggle');
    if (!button) return;
    resolveTheme();
    button.hidden = false;
    button.addEventListener('click', () => {
      preference = root.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(preference);
      try { localStorage.setItem(storageKey, preference); } catch {
        // Switching still works when browser storage is unavailable.
      }
    });
  });
})();

function setupNavigation() {
  const pages = [...document.querySelectorAll('main > [data-page]')];
  const homeTitle = document.title;
  const backTop = document.querySelector('.back-top');
  const accent = document.querySelector('.page-accent');
  let activePage;
  let sweep;

  function navigate(event) {
    const hash = location.hash.slice(1);
    const project = hash.startsWith('project/');
    const target = document.getElementById(hash);
    // Keep the underlying page and scroll position while reading a case study.
    if (project && activePage) return;
    if (!project) document.querySelector('#project-dialog[open]')?.close();
    const page = project
      ? document.getElementById('work')
      : target?.closest('[data-page]') || pages[0];

    const changed = page !== activePage;
    activePage = page;
    if (changed) {
      pages.forEach(section => { section.hidden = section !== page; });
      sweep?.cancel();
      if (!reducedMotion.matches) {
        sweep = accent.animate?.([
          { transform: 'scaleX(0)', opacity: 1 },
          { transform: 'scaleX(1)', opacity: 1, offset: .7 },
          { transform: 'scaleX(1)', opacity: 0 }
        ], { duration: 560, easing: 'cubic-bezier(.2,.65,.3,1)' });
      }
    }
    document.body.dataset.activePage = page.id;
    document.title = page.dataset.title || homeTitle;
    document.body.dataset.pageTitle = document.title;
    backTop.href = '#' + page.id;
    document.querySelectorAll('[data-nav]').forEach(link => {
      const selected = link.dataset.nav === page.id;
      link.classList.toggle('active', selected);
      if (selected) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    window.dispatchEvent(new CustomEvent('rareform:pagechange', { detail: { changed } }));
    if (project) return;
    if (event?.oldURL && new URL(event.oldURL).hash.startsWith('#project/') && !changed) return;
    const destination = target && page.contains(target) ? target : page;
    if (event) {
      if (!destination.hasAttribute('tabindex')) destination.tabIndex = -1;
      destination.focus({ preventScroll: true });
    }
    if (event || hash) {
      const behavior = changed || reducedMotion.matches ? 'instant' : 'smooth';
      if (destination === page) {
        window.scrollTo({ top: 0, behavior });
      } else {
        destination.scrollIntoView({ behavior });
        // A font swap can move a deep link behind the fixed navigation.
        if (!event) {
          const start = window.scrollY;
          document.fonts.ready.then(() => {
            if (location.hash === '#' + hash && Math.abs(window.scrollY - start) < 2) {
              destination.scrollIntoView({ behavior: 'instant' });
            }
          });
        }
      }
    }
  }

  document.querySelector('.skip-link').addEventListener('click', event => {
    event.preventDefault();
    document.getElementById('main').focus();
  });
  window.addEventListener('hashchange', navigate);
  navigate();
}

document.addEventListener('DOMContentLoaded', () => {
  if (editorMode) {
    setupEditor();
    return;
  }
  setupShared();
  setupPortfolio();
  setupNavigation();
  setupProject();
  setupContact();
});

// A brief press for mouse, touch and keyboard, including dynamically added cards.
function setupPressFeedback() {
  const presses = new WeakMap();
  function press(event) {
    if (reducedMotion.matches || event.button !== 0 || !event.isPrimary) return;
    animatePress(event.target);
  }
  function animatePress(target) {
    const control = target.closest('button:enabled, a[href]');
    if (!control?.animate) return;
    const scale = control.matches('.project-link, .home-service, .service-tile, .mobile-nav a') ? .986 : .955;
    presses.get(control)?.cancel();
    presses.set(control, control.animate([
      { scale: 1 }, { scale, offset: .28 }, { scale: 1 }
    ], { duration: 260, easing: 'ease-out' }));
  }
  document.addEventListener('pointerdown', press, { passive: true });
  document.addEventListener('keydown', event => {
    if (event.repeat || reducedMotion.matches) return;
    if (event.key === 'Enter' || (event.key === ' ' && event.target.matches('button'))) {
      animatePress(event.target);
    }
  });
}

function setupShared() {
  setupPressFeedback();
  const header = document.getElementById('site-header');
  const toggle = document.getElementById('menu-toggle');
  const mobile = document.getElementById('mobile-nav');
  const menuBackground = [...document.querySelectorAll('main, .site-footer, .site-header .brand')];
  const originalInert = new Map();

  function isolateMenu(open) {
    menuBackground.forEach(element => {
      if (open) {
        originalInert.set(element, element.inert);
        element.inert = true;
      } else if (originalInert.has(element)) {
        element.inert = originalInert.get(element);
      }
    });
    if (!open) originalInert.clear();
  }

  function closeMenu(returnFocus = false) {
    isolateMenu(false);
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
    isolateMenu(open);
    if (open) mobile?.querySelector('a')?.focus();
  });

  mobile?.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => closeMenu());
  });

  window.addEventListener('keydown', event => {
    if (toggle?.getAttribute('aria-expanded') !== 'true') return;
    if (event.key === 'Escape') {
      closeMenu(true);
    } else if (event.key === 'Tab') {
      const controls = [...document.querySelectorAll('.nav-actions button:not([hidden])'), ...mobile.querySelectorAll('a[href]')];
      const first = controls[0];
      const last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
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
    if (window.innerWidth > 1000 && toggle?.getAttribute('aria-expanded') === 'true') {
      const menuHadFocus = mobile?.contains(document.activeElement) || document.activeElement === toggle;
      closeMenu();
      if (menuHadFocus) document.querySelector('.desktop-nav [aria-current="page"], .site-header .brand')?.focus();
    }
    updateHeader();
  });
  updateHeader();

  document.querySelectorAll('.year').forEach(element => {
    element.textContent = String(new Date().getFullYear());
  });

  // Animate once on entry. Content stays visible even if observation is delayed.
  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        if (reducedMotion.matches || entry.target.matches(':focus-within')) continue;
        entry.target.animate?.([
          { opacity: .35, translate: '0 14px' }, { opacity: 1, translate: '0 0' }
        ], { duration: 480, easing: 'cubic-bezier(.22,1,.36,1)' });
      }
    });
    document.querySelectorAll('.reveal').forEach(item => observer.observe(item));
  }
}

// Cards and case studies use the same snapshot, including on direct project links.
let projectsPromise;
function loadProjects() {
  if (!projectsPromise) {
    projectsPromise = fetch('data/projects.json', { cache: 'no-cache' })
      .then(response => {
        if (!response.ok) throw new Error('Unable to load projects');
        return response.json();
      })
      .then(data => (Array.isArray(data.projects) ? data.projects : [])
        .filter(project => project.visible !== false)
        .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured))))
      .catch(error => {
        projectsPromise = undefined;
        throw error;
      });
  }
  return projectsPromise;
}

function setupPortfolio() {
  const grid = document.getElementById('all-projects');
  const references = document.getElementById('video-references');
  const videos = [...references.querySelectorAll('video')];
  function pauseVideos(except) {
    videos.forEach(video => { if (video !== except) video.pause(); });
  }
  videos.forEach(video => video.addEventListener('play', () => pauseVideos(video)));
  document.getElementById('project-dialog').addEventListener('showproject', () => pauseVideos());
  window.addEventListener('pagehide', () => pauseVideos());
  const featured = document.getElementById('home-projects');
  if (!grid) return;

  const buttons = [...document.querySelectorAll('[data-filter]')];
  const count = document.getElementById('project-count');
  let projects = [];
  let loading = true;
  let failed = false;
  let filter = 'All';

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function projectCard(project) {
    const article = element('article', 'project-card studio-work-card');
    article.classList.toggle('is-featured', Boolean(project.featured));
    const previewStyle = ['wide', 'tilted', 'offset'].includes(project.previewStyle) ? project.previewStyle : '';
    if (previewStyle) article.classList.add('work-' + previewStyle);
    const hasVideo = Boolean(project.videoFile || project.videoUrl);
    article.classList.toggle('is-video', hasVideo || project.category === 'Video Editing');
    const link = element('a', 'project-link studio-work-link');
    link.href = '#project/' + encodeURIComponent(project.slug);
    link.setAttribute('aria-label', 'View the ' + project.title + ' project');

    const visual = element('div', 'studio-work-visual');
    if (previewStyle !== 'wide' && !project.featured) visual.classList.add('studio-work-portrait');
    if (project.cover) {
      const image = new Image();
      image.src = project.cover;
      image.alt = project.coverAlt || project.title + ' — project cover';
      image.loading = 'lazy';
      image.decoding = 'async';
      visual.append(image);
    } else {
      const symbol = element('span', 'project-placeholder', 'R.');
      symbol.setAttribute('aria-hidden', 'true');
      visual.append(symbol);
    }
    const open = element('span', 'studio-work-open', 'View case study');
    open.setAttribute('aria-hidden', 'true');
    visual.append(open);
    if (hasVideo) visual.append(element('span', 'project-play', 'Watch project'));

    const info = element('div', 'studio-work-info');
    const year = project.year ? ' / ' + project.year : '';
    info.append(element('p', 'studio-work-meta', (project.category || 'Creative project') + year));
    info.append(element('h3', '', project.title));
    if (project.previewText || project.summary) info.append(element('p', '', project.previewText || project.summary));

    link.append(visual, info);
    article.append(link);
    return article;
  }

  function emptyState(failed = false) {
    const container = element('div', 'empty-showcase');
    const visual = element('div', 'empty-visual');
    visual.setAttribute('aria-hidden', 'true');
    const mark = new Image(144, 176);
    mark.src = 'assets/brand/rareform-mark.png';
    mark.alt = '';
    visual.append(mark);

    const copy = element('div', 'empty-copy');
    const filtered = projects.length > 0;
    copy.append(element('span', 'kicker', 'WORK / THE STUDIO'));
    const title = failed
      ? 'Our work could not load.'
      : filtered ? 'More work is taking shape.' : 'Great work is taking shape.';
    const message = failed
      ? 'Please refresh the page, or get in touch to discuss your project.'
      : filtered
        ? 'There are no published projects in this category yet. Explore another category or tell us about your idea.'
        : 'Our selected projects will be published here as our studio portfolio is prepared. Have a project in mind? We can talk now.';
    copy.append(element('h3', '', title), element('p', '', message));

    const link = element('a', 'text-link light', 'Start a conversation');
    link.href = '#contact';
    copy.append(link);
    container.append(visual, copy);
    return container;
  }

  function render() {
    const visible = projects.filter(project => filter === 'All' || project.category === filter);
    references.hidden = filter !== 'All' && filter !== 'Video Editing';
    if (references.hidden) pauseVideos();
    grid.hidden = filter === 'Video Editing' && !visible.length;
    if (!loading) {
      grid.replaceChildren(...(visible.length ? visible.map(projectCard) : [emptyState(failed)]));
      grid.setAttribute('aria-busy', 'false');
      if (count) count.textContent = String(projects.length + videos.length).padStart(2, '0');
    }

    buttons.forEach(button => {
      const active = button.dataset.filter === filter;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  function syncReferences(event) {
    if (document.body.dataset.activePage !== 'work') {
      pauseVideos();
      return;
    }
    const nextFilter = location.hash === '#video-references' ? 'Video Editing' : 'All';
    if (filter === nextFilter || (!event.detail.changed && nextFilter === 'All')) return;
    filter = nextFilter;
    render();
  }
  window.addEventListener('rareform:pagechange', syncReferences);

  buttons.forEach(button => {
    button.addEventListener('click', () => {
      if (filter === button.dataset.filter) return;
      if (location.hash === '#video-references') history.replaceState(null, '', '#work');
      filter = button.dataset.filter;
      render();
    });
  });

  loadProjects()
    .then(items => {
      projects = items;
      loading = false;
      if (projects.length) featured.replaceChildren(...projects.slice(0, 3).map(projectCard));
      else featured.closest('.home-work').hidden = true;
      render();
    })
    .catch(error => {
      console.warn('Portfolio loading issue', error);
      loading = false;
      failed = true;
      featured.closest('.home-work').hidden = true;
      render();
    });
}

function setupProject() {
  const dialog = document.getElementById('project-dialog');
  const root = document.getElementById('project-view');
  if (!dialog || !root) return;

  const initialTitle = document.title;
  let previousHash = '#work';
  let originLink;
  let originScroll = 0;
  let request = 0;

  document.addEventListener('click', event => {
    const link = event.target.closest('.project-link');
    if (!link || event.defaultPrevented || event.button !== 0 ||
        event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    originLink = link;
    originScroll = window.scrollY;
    // Mark only in-page opens. Direct links must never send a visitor off site.
    history.pushState({ fromGallery: true }, '', link.hash);
    routeProject();
  });

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function paragraph(parent, text) {
    if (text) parent.append(element('p', '', text));
  }

  function embedUrl(value) {
    let url;
    try {
      url = new URL(value);
      if (!['https:', 'http:'].includes(url.protocol)) return '';
    } catch {
      return '';
    }

    const host = url.hostname.toLowerCase().replace(/^www\./, '');
    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtu.be') {
      const id = host === 'youtu.be'
        ? url.pathname.slice(1)
        : url.pathname.match(/^\/(?:shorts|embed)\/([a-zA-Z0-9_-]{11})(?:\/|$)/)?.[1] || url.searchParams.get('v');
      return /^[a-zA-Z0-9_-]{11}$/.test(id || '')
        ? 'https://www.youtube-nocookie.com/embed/' + id
        : '';
    }
    if (host === 'vimeo.com') {
      const id = url.pathname.match(/^\/(\d+)/)?.[1];
      return id ? 'https://player.vimeo.com/video/' + id : '';
    }
    return '';
  }

  function showMessage(title, description) {
    const container = element('div', 'container project-message');
    const heading = element('h2', '', title);
    heading.id = 'project-title';
    container.append(heading);
    paragraph(container, description);
    root.replaceChildren(container);
  }

  function render(project) {
    const hero = element('section', 'project-page-hero');
    const container = element('div', 'container');
    container.append(element('span', 'project-eyebrow', project.category || 'Creative project'));

    const title = element('h2', '', project.title);
    title.id = 'project-title';
    container.append(title);
    const meta = element('div', 'project-page-meta');
    meta.append(
      element('span', '', project.role || project.category || 'Creative work'),
      element('span', '', project.year || '')
    );
    container.append(meta);
    hero.append(container);
    root.replaceChildren(hero);

    if (project.cover) {
      const media = element('div', 'project-hero-media');
      if (project.previewStyle === 'wide') media.classList.add('brand-board');
      const image = new Image();
      image.src = project.cover;
      image.alt = project.coverAlt || project.title + ' featured image';
      media.append(image);
      root.append(media);
    }

    const section = element('section', 'project-case-section');
    const inner = element('div', 'container');
    const columns = element('div', 'project-case-grid');
    columns.append(element('h3', '', 'Inside the project.'));
    const copy = element('div', 'copy');
    [project.summary, project.brief, project.direction].forEach(text => paragraph(copy, text));
    if (project.deliverables) paragraph(copy, 'Deliverables: ' + project.deliverables);
    if (project.sourceUrl) {
      try {
        const source = new URL(project.sourceUrl);
        if (['https:', 'http:'].includes(source.protocol)) {
          const link = element('a', 'text-link', 'View original portfolio case study');
          link.href = source.href;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.setAttribute('aria-label', 'View the original ' + project.title + ' case study (opens in a new tab)');
          copy.append(link);
        }
      } catch {
        // An optional invalid source link must not hide the project itself.
      }
    }
    columns.append(copy);
    inner.append(columns);

    const embeddedVideo = embedUrl(project.videoUrl);
    if (project.videoFile || embeddedVideo) {
      const wrapper = element('div', 'project-video');
      if (/\/shorts\//.test(project.videoUrl || '')) wrapper.classList.add('is-portrait');
      if (project.videoFile) {
        const video = element('video');
        video.controls = true;
        video.preload = 'metadata';
        video.playsInline = true;
        video.src = project.videoFile;
        if (project.cover) video.poster = project.cover;
        video.addEventListener('loadedmetadata', () => {
          wrapper.classList.toggle('is-portrait', video.videoHeight > video.videoWidth);
          video.style.aspectRatio = video.videoWidth + ' / ' + video.videoHeight;
        }, { once: true });
        video.setAttribute('aria-label', project.title + ' video project');
        wrapper.append(video);
      } else {
        const iframe = element('iframe');
        iframe.src = embeddedVideo;
        iframe.title = project.title + ' video';
        iframe.loading = 'lazy';
        iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
        iframe.allowFullscreen = true;
        wrapper.append(iframe);
      }
      inner.append(wrapper);
    }

    if (Array.isArray(project.gallery) && project.gallery.length) {
      const gallery = element('div', 'project-gallery');
      project.gallery.forEach((item, index) => {
        const source = typeof item === 'string' ? item : item.src;
        if (!source) return;

        const figure = element('figure');
        const image = new Image();
        image.src = source;
        image.loading = 'lazy';
        image.decoding = 'async';
        image.alt = typeof item === 'object' && item.alt
          ? item.alt
          : project.title + ' project image ' + (index + 1);
        figure.append(image);
        if (typeof item === 'object' && item.caption) {
          figure.append(element('figcaption', '', item.caption));
        }
        gallery.append(figure);
      });
      inner.append(gallery);
    }

    section.append(inner);
    root.append(section);
    document.title = project.title + ' — RareForm Creative';
  }

  async function openProject(slug) {
    const currentRequest = ++request;
    dialog.dispatchEvent(new Event('showproject'));
    dialog.dataset.slug = slug;
    showMessage('Loading project…', 'Your project details will appear here.');
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    document.body.classList.add('project-open');

    try {
      const projects = await loadProjects();
      if (currentRequest !== request || !dialog.open) return;
      const project = projects.find(item => item.slug === slug);
      if (project) render(project);
      else showMessage('Project not found.', 'This project may be unpublished or its link may have changed.');
    } catch {
      if (currentRequest === request && dialog.open) {
        showMessage('We could not load this project.', 'Close this view and try again, or get in touch about your project.');
      }
    }
  }

  function routeProject(event) {
    if (location.hash.startsWith('#project/')) {
      try {
        openProject(decodeURIComponent(location.hash.slice('#project/'.length)));
      } catch {
        openProject('');
      }
    } else {
      previousHash = location.hash || '#home';
      if (event?.oldURL && new URL(event.oldURL).hash === originLink?.hash && originLink.getClientRects().length) {
        window.scrollTo({ top: originScroll, behavior: 'instant' });
        originLink.focus({ preventScroll: true });
      }
    }
  }

  document.getElementById('close-project').addEventListener('click', () => dialog.close());
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;

    const controls = [...dialog.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')]
      .filter(control => !control.disabled && control.tabIndex >= 0 && control.getClientRects().length);
    const first = controls[0];
    const last = controls.at(-1);
    if (!first) return;

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    request++;
    root.querySelectorAll('video').forEach(video => video.pause());
    root.replaceChildren();
    document.body.classList.remove('project-open');
    document.title = document.body.dataset.pageTitle || initialTitle;

    if (location.hash.startsWith('#project/')) {
      if (history.state?.fromGallery && originLink?.hash === location.hash) {
        history.back();
        return;
      }
      const oldURL = location.href;
      history.replaceState(null, '', location.pathname + location.search + previousHash);
      window.dispatchEvent(new HashChangeEvent('hashchange', { oldURL, newURL: location.href }));
      document.getElementById(document.body.dataset.activePage)?.focus({ preventScroll: true });
    }
  });

  window.addEventListener('hashchange', routeProject);
  routeProject();
}

function setupContact() {
  const form = document.getElementById('inquiry-form');
  if (!form) return;

  const status = document.getElementById('inquiry-status');
  const contactEmail = 'creativerareform@gmail.com';
  const serviceField = form.elements.namedItem('service');

  function selectService(service) {
    if ([...serviceField.options].some(option => option.value === service)) {
      serviceField.value = service;
      serviceField.removeAttribute('aria-invalid');
      status.textContent = '';
      status.className = 'form-status';
    }
  }

  selectService(new URLSearchParams(location.search).get('service'));
  document.querySelectorAll('[data-service]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      selectService(link.dataset.service);
      location.hash = 'contact';
    });
  });

  function setStatus(message, error = false) {
    status.textContent = message;
    status.className = 'form-status ' + (error ? 'error' : 'success');
  }

  function getBrief() {
    const data = new FormData(form);
    return Object.fromEntries(
      ['name', 'email', 'company', 'service', 'budget', 'timeline', 'message']
        .map(key => [key, String(data.get(key) || '').trim()])
    );
  }

  function verify(brief) {
    const name = form.elements.namedItem('name');
    const email = form.elements.namedItem('email');
    const message = form.elements.namedItem('message');
    name.setCustomValidity(brief.name ? '' : 'Enter your name.');
    email.setCustomValidity(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(brief.email) ? '' : 'Enter a valid email address.');
    message.setCustomValidity(brief.message.length >= 20 ? '' : 'Write at least 20 characters about your project.');
    [...form.elements].forEach(field => {
      if (field.willValidate) field.setAttribute('aria-invalid', String(!field.validity.valid));
    });
    if (!brief.name || !brief.email || !brief.service || brief.message.length < 20) {
      setStatus('Complete the required fields and write at least 20 characters about your project.', true);
      form.reportValidity();
      return false;
    }
    if (!email.validity.valid) {
      setStatus('Enter a valid email address.', true);
      form.reportValidity();
      return false;
    }
    return true;
  }

  function formatBrief(brief) {
    return [
      'RAREFORM CREATIVE — NEW PROJECT INQUIRY',
      '',
      'Name: ' + brief.name,
      'Email: ' + brief.email,
      'Company: ' + (brief.company || 'Not specified'),
      'Service: ' + brief.service,
      'Budget: ' + (brief.budget || 'Not specified'),
      'Timeline: ' + (brief.timeline || 'Not specified'),
      '',
      'PROJECT DETAILS',
      brief.message
    ].join('\n');
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const brief = getBrief();
    if (!verify(brief)) return;

    const subject = encodeURIComponent('RareForm Creative enquiry — ' + brief.service);
    const body = encodeURIComponent(formatBrief(brief));
    setStatus('Your email application should open with the project details. Please press Send there to finish the inquiry.');
    window.location.href = 'mailto:' + contactEmail + '?subject=' + subject + '&body=' + body;
  });

  document.getElementById('copy-inquiry')?.addEventListener('click', async () => {
    const brief = getBrief();
    if (!verify(brief)) return;

    try {
      await navigator.clipboard.writeText(formatBrief(brief));
      setStatus('Project brief copied. Email it to ' + contactEmail + '.');
    } catch {
      setStatus('Copy could not be completed in this browser. You can select and copy the information manually.', true);
    }
  });

  form.addEventListener('input', event => {
    event.target.removeAttribute('aria-invalid');
    event.target.setCustomValidity?.('');
    status.textContent = '';
    status.className = 'form-status';
  });
}

function setupEditor() {
  const template = document.getElementById('studio-template');
  document.body.replaceChildren(template.content.cloneNode(true));
  document.body.removeAttribute('data-view-site');
  document.body.removeAttribute('id');
  document.title = 'Project Manager | RareForm Creative (Local Tool)';
  const robots = document.createElement('meta');
  robots.name = 'robots';
  robots.content = 'noindex,nofollow';
  document.head.append(robots);

  // This is a LOCAL CONTENT EDITOR, not an online admin backend.
  // Chrome/Edge File System Access saves to the user-selected website folder.
  const $=s=>document.querySelector(s);
  const list=$('#project-list'), form=$('#project-form'), status=$('#folder-status'), msg=$('#form-message');
  const ids={cover:$('#cover-file'),gallery:$('#gallery-files'),video:$('#video-file')};
  let siteHandle=null;let projects=[];let currentId=null;
  const slugify=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,70)||'project';
  const uuid=()=>crypto.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
  const f=(key)=>form.elements.namedItem(key);
  const say=(text,error=false)=>{msg.textContent=text;msg.className=error?'error':'success';};
  const setFolderStatus=(text,ready=false)=>{status.textContent=text;status.classList.toggle('ready',ready);};
  const current=()=>projects.find(p=>p.id===currentId);

  const showList=()=>{
    list.replaceChildren();$('#total').textContent=String(projects.length);
    if(!projects.length){const e=document.createElement('p');e.className='empty-note';e.textContent='No projects yet. Click + New and publish your first case study.';list.append(e);return;}
    projects.forEach(p=>{
      const b=document.createElement('button');b.type='button';b.className=p.id===currentId?'active':'';
      const title=document.createElement('strong');title.textContent=p.title||'Untitled';
      const sub=document.createElement('span');sub.textContent=`${p.category} · ${p.visible===false?'Hidden':'Visible'}${p.featured?' · Featured':''}`;
      b.append(title,sub);b.addEventListener('click',()=>edit(p.id));list.append(b);
    });
  };
  const resetMedia=()=>{
    Object.values(ids).forEach(input=>input.value='');$('#clear-gallery').checked=false;
    $('#image-previews').replaceChildren();
  };
  const newProject=()=>{
    currentId=null;form.reset();f('featured').checked=true;f('visible').checked=true;
    resetMedia();$('#editor-title').textContent='New project';
    $('#existing-cover').textContent='';$('#existing-gallery').textContent='';$('#existing-video').textContent='';
    $('#remove-project').disabled=true;say('Add a real project and choose the website folder to save it.');showList();
    $('#title').focus();
  };
  const edit=id=>{
    const p=projects.find(x=>x.id===id);if(!p)return;
    currentId=id;form.reset();resetMedia();
    for(const field of ['title','category','year','role','summary','brief','direction','deliverables','videoUrl']){
      const input=f(field);if(input)input.value=p[field]||'';
    }
    f('featured').checked=!!p.featured;f('visible').checked=p.visible!==false;
    $('#editor-title').textContent=p.title;
    $('#existing-cover').textContent=p.cover?`Current file: ${p.cover}`:'No cover image yet';
    $('#existing-gallery').textContent=`${p.gallery?.length||0} saved gallery images`;
    $('#existing-video').textContent=p.videoFile?`Current file: ${p.videoFile}`:'No local video';
    $('#remove-project').disabled=false;say('Editing a project. Uploading a new cover or video will replace the reference to the old one.');showList();
  };
  const refreshPreviews=()=>{
    const wrap=$('#image-previews');wrap.replaceChildren();
    const files=[...ids.cover.files,...ids.gallery.files].slice(0,12);
    files.forEach(file=>{const img=new Image();const url=URL.createObjectURL(file);img.src=url;img.alt=file.name;img.onload=()=>URL.revokeObjectURL(url);wrap.append(img);});
  };
  ids.cover.addEventListener('change',refreshPreviews);ids.gallery.addEventListener('change',refreshPreviews);
  $('#new-project').addEventListener('click',newProject);

  async function dirFileRead(dir,name){
    const h=await dir.getFileHandle(name);const file=await h.getFile();return file.text();
  }
  async function getDataHandle(root,create=true){
    const data=await root.getDirectoryHandle('data',{create});return data.getFileHandle('projects.json',{create});
  }
  async function writeFile(dir,name,contents){
    const h=await dir.getFileHandle(name,{create:true});const stream=await h.createWritable();
    await stream.write(contents);await stream.close();
  }
  $('#choose-folder').addEventListener('click',async()=>{
    if(!window.showDirectoryPicker){setFolderStatus('Folder editing requires a current Chrome or Edge browser on localhost/HTTPS. See README for manual JSON publishing.');return;}
    try{
      const root=await window.showDirectoryPicker({mode:'readwrite',id:'rareform-studio'});
      await root.getFileHandle('index.html'); // confirm correct directory, rather than creating a new arbitrary folder
      const text=await dirFileRead(await root.getDirectoryHandle('data'),'projects.json');
      const data=JSON.parse(text);if(!Array.isArray(data.projects))throw Error('Invalid projects.json format');
      siteHandle=root;projects=data.projects;
      setFolderStatus(`Connected to "${root.name}". Save will update data/projects.json and assets/work/ in this folder.`,true);
      currentId=null;newProject();say('Website folder opened. Select an existing project to edit or create a new one.');
    }catch(error){
      if(error.name==='AbortError')return;
      setFolderStatus('Could not open the website folder: '+error.message+'. Choose the folder containing index.html and data/projects.json.');
    }
  });
  const allowedImage=new Set(['image/jpeg','image/png','image/webp','image/avif']);
  const allowedVideo=new Set(['video/mp4','video/webm']);
  const mediaName=(file)=>{
    let ext=(file.name.split('.').pop()||'').toLowerCase();
    ext=ext.replace(/[^a-z0-9]/g,'');
    const base=slugify(file.name.replace(/\.[^.]+$/,''));
    return `${base}-${uuid().slice(0,8)}.${ext}`;
  };
  async function saveMedia(file,kind){
    if(!file)return null;
    const allowed=kind==='image'?allowedImage:allowedVideo;
    if(!allowed.has(file.type))throw Error(`Unsupported ${kind} type: ${file.name}`);
    if(file.size>80*1024*1024)throw Error(`"${file.name}" exceeds 80 MB. Compress large video before publishing.`);
    const assets=await siteHandle.getDirectoryHandle('assets',{create:true});
    const work=await assets.getDirectoryHandle('work',{create:true});
    const name=mediaName(file);await writeFile(work,name,file);
    return `assets/work/${name}`;
  }
  function validateUrl(raw){
    if(!raw)return '';
    try{
      const u=new URL(raw);const domain=u.hostname.replace(/^www\./,'');
      if(u.protocol!=='https:'||!['youtube.com','m.youtube.com','youtu.be','vimeo.com'].includes(domain))throw Error();
      return u.toString();
    }catch{throw Error('Video URL must be a valid HTTPS YouTube or Vimeo link.');}
  }
  $('#project-form').addEventListener('submit',async event=>{
    event.preventDefault();if(!siteHandle){say('First click Choose website folder. Your projects need somewhere to be saved.',true);return;}
    const title=f('title').value.trim(),summary=f('summary').value.trim();
    if(!title||!summary){say('A title and summary are required.',true);return;}
    const saveButton=$('#save-project');saveButton.disabled=true;saveButton.textContent='Saving project…';
    try{
      const previous=current()||{};
      let slug=previous.slug||slugify(title);
      if(!previous.slug){const base=slug;let n=2;while(projects.some(p=>p.slug===slug))slug=`${base}-${n++}`;}
      const next={...previous,id:previous.id||uuid(),slug,title,
        category:f('category').value,year:f('year').value.trim(),role:f('role').value.trim(),
        summary,brief:f('brief').value.trim(),direction:f('direction').value.trim(),
        deliverables:f('deliverables').value.trim(),featured:f('featured').checked,
        visible:f('visible').checked,videoUrl:validateUrl(f('videoUrl').value.trim())};
      next.gallery=Array.isArray(previous.gallery)?[...previous.gallery]:[];
      if($('#clear-gallery').checked)next.gallery=[];
      if(ids.cover.files[0])next.cover=await saveMedia(ids.cover.files[0],'image');
      for(const file of ids.gallery.files){const path=await saveMedia(file,'image');next.gallery.push({src:path,alt:`${title} project detail`});}
      if(ids.video.files[0])next.videoFile=await saveMedia(ids.video.files[0],'video');
      const index=projects.findIndex(p=>p.id===next.id);
      if(index>=0)projects[index]=next;else projects.unshift(next);
      const h=await getDataHandle(siteHandle);const writer=await h.createWritable();
      await writer.write(JSON.stringify({version:1,projects},null,2)+'\n');await writer.close();
      currentId=next.id;edit(next.id);
      say('Saved successfully to your website folder. Commit and push these changes to GitHub to update the live site.');
      $('#save-state').textContent='Saved locally ✓';
    }catch(error){say('Unable to save: '+error.message,true);console.error(error);}
    finally{saveButton.disabled=false;saveButton.textContent='Save project & media';}
  });
  $('#remove-project').addEventListener('click',async()=>{
    const p=current();if(!p||!siteHandle)return;
    if(!confirm(`Delete "${p.title}" from the website project list? Original media files will not be deleted.`))return;
    const before=[...projects];projects=projects.filter(x=>x.id!==p.id);
    try{const h=await getDataHandle(siteHandle);const w=await h.createWritable();await w.write(JSON.stringify({version:1,projects},null,2)+'\n');await w.close();newProject();say('Project removed from the project list. Existing media files were kept.');}
    catch(e){projects=before;say('Unable to delete: '+e.message,true);}
  });
  $('#export-json').addEventListener('click',()=>{
    const data=JSON.stringify({version:1,projects},null,2)+'\n';
    const a=document.createElement('a');const url=URL.createObjectURL(new Blob([data],{type:'application/json'}));
    a.href=url;a.download='projects-backup.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2500);
    say('JSON backup downloaded. Note: media files are separate and should be backed up from assets/work/.');
  });
  // Initial read-only preview, for convenience before selecting a writable folder.
  fetch('data/projects.json',{cache:'no-store'}).then(r=>r.json()).then(data=>{
    if(Array.isArray(data.projects))projects=data.projects;
    newProject();
  }).catch(()=>newProject());
}
