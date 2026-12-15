import { LANGUAGES } from './catalog.js';
import { TEXT_TRANSLATIONS } from './i18n-catalog.js';

const LANGUAGE_KEY = 'apnadoc.language';
const DEFAULT_LANGUAGE = 'en';
const TRANSLATABLE_ATTRIBUTES = ['placeholder', 'aria-label', 'title', 'alt'];
const SKIP_SELECTOR = 'script, style, noscript, svg, textarea, [data-no-i18n]';

const textOriginals = new WeakMap();
const attributeOriginals = new WeakMap();

let initialized = false;
let observer = null;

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

function normalize(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

export function translate(key, language = currentLanguage) {
  return t(key, language);
}

export function t(source, language = currentLanguage) {
  if (source === null || source === undefined) return source;
  const text = String(source);
  if (language !== 'hi') return text;
  return TEXT_TRANSLATIONS[normalize(text)] ?? text;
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

function translateTextNode(node) {
  const raw = node.nodeValue;
  const source = normalize(raw);
  if (!source) return;

  if (currentLanguage === 'hi') {
    const translated = TEXT_TRANSLATIONS[source];
    if (!translated) return;
    if (!textOriginals.has(node)) textOriginals.set(node, raw);
    const leading = raw.match(/^\s*/)?.[0] || '';
    const trailing = raw.match(/\s*$/)?.[0] || '';
    node.nodeValue = `${leading}${translated}${trailing}`;
    return;
  }

  if (textOriginals.has(node)) {
    const original = textOriginals.get(node);
    if (node.nodeValue !== original) {
      node.nodeValue = original;
    }
  }
}

function translateTextNodes(root) {
  if (!root) return;
  if (root.nodeType === Node.TEXT_NODE) {
    if (!root.parentElement?.closest(SKIP_SELECTOR)) {
      translateTextNode(root);
    }
    return;
  }

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  let node = walker.nextNode();

  while (node) {
    if (!node.parentElement?.closest(SKIP_SELECTOR)) {
      nodes.push(node);
    }
    node = walker.nextNode();
  }

  nodes.forEach(translateTextNode);
}

function translateAttributes(root) {
  if (!root || root.nodeType !== Node.ELEMENT_NODE) return;
  const elements = [root, ...root.querySelectorAll('*')];

  elements.forEach((element) => {
    if (!(element instanceof Element)) return;
    if (element.closest('script, style, noscript, svg, [data-no-i18n]')) return;

    TRANSLATABLE_ATTRIBUTES.forEach((attribute) => {
      const raw = element.getAttribute(attribute);
      if (!raw) return;
      const source = normalize(raw);
      if (!source) return;

      let originals = attributeOriginals.get(element);
      if (!originals) {
        originals = new Map();
        attributeOriginals.set(element, originals);
      }

      if (currentLanguage === 'hi') {
        const translated = TEXT_TRANSLATIONS[source];
        if (!translated) return;
        if (!originals.has(attribute)) originals.set(attribute, raw);
        element.setAttribute(attribute, translated);
        return;
      }

      if (originals.has(attribute)) {
        const original = originals.get(attribute);
        if (element.getAttribute(attribute) !== original) {
          element.setAttribute(attribute, original);
        }
      }
    });
  });
}

function translateAddedNode(node) {
  if (currentLanguage !== 'hi') return;
  if (node.nodeType === Node.TEXT_NODE) {
    translateTextNodes(node);
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  if (node.closest('[data-no-i18n]')) return;
  translateTextNodes(node);
  translateAttributes(node);
}

function startObserver() {
  if (observer || typeof MutationObserver === 'undefined') return;
  observer = new MutationObserver((mutations) => {
    if (currentLanguage !== 'hi') return;
    mutations.forEach((mutation) => {
      mutation.addedNodes.forEach(translateAddedNode);
    });
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

export function applyLanguage() {
  document.documentElement.lang = currentLanguage;

  translateTextNodes(document.body);
  translateAttributes(document.body);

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
    new CustomEvent('apnadoc:languagechange', {
      detail: { language: currentLanguage },
    })
  );
}

export function initI18n() {
  applyLanguage();

  if (initialized) return;
  initialized = true;

  document.querySelectorAll('[data-language-option]').forEach((button) => {
    button.addEventListener('click', () => {
      const language = button.getAttribute('data-language-option');
      setLanguage(language);
    });
  });

  startObserver();
}
