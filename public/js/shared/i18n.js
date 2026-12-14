import { LANGUAGES, TRANSLATIONS } from './catalog.js';

const LANGUAGE_KEY = 'apnadoc.language';
const DEFAULT_LANGUAGE = 'en';

export function getStoredLanguage() {
  try {
    const stored = window.localStorage.getItem(LANGUAGE_KEY);
    return stored === 'hi' || stored === 'en' ? stored : DEFAULT_LANGUAGE;
  } catch {
    return DEFAULT_LANGUAGE;
  }
}

let currentLanguage = getStoredLanguage();

export function getLanguage() {
  return currentLanguage;
}

export function translate(key, language = currentLanguage) {
  const dictionary = TRANSLATIONS[language] || TRANSLATIONS.en;
  return dictionary[key] ?? key;
}

export function setLanguage(language) {
  if (language !== 'en' && language !== 'hi') return;
  currentLanguage = language;
  try {
    window.localStorage.setItem(LANGUAGE_KEY, language);
  } catch {
    // Persistence is best-effort (private mode, blocked storage).
  }
  applyLanguage();
}

export function getLanguages() {
  return LANGUAGES;
}

export function applyLanguage() {
  document.documentElement.lang = currentLanguage;

  document.querySelectorAll('[data-i18n]').forEach((element) => {
    const key = element.getAttribute('data-i18n');
    element.textContent = translate(key);
  });

  const languageInfo = LANGUAGES.find((item) => item.code === currentLanguage);

  document.querySelectorAll('[data-language-flag]').forEach((element) => {
    element.textContent = languageInfo?.flag || '';
  });
  document.querySelectorAll('[data-language-name]').forEach((element) => {
    element.textContent = languageInfo?.name || '';
  });

  document.querySelectorAll('[data-language-option]').forEach((button) => {
    const active = button.getAttribute('data-language-option') === currentLanguage;
    if (button.hasAttribute('data-language-button')) {
      button.classList.toggle('btn--default', active);
      button.classList.toggle('btn--outline', !active);
      button.setAttribute('aria-pressed', String(active));
    } else {
      button.setAttribute('aria-checked', String(active));
    }
  });

  window.dispatchEvent(
    new CustomEvent('apnadoc:languagechange', { detail: { language: currentLanguage } })
  );
}

export function initI18n() {
  applyLanguage();

  document.querySelectorAll('[data-language-option]').forEach((button) => {
    button.addEventListener('click', () => {
      const language = button.getAttribute('data-language-option');
      setLanguage(language);
    });
  });
}
