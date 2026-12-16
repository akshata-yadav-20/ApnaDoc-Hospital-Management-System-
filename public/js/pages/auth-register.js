import { getLanguage, initI18n } from '../shared/i18n.js';
import { getMessages } from '../shared/messages.js';
import { hydrateIcons } from '../shared/icons.js';
import { onReady } from '../shared/dom.js';
import { isEmail, minChars } from '../shared/validation.js';
import {
  exchangeTokenForSession,
  friendlyAuthError,
  isFirebaseReady,
  linkPendingCredential,
  registerWithEmail,
  signInWithProvider,
} from '../shared/firebase-auth.js';

function message(key) {
  return getMessages(getLanguage())[key];
}

function validateRegisterForm(values) {
  const errors = {};
  if (!minChars(values.name, 2)) errors.name = message('nameMin');
  if (!isEmail(values.email)) errors.email = message('invalidEmail');
  if (!minChars(values.password, 6)) errors.password = message('passwordMin');
  if (String(values.password) !== String(values.confirmPassword)) {
    errors.confirmPassword = message('passwordsMismatch');
  }
  return errors;
}

function markInvalid(input, invalid) {
  if (input) input.setAttribute('aria-invalid', String(invalid));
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
  for (const [field, errorMessage] of Object.entries(errors)) {
    const error = form.querySelector(`[data-error-for="${field}"]`);
    if (error && errorMessage) {
      error.textContent = errorMessage;
      error.hidden = false;
    }
    markInvalid(form.querySelector(`[name="${field}"]`), Boolean(errorMessage));
  }
}

function showFormError(form, errorMessage) {
  const error = form.querySelector('[data-form-error]');
  if (!error || !errorMessage) return;
  error.textContent = errorMessage;
  error.hidden = false;
}

function setLoading(form, loading) {
  const button = form.querySelector('[data-submit]');
  const spinner = form.querySelector('[data-spinner]');
  const label = form.querySelector('[data-submit-label]');
  if (!button || !spinner || !label) return;
  button.disabled = loading;
  spinner.hidden = !loading;
  label.textContent = loading ? 'Creating account...' : 'Create Account';
}

function setProvidersDisabled(disabled) {
  document.querySelectorAll('[data-provider]').forEach((button) => {
    button.disabled = disabled;
  });
}

function showVerifyPanel(email) {
  document.querySelector('[data-register-form]').hidden = true;
  document.querySelector('[data-register-providers]').hidden = true;
  document.querySelector('[data-register-divider]').hidden = true;
  const panel = document.querySelector('[data-verify-panel]');
  panel.hidden = false;
  const emailSlot = panel.querySelector('[data-verify-email]');
  if (emailSlot) emailSlot.textContent = email;
}

async function finishSignIn(user) {
  await linkPendingCredential(user);
  await exchangeTokenForSession(user);
  window.location.href = '/dashboard';
}

async function handleProvider(button) {
  const form = document.querySelector('[data-register-form]');
  clearErrors(form);

  if (!isFirebaseReady()) {
    showFormError(
      form,
      'Sign-in is not set up yet. Add your Firebase project keys in public/js/shared/firebase-config.js.'
    );
    return;
  }

  setProvidersDisabled(true);
  try {
    const user = await signInWithProvider(button.getAttribute('data-provider'));
    if (!user) return; // Redirect flow: the page reloads to finish.
    await finishSignIn(user);
  } catch (error) {
    showFormError(form, friendlyAuthError(error));
  } finally {
    setProvidersDisabled(false);
  }
}

async function handleSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;
  clearErrors(form);

  const values = Object.fromEntries(new FormData(form).entries());
  const errors = validateRegisterForm(values);
  if (Object.keys(errors).length) {
    showErrors(form, errors);
    return;
  }

  setLoading(form, true);
  try {
    await registerWithEmail(values.name.trim(), values.email.trim(), values.password);
    showVerifyPanel(values.email.trim());
  } catch (error) {
    showFormError(form, friendlyAuthError(error));
    if (error?.code === 'auth/email-already-in-use') {
      const emailError = form.querySelector('[data-error-for="email"]');
      if (emailError) {
        emailError.textContent = friendlyAuthError(error);
        emailError.hidden = false;
      }
    }
  } finally {
    setLoading(form, false);
  }
}

function initPasswordToggles() {
  document.querySelectorAll('[data-password-toggle]').forEach((button) => {
    const input = button.closest('.input-wrap')?.querySelector('input');
    const eye = button.querySelector('[data-eye-icon]');
    const eyeOff = button.querySelector('[data-eye-off-icon]');
    if (!input) return;

    button.addEventListener('click', () => {
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      button.setAttribute('aria-pressed', String(show));
      button.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      if (eye && eyeOff) {
        eye.classList.toggle('auth-hidden', show);
        eyeOff.classList.toggle('auth-hidden', !show);
      }
    });
  });
}

onReady(() => {
  hydrateIcons();
  initI18n();

  const form = document.querySelector('[data-register-form]');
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

  document.querySelectorAll('[data-provider]').forEach((button) => {
    button.addEventListener('click', () => handleProvider(button));
  });

  initPasswordToggles();
});
