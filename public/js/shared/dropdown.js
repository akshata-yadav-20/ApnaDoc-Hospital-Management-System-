const OPEN_EVENT = 'apnadoc:dropdownopen';

function getItems(panel) {
  return Array.from(
    panel.querySelectorAll('[role="menuitem"], [role="menuitemradio"]')
  ).filter((item) => !item.hasAttribute('disabled'));
}

export function initDropdown(dropdown) {
  const trigger = dropdown.querySelector('[data-dropdown-trigger]');
  const panel = dropdown.querySelector('[data-dropdown-panel]');
  if (!trigger || !panel) return null;

  let open = false;

  const setOpen = (next, { focusFirst = false, returnFocus = false } = {}) => {
    if (next === open) return;
    open = next;

    trigger.setAttribute('aria-expanded', String(open));

    if (open) {
      document.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { dropdown } }));
      panel.hidden = false;
      panel.classList.add('is-open');
      if (focusFirst) {
        const items = getItems(panel);
        items[0]?.focus();
      }
    } else {
      panel.classList.remove('is-open');
      panel.hidden = true;
      if (returnFocus) trigger.focus();
    }
  };

  trigger.addEventListener('click', (event) => {
    event.preventDefault();
    setOpen(!open, { focusFirst: !open });
  });

  trigger.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true, { focusFirst: true });
      const items = getItems(panel);
      if (event.key === 'ArrowUp') items[items.length - 1]?.focus();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      setOpen(!open, { focusFirst: !open });
    } else if (event.key === 'Escape' && open) {
      event.preventDefault();
      setOpen(false, { returnFocus: true });
    }
  });

  panel.addEventListener('keydown', (event) => {
    const items = getItems(panel);
    const currentIndex = items.indexOf(document.activeElement);

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const direction = event.key === 'ArrowDown' ? 1 : -1;
      const nextIndex =
        currentIndex === -1
          ? direction === 1
            ? 0
            : items.length - 1
          : (currentIndex + direction + items.length) % items.length;
      items[nextIndex]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      items[items.length - 1]?.focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false, { returnFocus: true });
    } else if (event.key === 'Tab') {
      setOpen(false);
    }
  });

  panel.addEventListener('click', (event) => {
    const item = event.target.closest('[role="menuitem"], [role="menuitemradio"]');
    if (!item) return;
    const isLink = item.tagName === 'A' && item.getAttribute('href');
    setOpen(false, { returnFocus: !isLink });
  });

  document.addEventListener(OPEN_EVENT, (event) => {
    if (event.detail.dropdown !== dropdown) {
      setOpen(false);
    }
  });

  document.addEventListener('pointerdown', (event) => {
    if (open && !dropdown.contains(event.target)) {
      setOpen(false);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (open && event.key === 'Escape') {
      setOpen(false, { returnFocus: true });
    }
  });

  return {
    open: () => setOpen(true),
    close: () => setOpen(false),
    isOpen: () => open,
  };
}

export function initDropdowns(root = document) {
  root.querySelectorAll('[data-dropdown]').forEach((dropdown) => {
    if (!dropdown.dataset.dropdownReady) {
      dropdown.dataset.dropdownReady = 'true';
      initDropdown(dropdown);
    }
  });
}
