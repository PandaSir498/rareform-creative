'use strict';

(() => {
  if (new URLSearchParams(location.search).get('studio') !== '1') return;

  const template = document.getElementById('studio-template');
  if (!template) return;

  // Render the local editor from the same HTML file before other page scripts run.
  document.body.replaceChildren(template.content.cloneNode(true));
  document.body.removeAttribute('data-view-site');
  document.body.removeAttribute('id');
  document.querySelector('[data-site-styles]')?.remove();
  document.title = 'Project Manager — RareForm Creative (Local Tool)';

  const robots = document.createElement('meta');
  robots.name = 'robots';
  robots.content = 'noindex,nofollow';
  document.head.append(robots);

  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = 'tools/studio.css';
  document.head.append(stylesheet);

  const script = document.createElement('script');
  script.src = 'tools/studio.js';
  document.body.append(script);
})();
