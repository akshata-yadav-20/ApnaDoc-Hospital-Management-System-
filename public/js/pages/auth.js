import { initI18n, t } from '../shared/i18n.js';
import { hydrateIcons } from '../shared/icons.js';
import { onReady } from '../shared/dom.js';
import { ApiError } from '../shared/api.js';
import { validateLogin } from '../shared/validation.js';
import {
  completeRedirectSignIn,
  exchangeTokenForSession,
  friendlyAuthError,
  isFirebaseReady,
  linkPendingCredential,
  resendVerificationEmail,
  sendResetEmail,
  signInWithEmail,
  signInWithProvider,
} from '../shared/firebase-auth.js';

const LABELS = {
  login: { idle: 'Sign In', busy: 'Signing in...' },
};

// Kept in memory so "Resend verification email" works right after a blocked
// sign-in attempt.
let unverifiedUser = null;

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
  const button = form.querySelector('[data-submit]');
  const spinner = form.querySelector('[data-spinner]');
  const label = form.querySelector('[data-submit-label]');
  if (!button || !spinner || !label) return;

  button.disabled = loading;
  spinner.hidden = !loading;
  label.textContent = loading ? t(LABELS.login.busy) : t(LABELS.login.idle);
}

function setProvidersDisabled(disabled) {
  document.querySelectorAll('[data-provider]').forEach((button) => {
    button.disabled = disabled;
  });
}

function showVerifyNotice(form, visible) {
  const notice = form.querySelector('[data-verify-notice]');
  if (notice) notice.hidden = !visible;
}

function showSuccessNotice(form, message) {
  const notice = form.querySelector('[data-success-notice]');
  if (!notice) return;
  notice.textContent = message;
  notice.hidden = !message;
}

// The server decides the role; admins land on the role-aware dashboard.
async function finishSignIn(user) {
  await linkPendingCredential(user);
  const result = await exchangeTokenForSession(user);
  const role = result?.user?.role;
  window.location.href = role === 'admin' ? '/admin/appointments' : '/dashboard';
}

async function handleProvider(button) {
  const form = document.querySelector('[data-auth-form="login"]');
  if (!form) return;
  clearErrors(form);
  showSuccessNotice(form, '');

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
    showFormError(
      form,
      error instanceof ApiError ? error.message : friendlyAuthError(error)
    );
  } finally {
    setProvidersDisabled(false);
  }
}

async function handleSubmit(event) {
  event.preventDefault();
  const form = event.currentTarget;

  clearErrors(form);
  showVerifyNotice(form, false);
  showSuccessNotice(form, '');

  const values = Object.fromEntries(new FormData(form).entries());
  const errors = validateLogin(values);
  if (Object.keys(errors).length) {
    showErrors(form, errors);
    return;
  }

  setLoading(form, true);
  try {
    const user = await signInWithEmail(values.email, values.password);
    if (!user.emailVerified) {
      unverifiedUser = user;
      showVerifyNotice(form, true);
      return;
    }
    await finishSignIn(user);
  } catch (error) {
    if (error instanceof ApiError) {
      if (error.fieldErrors) showErrors(form, error.fieldErrors);
      showFormError(form, error.message);
    } else {
      showFormError(form, friendlyAuthError(error));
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

function initForgotPassword(form) {
  const toggle = form.querySelector('[data-forgot-toggle]');
  const panel = form.querySelector('[data-reset-panel]');
  const submit = form.querySelector('[data-reset-submit]');
  const cancel = form.querySelector('[data-reset-cancel]');
  const input = panel?.querySelector('input[type="email"]');
  const label = submit?.querySelector('[data-reset-label]');
  if (!toggle || !panel || !submit || !input) return;

  toggle.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    if (!panel.hidden) {
      input.value = form.querySelector('[name="email"]')?.value || '';
      input.focus();
    }
  });

  cancel?.addEventListener('click', () => {
    panel.hidden = true;
  });

  submit.addEventListener('click', async () => {
    const email = input.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showFormError(form, 'Enter a valid email address first.');
      return;
    }
    if (!isFirebaseReady()) {
      showFormError(
        form,
        'Sign-in is not set up yet. Add your Firebase project keys in public/js/shared/firebase-config.js.'
      );
      return;
    }

    submit.disabled = true;
    if (label) label.textContent = 'Sending...';
    try {
      await sendResetEmail(email);
    } catch {
      // Never reveal whether the email is registered.
    } finally {
      submit.disabled = false;
      if (label) label.textContent = 'Send reset link';
      panel.hidden = true;
      showSuccessNotice(form, 'If that email is registered, a password reset link has been sent.');
    }
  });
}

function initResendVerification(form) {
  const button = form.querySelector('[data-resend-verification]');
  if (!button) return;

  button.addEventListener('click', async () => {
    if (!unverifiedUser) {
      showFormError(form, 'Sign in again first, then you can resend the verification email.');
      return;
    }
    button.disabled = true;
    try {
      await resendVerificationEmail(unverifiedUser);
      showSuccessNotice(form, 'Verification email sent. Check your inbox.');
    } catch (error) {
      showFormError(form, friendlyAuthError(error));
    } finally {
      button.disabled = false;
    }
  });
}

onReady(async () => {
  hydrateIcons();
  initI18n();

  const form = document.querySelector('[data-auth-form="login"]');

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

  initForgotPassword(form);
  initResendVerification(form);
  initPasswordToggles();

  // Finish a redirect-based provider sign-in (mobile / popup fallback).
  try {
    const user = await completeRedirectSignIn();
    if (user) await finishSignIn(user);
  } catch (error) {
    showFormError(form, friendlyAuthError(error));
  }
});
