import { initI18n, t } from '../shared/i18n.js';
import { hydrateIcons, icon } from '../shared/icons.js';
import { $, createEl, clear, onReady, setHidden } from '../shared/dom.js';
import { apiFetch } from '../shared/api.js';
import { createSelect } from '../shared/select.js';
import { formatListDate } from '../shared/format.js';

const STATUS = {
  pending: { label: 'Pending', badge: 'admin-badge--yellow', icon: 'Clock3' },
  confirmed: { label: 'Confirmed', badge: 'admin-badge--green', icon: 'CheckCircle' },
  completed: { label: 'Completed', badge: 'admin-badge--blue', icon: 'CheckCircle' },
  cancelled: { label: 'Cancelled', badge: 'admin-badge--red', icon: 'XCircle' },
};

function statusBadge(status) {
  const config = STATUS[status] || STATUS.pending;
  const badge = createEl('span', {
    className: `badge admin-badge ${config.badge}`,
  });
  badge.append(
    createEl('span', { html: icon(config.icon, { size: 4 }) }),
    createEl('span', { text: t(config.label) })
  );
  return badge;
}

function detail(iconName, lines) {
  const wrap = createEl('div', { className: 'admin-detail' });
  const iconWrap = createEl('span', {
    className: 'admin-detail__icon',
    html: icon(iconName, { size: 4 }),
  });
  const body = createEl('div');
  lines.forEach((line) => {
    body.append(
      createEl('div', {
        className: line.className,
        text: line.text,
        attrs: line.attrs,
      })
    );
  });
  wrap.append(iconWrap, body);
  return wrap;
}

function actionButton(label, iconName, className, onClick) {
  const button = createEl('button', {
    className: `btn btn--sm admin-action ${className}`,
    attrs: { type: 'button' },
  });
  if (iconName) {
    button.append(createEl('span', { html: icon(iconName, { size: 4 }) }));
  }
  button.append(createEl('span', { text: t(label) }));
  button.addEventListener('click', () => onClick(button));
  return button;
}

onReady(() => {
  hydrateIcons();
  initI18n();

  const list = $('[data-admin-list]');
  const empty = $('[data-admin-empty]');
  const search = $('[data-admin-search]');
  const statNodes = document.querySelectorAll('[data-stat]');
  let appointments = [];

  const filterSelect = createSelect($('[data-select="status-filter"]'), {
    placeholder: 'All Status',
    value: 'all',
    ariaLabel: 'Filter appointments by status',
    options: [
      { value: 'all', label: 'All Status' },
      { value: 'pending', label: 'Pending' },
      { value: 'confirmed', label: 'Confirmed' },
      { value: 'completed', label: 'Completed' },
      { value: 'cancelled', label: 'Cancelled' },
    ],
    onChange: () => renderList(),
  });

  function renderStats() {
    const counts = {
      total: appointments.length,
      pending: 0,
      confirmed: 0,
      completed: 0,
      cancelled: 0,
    };
    appointments.forEach((appointment) => {
      if (counts[appointment.status] !== undefined) {
        counts[appointment.status] += 1;
      }
    });
    statNodes.forEach((node) => {
      const key = node.getAttribute('data-stat');
      node.textContent = String(counts[key] ?? 0);
    });
  }

  async function updateStatus(appointment, status, button) {
    button.disabled = true;
    try {
      const data = await apiFetch(
        `/api/admin/appointments/${appointment.id}/status`,
        { method: 'PATCH', body: { status } }
      );
      const index = appointments.findIndex((item) => item.id === appointment.id);
      if (index >= 0) {
        appointments[index] = data.appointment;
      }
      renderStats();
      renderList();
    } catch (error) {
      console.error(error);
      button.disabled = false;
    }
  }

  function renderCard(appointment) {
    const card = createEl('article', { className: 'card admin-card' });

    const header = createEl('div', { className: 'card__header' });
    const top = createEl('div', { className: 'admin-card__top' });
    const patient = createEl('div', { className: 'admin-card__patient' });
    const title = createEl('h2', { className: 'card__title admin-card__title' });
    title.append(
      createEl('span', { html: icon('User', { size: 5 }) }),
      createEl('span', { text: appointment.patientName, attrs: { 'data-no-i18n': '' } })
    );
    const meta = createEl('p', {
      className: 'card__description admin-card__meta',
      text: `${appointment.patientEmail} • ${appointment.patientPhone}`,
      attrs: { 'data-no-i18n': '' },
    });
    patient.append(title, meta);
    top.append(patient, statusBadge(appointment.status));
    header.append(top);

    const content = createEl('div', { className: 'card__content' });
    const grid = createEl('div', { className: 'admin-detail-grid' });
    grid.append(
      detail('Stethoscope', [
        { className: 'admin-detail__label', text: t(appointment.department) },
        {
          className: 'admin-detail__meta',
          text: appointment.doctor,
          attrs: { 'data-no-i18n': '' },
        },
      ]),
      detail('Calendar', [
        {
          className: 'admin-detail__text',
          text: formatListDate(new Date(appointment.date)),
        },
      ]),
      detail('Clock', [
        { className: 'admin-detail__text', text: appointment.time },
      ]),
      createEl('div', {
        className: 'admin-detail__text',
        text: `${t('Booked:')} ${formatListDate(new Date(appointment.createdAt))}`,
      })
    );

    const reason = createEl('div', { className: 'admin-reason' });
    const reasonText = createEl('p', { className: 'admin-reason__text' });
    reasonText.append(
      createEl('strong', { text: `${t('Reason:')} ` }),
      createEl('span', {
        text: appointment.reason,
        attrs: { 'data-no-i18n': '' },
      })
    );
    reason.append(reasonText);

    const actions = createEl('div', { className: 'admin-actions' });
    if (appointment.status === 'pending') {
      actions.append(
        actionButton(
          'Confirm',
          'CheckCircle',
          'admin-action--confirm',
          (button) => updateStatus(appointment, 'confirmed', button)
        ),
        actionButton(
          'Cancel',
          'XCircle',
          'btn--outline admin-action--cancel',
          (button) => updateStatus(appointment, 'cancelled', button)
        )
      );
    } else if (appointment.status === 'confirmed') {
      actions.append(
        actionButton(
          'Mark Complete',
          '',
          'admin-action--complete',
          (button) => updateStatus(appointment, 'completed', button)
        ),
        actionButton(
          'Cancel',
          '',
          'btn--outline admin-action--cancel',
          (button) => updateStatus(appointment, 'cancelled', button)
        )
      );
    }

    content.append(grid, reason, actions);
    card.append(header, content);
    return card;
  }

  function renderList() {
    const term = String(search.value || '').trim().toLowerCase();
    const status = filterSelect.getValue();
    const filtered = appointments.filter((appointment) => {
      const matchesSearch =
        appointment.patientName.toLowerCase().includes(term) ||
        appointment.doctor.toLowerCase().includes(term) ||
        appointment.department.toLowerCase().includes(term);
      const matchesStatus = status === 'all' || appointment.status === status;
      return matchesSearch && matchesStatus;
    });

    clear(list);
    filtered.forEach((appointment) => list.append(renderCard(appointment)));
    setHidden(empty, filtered.length > 0);
  }

  search.addEventListener('input', renderList);

  window.addEventListener('apnadoc:languagechange', () => {
    if (appointments.length) renderList();
  });

  apiFetch('/api/admin/appointments')
    .then((data) => {
      appointments = data?.appointments || [];
      renderStats();
      renderList();
    })
    .catch((error) => {
      console.error(error);
      renderStats();
      renderList();
    });
});
