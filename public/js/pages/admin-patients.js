import { initI18n, t } from '../shared/i18n.js';
import { hydrateIcons, icon } from '../shared/icons.js';
import { $, createEl, clear, onReady, setHidden } from '../shared/dom.js';
import { apiFetch } from '../shared/api.js';
import { createSelect } from '../shared/select.js';
import { formatListDate } from '../shared/format.js';

function genderIcon(gender) {
  if (gender === 'female') return '👩';
  if (gender === 'male') return '👨';
  return '👤';
}

function detail(iconName, label, value, options = {}) {
  const wrap = createEl('div', { className: 'admin-detail' });
  wrap.append(
    createEl('span', {
      className: 'admin-detail__icon',
      html: icon(iconName, { size: 4 }),
    })
  );
  const body = createEl('div');
  body.append(
    createEl('div', { className: 'admin-detail__label', text: label }),
    createEl('div', {
      className: 'admin-detail__meta',
      text: value,
      attrs: options.raw ? { 'data-no-i18n': '' } : undefined,
    })
  );
  wrap.append(body);
  return wrap;
}

onReady(() => {
  hydrateIcons();
  initI18n();

  const list = $('[data-admin-list]');
  const empty = $('[data-admin-empty]');
  const search = $('[data-admin-search]');
  const statNodes = document.querySelectorAll('[data-stat]');
  let patients = [];

  const filterSelect = createSelect($('[data-select="status-filter"]'), {
    placeholder: 'All Status',
    value: 'all',
    ariaLabel: 'Filter patients by status',
    options: [
      { value: 'all', label: 'All Status' },
      { value: 'active', label: 'Active' },
      { value: 'inactive', label: 'Inactive' },
    ],
    onChange: () => renderList(),
  });

  function renderStats() {
    const counts = { total: patients.length, active: 0, inactive: 0 };
    patients.forEach((patient) => {
      if (counts[patient.status] !== undefined) {
        counts[patient.status] += 1;
      }
    });
    statNodes.forEach((node) => {
      const key = node.getAttribute('data-stat');
      node.textContent = String(counts[key] ?? 0);
    });
  }

  function renderCard(patient) {
    const card = createEl('article', { className: 'card admin-card admin-card--patient' });

    const header = createEl('div', { className: 'card__header' });
    const top = createEl('div', { className: 'admin-card__top' });
    const patientInfo = createEl('div', { className: 'admin-card__patient' });

    const title = createEl('h2', { className: 'admin-card__title admin-patient-title' });
    const textWrap = createEl('div');
    textWrap.append(
      createEl('div', {
        className: 'admin-patient-name',
        text: patient.name,
        attrs: { 'data-no-i18n': '' },
      }),
      createEl('div', {
        className: 'admin-patient-sub',
        text: `${patient.age} ${t('years')} • ${patient.bloodGroup} ${t('blood group')}`,
      })
    );
    title.append(
      createEl('span', {
        className: 'admin-patient-emoji',
        text: genderIcon(patient.gender),
      }),
      textWrap
    );

    const contact = createEl('div', {
      className: 'card__description admin-patient-contact',
    });
    contact.append(
      createEl('span', { className: 'admin-patient-contact__item' }, [
        createEl('span', { html: icon('Mail', { size: 4 }) }),
        createEl('span', { text: patient.email, attrs: { 'data-no-i18n': '' } }),
      ]),
      createEl('span', { className: 'admin-patient-contact__item' }, [
        createEl('span', { html: icon('Phone', { size: 4 }) }),
        createEl('span', { text: patient.phone, attrs: { 'data-no-i18n': '' } }),
      ])
    );

    patientInfo.append(title, contact);

    const active = patient.status === 'active';
    const badge = createEl('span', {
      className: `badge admin-badge ${
        active ? 'admin-badge--active' : 'admin-badge--inactive'
      }`,
      text: t(active ? 'Active' : 'Inactive'),
    });

    top.append(patientInfo, badge);
    header.append(top);

    const content = createEl('div', { className: 'card__content' });
    const grid = createEl('div', { className: 'admin-detail-grid admin-detail-grid--patients' });
    grid.append(
      detail('MapPin', t('Address'), patient.address, { raw: true }),
      detail('Phone', t('Emergency Contact'), patient.emergencyContact, { raw: true }),
      detail('Calendar', t('Last Visit'), formatListDate(patient.lastVisit))
    );

    const history = createEl('div', { className: 'admin-patient-history' });
    history.append(
      createEl('p', {
        className: 'admin-patient-history__label',
        text: t('Medical History:'),
      })
    );
    const historyList = createEl('div', {
      className: 'admin-patient-history__list',
    });
    (patient.medicalHistory || []).forEach((condition) => {
      historyList.append(
        createEl('span', {
          className: 'badge badge--outline admin-history-chip',
          text: t(condition),
        })
      );
    });
    history.append(historyList);

    content.append(
      grid,
      history,
      createEl('div', {
        className: 'admin-patient-registered',
        text: `${t('Registration Date:')} ${formatListDate(patient.registrationDate)}`,
      })
    );

    card.append(header, content);
    return card;
  }

  function renderList() {
    const term = String(search.value || '').trim().toLowerCase();
    const status = filterSelect.getValue();
    const filtered = patients.filter((patient) => {
      const matchesSearch =
        patient.name.toLowerCase().includes(term) ||
        patient.email.toLowerCase().includes(term) ||
        patient.phone.includes(term);
      const matchesStatus = status === 'all' || patient.status === status;
      return matchesSearch && matchesStatus;
    });

    clear(list);
    filtered.forEach((patient) => list.append(renderCard(patient)));
    setHidden(empty, filtered.length > 0);
  }

  search.addEventListener('input', renderList);

  window.addEventListener('apnadoc:languagechange', () => {
    if (patients.length) renderList();
  });

  apiFetch('/api/admin/patients')
    .then((data) => {
      patients = data?.patients || [];
      renderStats();
      renderList();
    })
    .catch((error) => {
      console.error(error);
      renderStats();
      renderList();
    });
});
