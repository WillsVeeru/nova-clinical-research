(() => {
  const tabs = Array.from(document.querySelectorAll('[data-contact-type]'));
  const panels = Array.from(document.querySelectorAll('[data-contact-panel]'));
  if (!tabs.length || !panels.length) return;

  const validTypes = new Set(tabs.map(tab => tab.dataset.contactType));
  const queryParams = new URLSearchParams(window.location.search);
  const queryType = queryParams.get('type');
  const isDemoFlow = queryParams.get('demo') === 'flow';

  const selectType = (type, updateUrl = false) => {
    if (!validTypes.has(type)) return;
    tabs.forEach(tab => {
      const selected = tab.dataset.contactType === type;
      tab.classList.toggle('is-active', selected);
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    panels.forEach(panel => {
      const selected = panel.dataset.contactPanel === type;
      panel.hidden = !selected;
      panel.classList.toggle('is-active', selected);
    });
    if (updateUrl) {
      const url = new URL(window.location.href);
      url.searchParams.set('type', type);
      history.replaceState({}, '', `${url.pathname}${url.search}#form`);
    }
  };

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectType(tab.dataset.contactType, true));
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const direction = event.key === 'ArrowRight' ? 1 : -1;
      const next = tabs[(index + direction + tabs.length) % tabs.length];
      selectType(next.dataset.contactType, true);
      next.focus();
    });
  });

  selectType(validTypes.has(queryType) ? queryType : 'participant');

  const showThankYou = form => {
    const status = form.querySelector('.contact-form-status');
    status.classList.remove('is-error');
    status.classList.add('is-success');
    status.innerHTML = '<span class="thank-you-icon" aria-hidden="true">&#10148;</span><strong>Thank you</strong><span>Your message has been sent to the NOVA research team. We will follow up using the contact information you provided.</span><span>If you need immediate assistance, email <a href="mailto:research@novacr.us">research@novacr.us</a> or call <a href="tel:+14695053451">(469) 505-3451</a>.</span><button type="button" class="btn btn-outline contact-send-another">Send another message</button>';
    status.hidden = false;
    form.classList.add('is-submitted');
    form.closest('.contact-form-panel')?.classList.add('is-thank-you');
  };

  const resetThankYou = form => {
    const status = form.querySelector('.contact-form-status');
    form.classList.remove('is-submitted');
    form.closest('.contact-form-panel')?.classList.remove('is-thank-you');
    status.classList.remove('is-success', 'is-error');
    status.hidden = true;
    const firstField = form.querySelector('input:not([type="hidden"])');
    if (firstField) firstField.focus();
    const url = new URL(window.location.href);
    url.searchParams.delete('demo');
    history.replaceState({}, '', `${url.pathname}${url.search}#form`);
  };

  document.querySelectorAll('[data-contact-form]').forEach(form => {
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const button = form.querySelector('button[type="submit"]');
      const status = form.querySelector('.contact-form-status');
      const originalLabel = button.textContent;
      button.disabled = true;
      button.textContent = 'Sending…';
      status.hidden = true;
      if (isDemoFlow) {
        window.setTimeout(() => {
          form.reset();
          showThankYou(form);
          button.disabled = false;
          button.textContent = originalLabel;
        }, 500);
        return;
      }
      try {
        const response = await fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(new FormData(form)).toString()
        });
        if (!response.ok) throw new Error('Submission failed');
        form.reset();
        showThankYou(form);
      } catch (error) {
        status.innerHTML = 'We could not send your message. Please email <a href="mailto:research@novacr.us">research@novacr.us</a> or call <a href="tel:+14695053451">(469) 505-3451</a>.';
        status.classList.add('is-error');
        status.hidden = false;
      } finally {
        button.disabled = false;
        button.textContent = originalLabel;
      }
    });

    form.addEventListener('click', event => {
      if (event.target.closest('.contact-send-another')) resetThankYou(form);
    });
  });

  if (new URLSearchParams(window.location.search).get('demo') === 'thank-you') {
    const activePanel = panels.find(panel => !panel.hidden);
    const demoForm = activePanel?.querySelector('[data-contact-form]');
    if (demoForm) showThankYou(demoForm);
  }
})();
