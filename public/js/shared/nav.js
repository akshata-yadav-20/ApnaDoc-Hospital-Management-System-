import { initDropdowns } from './dropdown.js';

export function initNavigation() {
  const toggle = document.querySelector('[data-mobile-toggle]');
  const panel = document.querySelector('[data-mobile-panel]');
  const nav = document.querySelector('.site-nav');

  initDropdowns(nav || document);

  if (toggle && panel) {
    const setMobileOpen = (open) => {
      toggle.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;

      const menuIcon = toggle.querySelector('[data-mobile-icon-open]');
      const closeIcon = toggle.querySelector('[data-mobile-icon-close]');
      if (menuIcon && closeIcon) {
        menuIcon.hidden = open;
        closeIcon.hidden = !open;
      }
    };

    toggle.addEventListener('click', () => {
      setMobileOpen(panel.hidden);
    });

    panel.querySelectorAll('a, [data-logout]').forEach((element) => {
      element.addEventListener('click', () => {
        if (element.tagName === 'A') setMobileOpen(false);
      });
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !panel.hidden) {
        setMobileOpen(false);
        toggle.focus();
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth >= 768 && !panel.hidden) {
        setMobileOpen(false);
      }
    });
  }

  document.querySelectorAll('[data-logout]').forEach((button) => {
    button.addEventListener('click', async (event) => {
      event.preventDefault();
      button.disabled = true;
      try {
        const { signOutFirebase } = await import('./firebase-auth.js');
        await signOutFirebase();
      } catch {
        // Firebase may not be configured; the server session is what matters.
      }
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { Accept: 'application/json' },
        });
      } catch {
        // Reloading still lets the server guard decide based on the session.
      }
      window.location.reload();
    });
  });
}
