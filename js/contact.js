'use strict';

(() => {
  const form = document.getElementById('inquiry-form');
  if (!form) return;

  const status = document.getElementById('inquiry-status');
  const contactEmail = 'adhikaria498@gmail.com';
  const serviceField = form.elements.namedItem('service');

  function selectService(service) {
    if ([...serviceField.options].some(option => option.value === service)) {
      serviceField.value = service;
      status.textContent = '';
      status.className = 'form-status';
    }
  }

  selectService(new URLSearchParams(location.search).get('service'));
  document.querySelectorAll('[data-service]').forEach(link => {
    link.addEventListener('click', () => selectService(link.dataset.service));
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
    if (!brief.name || !brief.email || !brief.service || brief.message.length < 20) {
      setStatus('Complete the required fields and write at least 20 characters about your project.', true);
      form.reportValidity();
      return false;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(brief.email)) {
      setStatus('Enter a valid email address.', true);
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

  form.addEventListener('input', () => {
    status.textContent = '';
    status.className = 'form-status';
  });
})();
