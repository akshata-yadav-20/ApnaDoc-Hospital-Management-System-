import { initI18n, t } from '../shared/i18n.js';
import { hydrateIcons, icon } from '../shared/icons.js';
import { $, createEl, clear, onReady, setHidden } from '../shared/dom.js';
import { apiFetch } from '../shared/api.js';
import { createSelect } from '../shared/select.js';
import { formatListDate } from '../shared/format.js';

const STATUS = {
  pending: { label: 'Pending', badge: 'admin-badge--yellow', icon: 'Clock3' },
  confirmed: { label: 'Confirmed', badge: 'admin-badge--green', icon: 'CheckCircle' },
  occupied: { label: 'Occupied', badge: 'admin-badge--blue', icon: 'Bed' },
  discharged: { label: 'Discharged', badge: 'admin-badge--gray', icon: 'CheckCircle' },
  cancelled: { label: 'Cancelled', badge: 'admin-badge--red', icon: 'XCircle' },
};

const BED_TYPE_LABELS = {
  general: 'General Ward',
  private: 'Private Room',
  icu: 'ICU',
  emergency: 'Emergency',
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
  let bookings = [];

  const filterSelect = createSelect($('[data-select="status-filter"]'), {
    placeholder: 'All Status',
    value: 'all',
    ariaLabel: 'Filter bed bookings by status',
    options: [
      { value: 'all', label: 'All Status' },
      { value: 'pending', label: 'Pending' },
      { value: 'confirmed', label: 'Confirmed' },
      { value: 'occupied', label: 'Occupied' },
      { value: 'discharged', label: 'Discharged' },
      { value: 'cancelled', label: 'Cancelled' },
    ],
    onChange: () => renderList(),
  });

  function renderStats() {
    const counts = {
      total: bookings.length,
      pending: 0,
      confirmed: 0,
      occupied: 0,
      discharged: 0,
      cancelled: 0,
    };
    bookings.forEach((booking) => {
      if (counts[booking.status] !== undefined) {
        counts[booking.status] += 1;
      }
    });
    statNodes.forEach((node) => {
      const key = node.getAttribute('data-stat');
      node.textContent = String(counts[key] ?? 0);
    });
  }

  async function updateStatus(booking, status, button) {
    button.disabled = true;
    try {
      const data = await apiFetch(`/api/admin/bed-bookings/${booking.id}/status`, {
        method: 'PATCH',
        body: { status },
      });
      const index = bookings.findIndex((item) => item.id === booking.id);
      if (index >= 0) {
        bookings[index] = data.booking;
      }
      renderStats();
      renderList();
    } catch (error) {
      console.error(error);
      button.disabled = false;
    }
  }

  function renderCard(booking) {
    const card = createEl('article', { className: 'card admin-card' });

    const header = createEl('div', { className: 'card__header' });
    const top = createEl('div', { className: 'admin-card__top' });
    const patient = createEl('div', { className: 'admin-card__patient' });
    const title = createEl('h2', { className: 'card__title admin-card__title' });
    title.append(
      createEl('span', { html: icon('User', { size: 5 }) }),
      createEl('span', { text: booking.patientName, attrs: { 'data-no-i18n': '' } })
    );
    if (booking.bedNumber) {
      title.append(
        createEl('span', {
          className: 'badge badge--outline admin-bed-number',
          text: `${t('Bed')} ${booking.bedNumber}`,
          attrs: { 'data-no-i18n': '' },
        })
      );
    }
    const meta = createEl('p', {
      className: 'card__description admin-card__meta',
      text: `${booking.patientEmail} • ${booking.patientPhone}`,
      attrs: { 'data-no-i18n': '' },
    });
    patient.append(title, meta);
    top.append(patient, statusBadge(booking.status));
    header.append(top);

    const content = createEl('div', { className: 'card__content' });
    const grid = createEl('div', { className: 'admin-detail-grid' });
    grid.append(
      detail('Bed', [
        {
          className: 'admin-detail__label',
          text: t(BED_TYPE_LABELS[booking.bedType] || booking.bedType),
        },
        { className: 'admin-detail__meta', text: t(booking.ward) },
      ]),
      detail('Calendar', [
        { className: 'admin-detail__label', text: t('Admission') },
        {
          className: 'admin-detail__meta',
          text: formatListDate(new Date(booking.admissionDate)),
        },
      ])
    );

    if (booking.dischargeDate) {
      grid.append(
        detail('Calendar', [
          { className: 'admin-detail__label', text: t('Discharge') },
          {
            className: 'admin-detail__meta',
            text: formatListDate(new Date(booking.dischargeDate)),
          },
        ])
      );
    }

    grid.append(
      createEl('div', {
        className: 'admin-detail__text',
        text: `${t('Emergency:')} ${booking.emergencyContact}`,
      })
    );

    const reason = createEl('div', { className: 'admin-reason' });
    const reasonText = createEl('p', { className: 'admin-reason__text' });
    reasonText.append(
      createEl('strong', { text: `${t('Reason:')} ` }),
      createEl('span', {
        text: booking.reason,
        attrs: { 'data-no-i18n': '' },
      })
    );
    reason.append(
      reasonText,
      createEl('p', {
        className: 'admin-reason__booked',
        text: `${t('Booked:')} ${formatListDate(new Date(booking.createdAt))}`,
      })
    );

    const actions = createEl('div', { className: 'admin-actions' });
    if (booking.status === 'pending') {
      actions.append(
        actionButton(
          'Confirm & Assign Bed',
          'CheckCircle',
          'admin-action--confirm',
          (button) => updateStatus(booking, 'confirmed', button)
        ),
        actionButton(
          'Cancel',
          'XCircle',
          'btn--outline admin-action--cancel',
          (button) => updateStatus(booking, 'cancelled', button)
        )
      );
    } else if (booking.status === 'confirmed') {
      actions.append(
        actionButton(
          'Mark as Occupied',
          '',
          'admin-action--complete',
          (button) => updateStatus(booking, 'occupied', button)
        ),
        actionButton(
          'Cancel',
          '',
          'btn--outline admin-action--cancel',
          (button) => updateStatus(booking, 'cancelled', button)
        )
      );
    } else if (booking.status === 'occupied') {
      actions.append(
        actionButton(
          'Discharge Patient',
          '',
          'admin-action--discharge',
          (button) => updateStatus(booking, 'discharged', button)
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
    const filtered = bookings.filter((booking) => {
      const matchesSearch =
        booking.patientName.toLowerCase().includes(term) ||
        booking.ward.toLowerCase().includes(term) ||
        booking.bedType.toLowerCase().includes(term);
      const matchesStatus = status === 'all' || booking.status === status;
      return matchesSearch && matchesStatus;
    });

    clear(list);
    filtered.forEach((booking) => list.append(renderCard(booking)));
    setHidden(empty, filtered.length > 0);
  }

  search.addEventListener('input', renderList);

  window.addEventListener('apnadoc:languagechange', () => {
    if (bookings.length) renderList();
  });

  apiFetch('/api/admin/bed-bookings')
    .then((data) => {
      bookings = data?.bookings || [];
      renderStats();
      renderList();
    })
    .catch((error) => {
      console.error(error);
      renderStats();
      renderList();
    });
});
