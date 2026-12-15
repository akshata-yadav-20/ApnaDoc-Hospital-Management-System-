import { createEl, clear, setHidden } from './dom.js';
import { icon } from './icons.js';
import { t } from './i18n.js';
import {
  addMonths,
  dateKey,
  formatMonthYear,
  formatPPP,
  getWeekdayLabels,
  getWeekdayNames,
  isSameDay,
  monthGrid,
  startOfDay,
  todayStart,
} from './format.js';

const OPEN_EVENT = 'apnadoc:datepickeropen';

export function createDatePicker(element, config = {}) {
  const trigger = element.querySelector('[data-datepicker-trigger]');
  const popover = element.querySelector('[data-datepicker-popover]');
  if (!trigger || !popover) {
    throw new Error('Date picker markup is incomplete.');
  }

  const {
    placeholder: initialPlaceholder = 'Pick a date',
    onChange = () => {},
    disabledDate = () => false,
    initialValue = null,
    ariaLabel = 'Choose date',
  } = config;

  let placeholder = initialPlaceholder;

  let selected = initialValue ? startOfDay(initialValue) : null;
  let viewMonth = new Date(
    (selected || new Date()).getFullYear(),
    (selected || new Date()).getMonth(),
    1
  );
  let focusDate = selected ? new Date(selected) : null;
  let open = false;
  let disabledFn = disabledDate;
  let isDisabled = false;

  const valueEl = trigger.querySelector('[data-datepicker-value]');
  const captionId = `calendar-caption-${Math.random().toString(36).slice(2)}`;

  popover.innerHTML = '';
  const calendar = createEl('div', {
    className: 'calendar',
    attrs: {
      role: 'dialog',
      'aria-modal': 'false',
      'aria-labelledby': captionId,
    },
  });

  const header = createEl('div', { className: 'calendar__header' });
  const prevButton = createEl('button', {
    className: 'calendar__nav calendar__nav--prev',
    attrs: { type: 'button', 'aria-label': t('Go to previous month') },
    html: icon('ChevronLeft', { size: 4 }),
  });
  const caption = createEl('div', {
    className: 'calendar__caption',
    attrs: { id: captionId, 'aria-live': 'polite' },
  });
  const nextButton = createEl('button', {
    className: 'calendar__nav calendar__nav--next',
    attrs: { type: 'button', 'aria-label': t('Go to next month') },
    html: icon('ChevronRight', { size: 4 }),
  });
  header.append(prevButton, caption, nextButton);

  const table = createEl('table', {
    className: 'calendar__table',
    attrs: { role: 'grid', 'aria-labelledby': captionId },
  });
  const thead = createEl('thead');
  const headRow = createEl('tr', { className: 'calendar__head-row', attrs: { role: 'row' } });

  const renderWeekdayHeader = () => {
    clear(headRow);
    const labels = getWeekdayLabels();
    const fullNames = getWeekdayNames();
    labels.forEach((label, index) => {
      const fullDay = fullNames[index];
      const span = createEl('span', {
        text: label,
        attrs: { 'aria-hidden': 'true' },
      });
      headRow.append(
        createEl(
          'th',
          {
            className: 'calendar__head-cell',
            attrs: { scope: 'col', abbr: fullDay, 'aria-label': fullDay },
          },
          [span]
        )
      );
    });
  };

  renderWeekdayHeader();
  thead.append(headRow);
  const tbody = createEl('tbody');
  table.append(thead, tbody);
  calendar.append(header, table);
  popover.append(calendar);

  const updateTrigger = () => {
    if (ariaLabel) trigger.setAttribute('aria-label', t(ariaLabel));
    if (!valueEl) return;
    valueEl.textContent = selected ? formatPPP(selected) : t(placeholder);
    valueEl.classList.toggle('is-placeholder', !selected);
    trigger.setAttribute('aria-expanded', String(open));
    trigger.setAttribute('aria-disabled', String(isDisabled));
    trigger.disabled = isDisabled;
  };

  const isDateDisabled = (date) => Boolean(disabledFn(date));

  const moveFocus = (nextDate, { rerender = true } = {}) => {
    focusDate = startOfDay(nextDate);
    if (focusDate.getMonth() !== viewMonth.getMonth() || focusDate.getFullYear() !== viewMonth.getFullYear()) {
      viewMonth = new Date(focusDate.getFullYear(), focusDate.getMonth(), 1);
    }
    if (rerender) renderCalendar();
    const key = dateKey(focusDate);
    const button = tbody.querySelector(`[data-date="${key}"]`);
    button?.focus();
  };

  const chooseDate = (date) => {
    if (isDateDisabled(date)) return;
    selected = startOfDay(date);
    updateTrigger();
    onChange(selected, { fromUser: true });
    close({ focus: true });
  };

  const handleDayKeydown = (event, date) => {
    let next = null;
    switch (event.key) {
      case 'ArrowLeft':
        next = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1);
        break;
      case 'ArrowRight':
        next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1);
        break;
      case 'ArrowUp':
        next = new Date(date.getFullYear(), date.getMonth(), date.getDate() - 7);
        break;
      case 'ArrowDown':
        next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + 7);
        break;
      case 'Home':
        next = new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay());
        break;
      case 'End':
        next = new Date(date.getFullYear(), date.getMonth(), date.getDate() + (6 - date.getDay()));
        break;
      case 'PageUp':
        next = new Date(date.getFullYear(), date.getMonth() - 1, date.getDate());
        break;
      case 'PageDown':
        next = new Date(date.getFullYear(), date.getMonth() + 1, date.getDate());
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        chooseDate(date);
        return;
      case 'Escape':
        event.preventDefault();
        close({ focus: true });
        return;
      default:
        return;
    }

    event.preventDefault();
    moveFocus(next);
  };

  const renderCalendar = () => {
    caption.textContent = formatMonthYear(viewMonth);
    clear(tbody);
    const today = todayStart();
    const weeks = monthGrid(viewMonth.getFullYear(), viewMonth.getMonth());

    weeks.forEach((week) => {
      const row = createEl('tr', { className: 'calendar__row', attrs: { role: 'row' } });
      week.forEach((date) => {
        const cell = createEl('td', {
          className: 'calendar__cell',
          attrs: { role: 'gridcell' },
        });
        const classes = ['calendar__day'];
        if (date.getMonth() !== viewMonth.getMonth()) classes.push('is-outside');
        if (isSameDay(date, today)) classes.push('is-today');
        if (selected && isSameDay(date, selected)) classes.push('is-selected');
        const disabled = isDateDisabled(date);
        if (disabled) classes.push('is-disabled');

        const isFocusable =
          (focusDate && isSameDay(date, focusDate)) ||
          (!focusDate && selected && isSameDay(date, selected)) ||
          (!focusDate && !selected && isSameDay(date, today) && !disabled);

        const button = createEl('button', {
          className: classes.join(' '),
          text: String(date.getDate()),
          attrs: {
            type: 'button',
            'data-date': dateKey(date),
            tabindex: isFocusable ? '0' : '-1',
            'aria-selected': String(Boolean(selected && isSameDay(date, selected))),
            'aria-disabled': disabled ? 'true' : 'false',
            'aria-current': isSameDay(date, today) ? 'date' : null,
            disabled,
          },
        });
        button.addEventListener('click', () => chooseDate(date));
        button.addEventListener('keydown', (event) => handleDayKeydown(event, date));
        cell.append(button);
        row.append(cell);
      });
      tbody.append(row);
    });
  };

  const firstAvailableInView = () => {
    const weeks = monthGrid(viewMonth.getFullYear(), viewMonth.getMonth());
    const days = weeks.flat();
    return (
      days.find(
        (date) =>
          date.getMonth() === viewMonth.getMonth() && !isDateDisabled(date)
      ) || days.find((date) => !isDateDisabled(date))
    );
  };

  const openCalendar = () => {
    if (open || isDisabled) return;
    document.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { element } }));
    open = true;
    if (selected) {
      viewMonth = new Date(selected.getFullYear(), selected.getMonth(), 1);
      focusDate = new Date(selected);
    } else {
      viewMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
      focusDate = firstAvailableInView() || todayStart();
    }
    renderCalendar();
    setHidden(popover, false);
    popover.classList.add('is-open');
    updateTrigger();
    const key = dateKey(focusDate);
    tbody.querySelector(`[data-date="${key}"]`)?.focus();
  };

  const close = ({ focus = false } = {}) => {
    if (!open) return;
    open = false;
    popover.classList.remove('is-open');
    setHidden(popover, true);
    updateTrigger();
    if (focus) trigger.focus({ preventScroll: true });
  };

  trigger.addEventListener('click', () => {
    if (open) close();
    else openCalendar();
  });

  trigger.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openCalendar();
    }
  });

  prevButton.addEventListener('click', () => {
    viewMonth = addMonths(viewMonth, -1);
    focusDate = firstAvailableInView() || new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1);
    renderCalendar();
  });

  nextButton.addEventListener('click', () => {
    viewMonth = addMonths(viewMonth, 1);
    focusDate = firstAvailableInView() || new Date(viewMonth.getFullYear(), viewMonth.getMonth(), 1);
    renderCalendar();
  });

  document.addEventListener(OPEN_EVENT, (event) => {
    if (event.detail.element !== element) close();
  });

  document.addEventListener('pointerdown', (event) => {
    if (open && !element.contains(event.target)) close();
  });

  const refresh = () => {
    prevButton.setAttribute('aria-label', t('Go to previous month'));
    nextButton.setAttribute('aria-label', t('Go to next month'));
    renderWeekdayHeader();
    updateTrigger();
    if (open) renderCalendar();
  };

  window.addEventListener('apnadoc:languagechange', refresh);

  updateTrigger();

  return {
    getValue: () => (selected ? new Date(selected) : null),
    setPlaceholder(nextPlaceholder) {
      placeholder = nextPlaceholder;
      updateTrigger();
    },
    refresh,
    setValue(nextValue, optionsArg = {}) {
      selected = nextValue ? startOfDay(nextValue) : null;
      updateTrigger();
      if (!optionsArg.silent) onChange(selected, { fromUser: false });
    },
    clear(optionsArg = {}) {
      this.setValue(null, optionsArg);
    },
    setDisabledDate(nextFn) {
      disabledFn = typeof nextFn === 'function' ? nextFn : () => false;
      if (open) renderCalendar();
    },
    setDisabled(nextDisabled) {
      isDisabled = Boolean(nextDisabled);
      if (isDisabled) close();
      updateTrigger();
    },
    open: openCalendar,
    close,
    element,
  };
}
