import { apiFetch } from '../shared/api.js';
import { $, createEl, onReady } from '../shared/dom.js';
import { icon } from '../shared/icons.js';

const STATUS_CLASSES = {
  confirmed: 'badge--green',
  pending: 'badge--yellow',
  cancelled: 'badge--red',
  completed: 'badge--gray',
};

function badge(status) {
  const className = STATUS_CLASSES[status] || 'badge--gray';
  return createEl('span', {
    className: `badge ${className}`,
    text: status.charAt(0).toUpperCase() + status.slice(1),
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
    createEl('span', { text: appointment.department })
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
  grid.append(
    meta('Calendar', new Date(appointment.date).toLocaleDateString()),
    meta('Clock', appointment.time),
    createEl('p', { className: 'appointment-card__reason', text: appointment.reason })
  );

  const actions = createEl('div', { className: 'appointment-card__actions' });
  if (appointment.status === 'pending') {
    actions.append(
      createEl('button', {
        className: 'btn btn--outline btn--sm',
        text: 'Cancel',
        attrs: { type: 'button' },
      })
    );
  }
  actions.append(
    createEl('button', {
      className: 'btn btn--outline btn--sm',
      text: 'Reschedule',
      attrs: { type: 'button' },
    })
  );

  content.append(grid, actions);
  card.append(header, content);
  return card;
}

async function loadAppointments() {
  const loading = $('[data-appointments-loading]');
  const list = $('[data-appointments-list]');
  const empty = $('[data-appointments-empty]');

  try {
    const data = await apiFetch('/api/appointments');
    const appointments = data?.appointments || [];

    loading.hidden = true;
    if (!appointments.length) {
      empty.hidden = false;
      return;
    }

    list.hidden = false;
    appointments.forEach((appointment) => {
      list.append(renderAppointment(appointment));
    });
  } catch (error) {
    loading.hidden = true;
    empty.hidden = false;
    console.error(error);
  }
}

onReady(() => {
  loadAppointments();
});
