'use strict';

(() => {
  const grid = document.getElementById('all-projects');
  if (!grid) return;

  const buttons = [...document.querySelectorAll('[data-filter]')];
  const count = document.getElementById('project-count');
  let projects = [];
  let filter = 'All';

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function projectCard(project) {
    const article = element('article', 'project-card');
    const link = element('a', 'project-link');
    link.href = '#project/' + encodeURIComponent(project.slug);
    link.setAttribute('aria-label', 'View the ' + project.title + ' project');

    const visual = element('div', 'project-visual');
    if (project.cover) {
      const image = new Image();
      image.src = project.cover;
      image.alt = project.title + ' — project cover';
      image.loading = 'lazy';
      image.decoding = 'async';
      visual.append(image);
    } else {
      const symbol = element('span', 'project-placeholder', 'R.');
      symbol.setAttribute('aria-hidden', 'true');
      visual.append(symbol);
    }
    visual.append(element('span', 'visual-corner', project.category || 'Creative project'));

    const info = element('div', 'project-card-info');
    const description = element('div');
    description.append(element('h3', '', project.title));
    const year = project.year ? ' · ' + project.year : '';
    description.append(element('p', '', (project.category || 'Creative project') + year));
    const indicator = element('span', 'project-arrow', '+');
    indicator.setAttribute('aria-hidden', 'true');
    info.append(description, indicator);

    link.append(visual, info);
    article.append(link);
    return article;
  }

  function emptyState(failed = false) {
    const container = element('div', 'empty-showcase');
    const visual = element('div', 'empty-visual');
    visual.setAttribute('aria-hidden', 'true');
    visual.append(element('strong', '', 'R.'));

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

  function render(failed = false) {
    const visible = projects.filter(project => filter === 'All' || project.category === filter);
    grid.replaceChildren(...(visible.length ? visible.map(projectCard) : [emptyState(failed)]));
    if (count) count.textContent = String(projects.length).padStart(2, '0');

    buttons.forEach(button => {
      const active = button.dataset.filter === filter;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  buttons.forEach(button => {
    button.addEventListener('click', () => {
      filter = button.dataset.filter;
      render();
    });
  });

  fetch('data/projects.json', { cache: 'no-store' })
    .then(response => {
      if (!response.ok) throw new Error('Unable to load projects');
      return response.json();
    })
    .then(data => {
      projects = (Array.isArray(data.projects) ? data.projects : [])
        .filter(project => project.visible !== false)
        .sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
      render();
    })
    .catch(error => {
      console.warn('Portfolio loading issue', error);
      render(true);
    });
})();
