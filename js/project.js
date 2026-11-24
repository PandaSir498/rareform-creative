'use strict';

(() => {
  const dialog = document.getElementById('project-dialog');
  const root = document.getElementById('project-view');
  if (!dialog || !root) return;

  const initialTitle = document.title;
  let projectsPromise;
  let previousHash = location.hash.startsWith('#project/') ? '#work' : location.hash || '#work';
  let request = 0;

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
      const id = host === 'youtu.be' ? url.pathname.slice(1) : url.searchParams.get('v');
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

  function loadProjects() {
    if (!projectsPromise) {
      projectsPromise = fetch('data/projects.json', { cache: 'no-store' })
        .then(response => {
          if (!response.ok) throw new Error('Unable to load the project');
          return response.json();
        })
        .then(data => Array.isArray(data.projects) ? data.projects : [])
        .catch(error => {
          projectsPromise = undefined;
          throw error;
        });
    }
    return projectsPromise;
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
      const image = new Image();
      image.src = project.cover;
      image.alt = project.title + ' featured image';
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
    columns.append(copy);
    inner.append(columns);

    const embeddedVideo = embedUrl(project.videoUrl);
    if (project.videoFile || embeddedVideo) {
      const wrapper = element('div', 'project-video');
      if (project.videoFile) {
        const video = element('video');
        video.controls = true;
        video.preload = 'metadata';
        video.playsInline = true;
        video.src = project.videoFile;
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
    dialog.dataset.slug = slug;
    showMessage('Loading project…', 'Your project details will appear here.');
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    document.body.classList.add('project-open');

    try {
      const projects = await loadProjects();
      if (currentRequest !== request || !dialog.open) return;
      const project = projects.find(item => item.slug === slug && item.visible !== false);
      if (project) render(project);
      else showMessage('Project not found.', 'This project may be unpublished or its link may have changed.');
    } catch {
      if (currentRequest === request && dialog.open) {
        showMessage('We could not load this project.', 'Close this view and try again, or get in touch about your project.');
      }
    }
  }

  function routeProject() {
    if (location.hash.startsWith('#project/')) {
      try {
        openProject(decodeURIComponent(location.hash.slice('#project/'.length)));
      } catch {
        openProject('');
      }
    } else {
      previousHash = location.hash || '#work';
      if (dialog.open) dialog.close();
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
    request++;
    root.querySelectorAll('video').forEach(video => video.pause());
    root.replaceChildren();
    document.body.classList.remove('project-open');
    document.title = document.body.dataset.pageTitle || initialTitle;

    if (location.hash.startsWith('#project/')) {
      history.replaceState(null, '', location.pathname + location.search + previousHash);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
      const projectHash = '#project/' + encodeURIComponent(dialog.dataset.slug || '');
      const origin = [...document.querySelectorAll('.project-link')].find(link => link.hash === projectHash);
      origin?.focus({ preventScroll: true });
    }
  });

  window.addEventListener('hashchange', routeProject);
  routeProject();
})();
