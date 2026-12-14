import { onReady } from './dom.js';
import { hydrateIcons } from './icons.js';
import { initI18n } from './i18n.js';
import { initNavigation } from './nav.js';

onReady(() => {
  hydrateIcons();
  initI18n();
  initNavigation();
});
