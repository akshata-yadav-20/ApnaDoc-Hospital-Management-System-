import { ICON_PATHS } from './icons-data.js';

const DEFAULT_SIZE = 4;

export function icon(name, { size = DEFAULT_SIZE, className = '', strokeWidth = 2 } = {}) {
  const paths = ICON_PATHS[name];
  if (!paths) {
    return '';
  }

  const dimension = Number(size) * 4;
  const classes = ['icon', `icon-${size}`, className].filter(Boolean).join(' ');

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${dimension}" height="${dimension}" ` +
    `viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${strokeWidth}" ` +
    `stroke-linecap="round" stroke-linejoin="round" class="${classes}" aria-hidden="true" ` +
    `focusable="false">${paths}</svg>`
  );
}

export function hydrateIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((placeholder) => {
    const name = placeholder.getAttribute('data-icon');
    const size = placeholder.getAttribute('data-size') || DEFAULT_SIZE;
    const extraClass = placeholder.getAttribute('data-icon-class') || '';
    const className = [
      ...placeholder.classList,
      ...extraClass.split(/\s+/).filter(Boolean),
    ]
      .filter((token) => token !== 'icon-slot')
      .join(' ');

    placeholder.outerHTML = icon(name, { size, className });
  });
}
