import { initI18n } from '../shared/i18n.js';
import { hydrateIcons } from '../shared/icons.js';
import { $, $$, onReady, setHidden } from '../shared/dom.js';
import { EMERGENCY_SERVICES } from '../shared/catalog.js';

function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function showLocationError(message) {
  const card = $('[data-location-error]');
  const text = $('[data-location-error-text]');
  if (!card || !text) return;
  text.textContent = message;
  setHidden(card, false);
}

function applyDistances(userLocation) {
  const list = $('[data-emergency-list]');
  if (!list) return;

  const cards = $$('[data-service]', list);
  const entries = cards.map((card) => {
    const service = EMERGENCY_SERVICES.find(
      (item) => item.id === card.getAttribute('data-service')
    );
    if (!service) return { card, distance: null };
    const distance = calculateDistance(
      userLocation.lat,
      userLocation.lng,
      service.coordinates.lat,
      service.coordinates.lng
    );
    return { card, distance };
  });

  entries.forEach(({ card, distance }) => {
    if (distance === null || Number.isNaN(distance)) return;
    const badge = $('[data-distance-badge]', card);
    const time = $('[data-distance-time]', card);
    const timeText = $('[data-drive-time]', card);

    if (badge) {
      badge.textContent = `${distance.toFixed(1)} km away`;
      badge.hidden = false;
    }
    if (time && timeText) {
      timeText.textContent = `Estimated drive time: ${Math.ceil(distance * 2)} minutes`;
      time.hidden = false;
    }
  });

  entries
    .slice()
    .sort((a, b) => {
      if (a.distance === null) return 1;
      if (b.distance === null) return -1;
      return a.distance - b.distance;
    })
    .forEach(({ card }) => list.append(card));
}

onReady(() => {
  hydrateIcons();
  initI18n();

  $$('[data-call]').forEach((button) => {
    button.addEventListener('click', () => {
      window.location.href = `tel:${button.getAttribute('data-call')}`;
    });
  });

  $$('[data-directions]').forEach((button) => {
    button.addEventListener('click', () => {
      const destination = button.getAttribute('data-directions');
      window.open(
        `https://www.google.com/maps/dir/?api=1&destination=${destination}`,
        '_blank',
        'noopener'
      );
    });
  });

  if (!('geolocation' in navigator)) {
    showLocationError('Geolocation is not supported by this browser.');
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (position) => {
      applyDistances({
        lat: position.coords.latitude,
        lng: position.coords.longitude,
      });
    },
    () => {
      showLocationError(
        'Unable to get your location. Please enable location services.'
      );
    }
  );
});
