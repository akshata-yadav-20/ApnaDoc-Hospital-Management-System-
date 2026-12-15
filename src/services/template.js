import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const VIEWS_DIR = path.resolve(__dirname, '../../views');
const cache = new Map();

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function readView(relativePath) {
  if (cache.has(relativePath)) return cache.get(relativePath);
  const contents = fs.readFileSync(path.join(VIEWS_DIR, relativePath), 'utf8');
  cache.set(relativePath, contents);
  return contents;
}

function resolvePartials(template, depth = 0) {
  if (depth > 10) {
    throw new Error('Partial nesting is too deep.');
  }
  const resolved = template.replace(/\{\{>\s*([\w/-]+)\s*\}\}/g, (match, name) => {
    return readView(`partials/${name}.html`);
  });
  return resolved === template ? resolved : resolvePartials(resolved, depth + 1);
}

function evaluateConditionals(template, data) {
  let output = '';
  let cursor = 0;

  while (cursor < template.length) {
    const start = template.indexOf('{{#if ', cursor);
    if (start === -1) {
      output += template.slice(cursor);
      break;
    }

    output += template.slice(cursor, start);
    const tagEnd = template.indexOf('}}', start);
    if (tagEnd === -1) throw new Error('Unterminated {{#if}} tag.');
    const key = template.slice(start + 6, tagEnd).trim();

    let depth = 1;
    let scan = tagEnd + 2;
    let elseStart = -1;
    let blockEnd = -1;

    while (depth > 0) {
      const nextIf = template.indexOf('{{#if ', scan);
      const nextElse = template.indexOf('{{else}}', scan);
      const nextEnd = template.indexOf('{{/if}}', scan);

      if (nextEnd === -1) throw new Error(`Unterminated {{#if ${key}}} block.`);

      if (nextIf !== -1 && nextIf < nextEnd) {
        depth += 1;
        scan = nextIf + 6;
        continue;
      }
      if (nextElse !== -1 && nextElse < nextEnd) {
        if (depth === 1 && elseStart === -1) elseStart = nextElse;
        scan = nextElse + 8;
        continue;
      }
      depth -= 1;
      if (depth === 0) blockEnd = nextEnd;
      scan = nextEnd + 7;
    }

    const body =
      elseStart === -1
        ? template.slice(tagEnd + 2, blockEnd)
        : template.slice(tagEnd + 2, elseStart);
    const alternate =
      elseStart === -1 ? '' : template.slice(elseStart + 8, blockEnd);

    output += evaluateConditionals(data[key] ? body : alternate, data);
    cursor = blockEnd + 7;
  }

  return output;
}

function replaceVariables(template, data) {
  return template
    .replace(/\{\{\{\s*([\w.]+)\s*\}\}\}/g, (match, key) => String(data[key] ?? ''))
    .replace(/\{\{\s*([\w.]+)\s*\}\}/g, (match, key) => escapeHtml(data[key]));
}

export function renderTemplate(relativePath, data = {}) {
  let template = readView(relativePath);
  template = resolvePartials(template);
  template = evaluateConditionals(template, data);
  return replaceVariables(template, data);
}

export function renderPage({ view, content = '', user = null, title, styles = [], scripts = [] }) {
  const data = {
    user: Boolean(user),
    guest: !user,
    admin: user?.role === 'admin',
    USER_NAME: user?.name || '',
    ROLE_ICON: user?.role === 'admin' ? 'Shield' : 'User',
  };

  const pageContent = content || renderTemplate(`pages/${view}.html`, data);

  const styleTags = styles
    .map((href) => `<link rel="stylesheet" href="${escapeHtml(href)}">`)
    .join('\n    ');
  const scriptTags = scripts
    .map((src) => `<script type="module" src="${escapeHtml(src)}"></script>`)
    .join('\n    ');

  const nav = renderTemplate('partials/navigation.html', data);

  return renderTemplate('layout.html', {
    ...data,
    PAGE_TITLE: title,
    PAGE_STYLES: styleTags,
    PAGE_SCRIPTS: scriptTags,
    CONTENT: pageContent,
    NAV: nav,
  });
}

export function resetViewCache() {
  cache.clear();
}
