import { createEl, clear, setHidden } from './dom.js';
import { icon } from './icons.js';
import { t } from './i18n.js';

let selectCounter = 0;
const OPEN_EVENT = 'apnadoc:selectopen';

export function createSelect(element, config = {}) {
  const trigger = element.querySelector('[data-select-trigger]');
  const popup = element.querySelector('[data-select-popup]');
  const list = element.querySelector('[data-select-list]');
  if (!trigger || !popup || !list) {
    throw new Error('Select markup is incomplete.');
  }

  const {
    placeholder: initialPlaceholder = 'Select an option',
    onChange = () => {},
    ariaLabel = '',
    disabled = false,
  } = config;

  let placeholder = initialPlaceholder;

  if (!list.id) {
    selectCounter += 1;
    list.id = `select-listbox-${selectCounter}`;
  }
  trigger.setAttribute('aria-controls', list.id);
  if (ariaLabel) trigger.setAttribute('aria-label', t(ariaLabel));

  let options = config.options ? [...config.options] : [];
  let value = config.value ?? '';
  let open = false;
  let activeIndex = -1;
  let typeahead = '';
  let typeaheadTimer = null;
  let isDisabled = disabled;

  const enabledOptions = () => options.filter((option) => !option.disabled);

  const selectedOption = () => options.find((option) => option.value === value);

  const localizePrice = (price) =>
    price === undefined || price === null
      ? ''
      : String(price).replace(/per day/g, t('per day'));

  const renderOptions = () => {
    clear(list);
    options.forEach((option, index) => {
      const optionId = `${list.id}-option-${index}`;
      const item = createEl('li', {
        className: 'select__option',
        attrs: {
          role: 'option',
          id: optionId,
          'aria-selected': String(option.value === value),
          'aria-disabled': option.disabled ? 'true' : 'false',
        },
        dataset: { value: option.value, index: String(index) },
      });

      const check = createEl('span', {
        className: 'select__check',
        html: icon('Check', { size: 3.5 }),
      });
      item.append(check);

      const content = createEl('span', { className: 'select-option__content' });
      if (option.icon) {
        content.append(createEl('span', { html: icon(option.icon, { size: 4 }) }));
      }

      const text = createEl('span', { className: 'select-option__text' });
      text.append(
        createEl('span', {
          className: option.description ? 'select-option__label' : '',
          text: t(option.label),
        })
      );
      if (option.description) {
        text.append(
          createEl('span', {
            className: 'select-option__meta',
            text: t(option.description),
          })
        );
      }
      content.append(text);

      item.append(check, content);
      if (option.price !== undefined && option.price !== null) {
        item.append(
          createEl('span', {
            className: 'select-option__price',
            text: localizePrice(option.price),
          })
        );
      }

      list.append(item);
    });
  };

  const updateTrigger = () => {
    const option = selectedOption();
    const valueEl = trigger.querySelector('[data-select-value]');
    if (!valueEl) return;
    valueEl.classList.toggle('is-placeholder', !option);
    valueEl.classList.toggle('select__value--selected', Boolean(option));
    if (!option) {
      valueEl.textContent = t(placeholder);
    } else {
      const content = createEl('span', { className: 'select-trigger__content' });
      if (option.icon) {
        content.append(
          createEl('span', {
            className: 'select-trigger__icon',
            html: icon(option.icon, { size: 4 }),
          })
        );
      }
      const text = createEl('span', { className: 'select-trigger__text' });
      text.append(
        createEl('span', {
          className: `select-trigger__label${
            option.description ? ' select-trigger__label--strong' : ''
          }`,
          text: t(option.label),
        })
      );
      if (option.description) {
        text.append(
          createEl('span', {
            className: 'select-trigger__meta',
            text: t(option.description),
          })
        );
      }
      content.append(text);
      if (option.price !== undefined && option.price !== null) {
        content.append(
          createEl('span', {
            className: 'select-trigger__price',
            text: localizePrice(option.price),
          })
        );
      }
      valueEl.replaceChildren(content);
    }
    trigger.setAttribute('aria-expanded', String(open));
    trigger.setAttribute('aria-disabled', String(isDisabled));
    trigger.disabled = isDisabled;
  };

  const setActive = (index, { scroll = true } = {}) => {
    const items = Array.from(list.querySelectorAll('[role="option"]'));
    if (!items.length) return;
    activeIndex = Math.max(0, Math.min(index, items.length - 1));
    items.forEach((item, itemIndex) => {
      item.classList.toggle('is-active', itemIndex === activeIndex);
    });
    const active = items[activeIndex];
    if (!active) return;
    trigger.setAttribute('aria-activedescendant', active.id);
    if (scroll) {
      active.scrollIntoView({ block: 'nearest' });
    }
  };

  const openMenu = () => {
    if (open || isDisabled) return;
    document.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { element } }));
    open = true;
    setHidden(popup, false);
    popup.classList.add('is-open');
    updateTrigger();

    const selectedIndex = options.findIndex((option) => option.value === value);
    const firstEnabled = options.findIndex((option) => !option.disabled);
    setActive(selectedIndex >= 0 ? selectedIndex : Math.max(firstEnabled, 0), {
      scroll: false,
    });
  };

  const closeMenu = ({ focus = false } = {}) => {
    if (!open) return;
    open = false;
    popup.classList.remove('is-open');
    setHidden(popup, true);
    trigger.removeAttribute('aria-activedescendant');
    list.querySelectorAll('.is-active').forEach((item) => item.classList.remove('is-active'));
    updateTrigger();
    if (focus) trigger.focus({ preventScroll: true });
  };

  const select = (nextValue, { silent = false, fromUser = false } = {}) => {
    const option = options.find((item) => item.value === nextValue);
    value = option ? option.value : '';
    renderOptions();
    updateTrigger();
    if (!silent) {
      onChange(value, option || null, { fromUser });
    }
  };

  const moveActive = (direction) => {
    const count = options.length;
    if (!count) return;
    const start = activeIndex;
    for (let step = 1; step <= count; step += 1) {
      const next = (start + direction * step + count * 2) % count;
      if (!options[next].disabled) {
        setActive(next);
        break;
      }
    }
  };

  trigger.addEventListener('click', () => {
    if (open) closeMenu();
    else openMenu();
  });

  trigger.addEventListener('keydown', (event) => {
    if (isDisabled) return;

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) {
        openMenu();
        if (event.key === 'ArrowUp') {
          for (let index = options.length - 1; index >= 0; index -= 1) {
            if (!options[index].disabled) {
              setActive(index);
              break;
            }
          }
        }
      } else {
        moveActive(event.key === 'ArrowDown' ? 1 : -1);
      }
      return;
    }

    if (event.key === 'Home' && open) {
      event.preventDefault();
      setActive(options.findIndex((option) => !option.disabled));
      return;
    }

    if (event.key === 'End' && open) {
      event.preventDefault();
      const reversed = options.map((option, index) => ({ option, index })).reverse();
      const last = reversed.find((item) => !item.option.disabled);
      if (last) setActive(last.index);
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!open) {
        openMenu();
      } else {
        const option = options[activeIndex];
        if (option && !option.disabled) {
          select(option.value, { fromUser: true });
          closeMenu({ focus: true });
        }
      }
      return;
    }

    if (event.key === 'Escape' && open) {
      event.preventDefault();
      closeMenu({ focus: true });
      return;
    }

    if (event.key === 'Tab' && open) {
      closeMenu();
      return;
    }

    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      typeahead += event.key.toLowerCase();
      if (typeaheadTimer) window.clearTimeout(typeaheadTimer);
      typeaheadTimer = window.setTimeout(() => {
        typeahead = '';
      }, 500);

      const match = options.findIndex(
        (option) =>
          !option.disabled && String(option.label).toLowerCase().startsWith(typeahead)
      );
      if (match >= 0) {
        if (!open) openMenu();
        setActive(match);
      }
    }
  });

  list.addEventListener('click', (event) => {
    const item = event.target.closest('[role="option"]');
    if (!item) return;
    const option = options[Number(item.dataset.index)];
    if (!option || option.disabled) return;
    select(option.value, { fromUser: true });
    closeMenu({ focus: true });
  });

  document.addEventListener(OPEN_EVENT, (event) => {
    if (event.detail.element !== element) closeMenu();
  });

  document.addEventListener('pointerdown', (event) => {
    if (open && !element.contains(event.target)) closeMenu();
  });

  renderOptions();
  updateTrigger();

  const refresh = () => {
    if (ariaLabel) trigger.setAttribute('aria-label', t(ariaLabel));
    renderOptions();
    updateTrigger();
  };

  window.addEventListener('apnadoc:languagechange', refresh);

  return {
    getValue: () => value,
    setValue: (nextValue, optionsArg = {}) => select(nextValue, optionsArg),
    clear: (optionsArg = {}) => select('', optionsArg),
    setPlaceholder(nextPlaceholder) {
      placeholder = nextPlaceholder;
      updateTrigger();
    },
    refresh,
    setOptions(nextOptions, { keepValue = true } = {}) {
      options = [...nextOptions];
      if (keepValue && !options.some((option) => option.value === value)) {
        select('', { silent: true });
        return;
      }
      renderOptions();
      updateTrigger();
    },
    setDisabled(nextDisabled) {
      isDisabled = Boolean(nextDisabled);
      if (isDisabled) closeMenu();
      updateTrigger();
    },
    open: openMenu,
    close: closeMenu,
    getOptions: () => [...options],
    element,
  };
}

export function initFilterSelects(root = document) {
  return Array.from(root.querySelectorAll('[data-filter-select]')).map((element) =>
    createSelect(element, {
      options: JSON.parse(element.getAttribute('data-options') || '[]'),
      value: element.getAttribute('data-value') || '',
      ariaLabel: element.getAttribute('data-label') || 'Filter',
      onChange: () => {
        element.dispatchEvent(
          new CustomEvent('apnadoc:selectchange', {
            bubbles: true,
            detail: { value: element.__select?.getValue() },
          })
        );
      },
    })
  );
}
