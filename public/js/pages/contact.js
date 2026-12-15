import { initI18n, t } from '../shared/i18n.js';
import { hydrateIcons } from '../shared/icons.js';
import { $, $$, onReady, setHidden } from '../shared/dom.js';
import { validateContact } from '../shared/validation.js';
import { createSelect } from '../shared/select.js';

const SUBJECTS = [
  'General Inquiry',
  'Appointment Issue',
  'Bed Booking Issue',
  'Technical Support',
  'Billing Question',
  'Complaint',
  'Feedback',
  'Other',
];

function markInvalid(input, invalid) {
  if (!input) return;
  input.setAttribute('aria-invalid', String(invalid));
}

function clearError(form, field) {
  const error = form.querySelector(`[data-error-for="${field}"]`);
  if (error) {
    error.hidden = true;
    error.textContent = '';
  }
  const control = form.querySelector(
    `[data-select="${field}"] [data-select-trigger], [name="${field}"]`
  );
  markInvalid(control, false);
}

function showErrors(form, errors) {
  for (const [field, message] of Object.entries(errors)) {
    const error = form.querySelector(`[data-error-for="${field}"]`);
    if (error && message) {
      error.textContent = message;
      error.hidden = false;
    }
    const control = form.querySelector(
      `[data-select="${field}"] [data-select-trigger], [name="${field}"]`
    );
    markInvalid(control, Boolean(message));
  }
}

onReady(() => {
  hydrateIcons();
  initI18n();

  const page = $('[data-contact-panel]');
  const success = $('[data-contact-success]');
  const form = $('[data-contact-form]');
  if (!form) return;

  const submit = form.querySelector('[data-submit]');
  const submitLabel = form.querySelector('[data-submit-label]');
  const submitIcon = form.querySelector('[data-submit-icon]');

  const subjectSelect = createSelect(form.querySelector('[data-select="subject"]'), {
    placeholder: 'Select a subject',
    options: SUBJECTS.map((subject) => ({ value: subject, label: subject })),
    onChange() {
      clearError(form, 'subject');
    },
  });

  form.querySelectorAll('input, textarea').forEach((input) => {
    input.addEventListener('input', () => {
      clearError(form, input.name);
      markInvalid(input, false);
    });
  });

  function setSubmitting(busy) {
    submit.disabled = busy;
    if (submitLabel) {
      submitLabel.textContent = busy ? t('Sending Message...') : t('Send Message');
    }
    if (submitIcon) {
      submitIcon.hidden = busy;
    }
  }

  window.addEventListener('apnadoc:languagechange', () => {
    if (!submit.disabled && submitLabel) {
      submitLabel.textContent = t('Send Message');
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    form.querySelectorAll('[data-error-for]').forEach((error) => {
      error.hidden = true;
      error.textContent = '';
    });

    const values = {
      name: form.querySelector('[name="name"]').value,
      email: form.querySelector('[name="email"]').value,
      phone: form.querySelector('[name="phone"]').value,
      subject: subjectSelect.getValue(),
      message: form.querySelector('[name="message"]').value,
    };

    const errors = validateContact(values);
    if (Object.keys(errors).length) {
      showErrors(form, errors);
      return;
    }

    setSubmitting(true);

    try {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      form.reset();
      subjectSelect.clear({ silent: true });
      form.querySelectorAll('[aria-invalid="true"]').forEach((control) => {
        markInvalid(control, false);
      });
      setHidden(page, true);
      setHidden(success, false);
      window.scrollTo({ top: 0, behavior: 'instant' });
    } finally {
      setSubmitting(false);
    }
  });

  $('[data-contact-again]')?.addEventListener('click', () => {
    setHidden(success, true);
    setHidden(page, false);
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
});
