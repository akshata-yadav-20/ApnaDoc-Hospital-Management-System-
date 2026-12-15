import { initI18n, t } from '../shared/i18n.js';
import { hydrateIcons } from '../shared/icons.js';
import { onReady } from '../shared/dom.js';
import { apiFetch } from '../shared/api.js';
import {
  validateAdminLogin,
  validateLogin,
  validateRegister,
} from '../shared/validation.js';

const LABELS = {
  login: { idle: 'Sign In', busy: 'Signing in...' },
  register: { idle: 'Create Account', busy: 'Creating account...' },
  admin: { idle: 'Access Dashboard', busy: 'Verifying...' },
};

const VALIDATORS = {
  login: validateLogin,
  register: validateRegister,
  admin: validateAdminLogin,
};

function setPanel(mode) {
  document.querySelectorAll('[data-auth-panel]').forEach((panel) => {
    panel.hidden = panel.getAttribute('data-auth-panel') !== mode;
  });

  const isAdmin = mode === 'admin';
  document.querySelectorAll('[data-auth-tab]').forEach((tab) => {
    const active = tab.getAttribute('data-auth-tab') === (isAdmin ? 'admin' : 'patient');
    tab.classList.toggle('btn--default', active);
    tab.classList.toggle('btn--outline', !active);
    tab.setAttribute('aria-pressed', String(active));
  });
}

function markInvalid(input, invalid) {
  if (!input) return;
  input.setAttribute('aria-invalid', String(invalid));
}

function clearErrors(form) {
  form.querySelectorAll('[data-error-for]').forEach((error) => {
    error.hidden = true;
    error.textContent = '';
  });
  const globalError = form.querySelector('[data-form-error]');
  if (globalError) {
    globalError.hidden = true;
    globalError.textContent = '';
  }
  form.querySelectorAll('.input').forEach((input) => markInvalid(input, false));
}

function showErrors(form, errors) {
  for (const [field, message] of Object.entries(errors)) {
    const error = form.querySelector(`[data-error-for="${field}"]`);
    if (error && message) {
      error.textContent = message;
      error.hidden = false;
    }
    const input = form.querySelector(`[name="${field}"]`);
    markInvalid(input, Boolean(message));
  }
}

function showFormError(form, message) {
  const error = form.querySelector('[data-form-error]');
  if (!error || !message) return;
  error.textContent = message;
  error.hidden = false;
}

function setLoading(form, loading) {
  const mode = form.getAttribute('data-auth-form');
  const button = form.querySelector('[data-submit]');
  const spinner = form.querySelector('[data-spinner]');
  const label = form.querySelector('[data-submit-label]');
  if (!button || !spinner || !label) return;

  button.disabled = loading;
  spinner.hidden = !loading;
  label.textContent = loading ? t(LABELS[mode].busy) : t(LABELS[mode].idle);
}

async function handleSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const mode = form.getAttribute('data-auth-form');
  if (!form) return;

  clearErrors(form);

  const values = Object.fromEntries(new FormData(form).entries());
  const errors = VALIDATORS[mode](values);
  if (Object.keys(errors).length) {
    showErrors(form, errors);
    return;
  }

  setLoading(form, true);

  try {
    if (mode === 'login') {
      await apiFetch('/api/auth/login', {
        method: 'POST',
        body: {
          email: values.email,
          password: values.password,
        },
      });
    } else if (mode === 'register') {
      await apiFetch('/api/auth/register', {
        method: 'POST',
        body: {
          name: values.name,
          email: values.email,
          phone: values.phone,
          password: values.password,
          confirmPassword: values.confirmPassword,
        },
      });
    } else {
      await apiFetch('/api/auth/admin-login', {
        method: 'POST',
        body: { passcode: values.passcode },
      });
    }

    window.location.href = '/dashboard';
  } catch (error) {
    setLoading(form, false);
    if (error.fieldErrors) {
      showErrors(form, error.fieldErrors);
    }
    showFormError(form, error.message || t('Something went wrong. Please try again.'));
  }
}

onReady(() => {
  hydrateIcons();
  initI18n();

  document.querySelectorAll('[data-auth-tab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      const kind = tab.getAttribute('data-auth-tab');
      setPanel(kind === 'admin' ? 'admin' : 'login');
    });
  });

  document.querySelectorAll('[data-auth-toggle]').forEach((button) => {
    button.addEventListener('click', () => {
      setPanel(button.getAttribute('data-auth-toggle'));
    });
  });

  document.querySelectorAll('[data-auth-form]').forEach((form) => {
    form.addEventListener('submit', handleSubmit);

    form.querySelectorAll('.input').forEach((input) => {
      input.addEventListener('input', () => {
        markInvalid(input, false);
        const error = form.querySelector(`[data-error-for="${input.name}"]`);
        if (error) {
          error.hidden = true;
          error.textContent = '';
        }
      });
    });
  });
});
