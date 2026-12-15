import { initI18n, t } from '../shared/i18n.js';
import { apiFetch } from '../shared/api.js';
import { $, clear, createEl, onReady } from '../shared/dom.js';
import { icon } from '../shared/icons.js';
import { formatListDate } from '../shared/format.js';

const STATUS_CLASSES = {
  confirmed: 'badge--green',
  pending: 'badge--yellow',
  cancelled: 'badge--red',
  completed: 'badge--gray',
};

const STATUS_LABELS = {
  confirmed: 'Confirmed',
  pending: 'Pending',
  cancelled: 'Cancelled',
  completed: 'Completed',
};

function badge(status) {
  const className = STATUS_CLASSES[status] || 'badge--gray';
  return createEl('span', {
    className: `badge ${className}`,
    text: t(STATUS_LABELS[status] || status.charAt(0).toUpperCase() + status.slice(1)),
  });
}

function meta(iconName, text) {
  const wrap = createEl('div', { className: 'appointment-card__meta' });
  wrap.append(
    createEl('span', { html: icon(iconName, { size: 4 }), attrs: { 'aria-hidden': 'true' } }),
    createEl('span', { text })
  );
  return wrap;
}

function renderAppointment(appointment) {
  const card = createEl('article', { className: 'card appointment-card' });

  const header = createEl('div', { className: 'card__header appointment-card__header' });
  const titleWrap = createEl('div');
  const title = createEl('h2', { className: 'appointment-card__title' });
  title.append(
    createEl('span', { html: icon('Stethoscope', { size: 5 }) }),
    createEl('span', { text: t(appointment.department) })
  );

  const doctor = createEl('p', { className: 'appointment-card__doctor' });
  doctor.append(
    createEl('span', { html: icon('User', { size: 4 }) }),
    createEl('span', { text: appointment.doctor })
  );

  titleWrap.append(title, doctor);
  header.append(titleWrap, badge(appointment.status));

  const content = createEl('div', { className: 'card__content' });
  const grid = createEl('div', { className: 'appointment-card__grid' });
  const reason = createEl('p', {
    className: 'appointment-card__reason',
    text: appointment.reason,
  });
  reason.setAttribute('data-no-i18n', '');
  grid.append(
    meta('Calendar', formatListDate(appointment.date)),
    meta('Clock', appointment.time),
    reason
  );

  const actions = createEl('div', { className: 'appointment-card__actions' });
  if (appointment.status === 'pending') {
    actions.append(
      createEl('button', {
        className: 'btn btn--outline btn--sm',
        text: t('Cancel'),
        attrs: { type: 'button' },
      })
    );
  }
  actions.append(
    createEl('button', {
      className: 'btn btn--outline btn--sm',
      text: t('Reschedule'),
      attrs: { type: 'button' },
    })
  );

  content.append(grid, actions);
  card.append(header, content);
  return card;
}

onReady(() => {
  initI18n();

  const loading = $('[data-appointments-loading]');
  const list = $('[data-appointments-list]');
  const empty = $('[data-appointments-empty]');
  let appointments = [];
  let loaded = false;

  function render() {
    if (!loaded) return;
    clear(list);
    if (!appointments.length) {
      list.hidden = true;
      empty.hidden = false;
      return;
    }
    empty.hidden = true;
    list.hidden = false;
    appointments.forEach((appointment) => list.append(renderAppointment(appointment)));
  }

  async function loadAppointments() {
    try {
      const data = await apiFetch('/api/appointments');
      appointments = data?.appointments || [];
      loaded = true;
      loading.hidden = true;
      render();
    } catch (error) {
      loaded = true;
      loading.hidden = true;
      empty.hidden = false;
      console.error(error);
    }
  }

  window.addEventListener('apnadoc:languagechange', render);

  loadAppointments();
});
