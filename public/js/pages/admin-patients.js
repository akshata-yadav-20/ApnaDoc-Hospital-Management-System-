import { initI18n } from '../shared/i18n.js';
import { hydrateIcons, icon } from '../shared/icons.js';
import { $, createEl, clear, onReady, setHidden } from '../shared/dom.js';
import { apiFetch } from '../shared/api.js';
import { createSelect } from '../shared/select.js';
import { formatListDateHi } from '../shared/format.js';

function genderIcon(gender) {
  if (gender === 'female') return '👩';
  if (gender === 'male') return '👨';
  return '👤';
}

function detail(iconName, label, value) {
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
    createEl('div', { className: 'admin-detail__meta', text: value })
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
    placeholder: 'सभी स्थिति',
    value: 'all',
    ariaLabel: 'रोगी स्थिति फ़िल्टर',
    options: [
      { value: 'all', label: 'सभी स्थिति' },
      { value: 'active', label: 'सक्रिय' },
      { value: 'inactive', label: 'निष्क्रिय' },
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
      createEl('div', { className: 'admin-patient-name', text: patient.name }),
      createEl('div', {
        className: 'admin-patient-sub',
        text: `${patient.age} वर्ष • ${patient.bloodGroup} रक्त समूह`,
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
        createEl('span', { text: patient.email }),
      ]),
      createEl('span', { className: 'admin-patient-contact__item' }, [
        createEl('span', { html: icon('Phone', { size: 4 }) }),
        createEl('span', { text: patient.phone }),
      ])
    );

    patientInfo.append(title, contact);

    const active = patient.status === 'active';
    const badge = createEl('span', {
      className: `badge admin-badge ${
        active ? 'admin-badge--active' : 'admin-badge--inactive'
      }`,
      text: active ? 'सक्रिय' : 'निष्क्रिय',
    });

    top.append(patientInfo, badge);
    header.append(top);

    const content = createEl('div', { className: 'card__content' });
    const grid = createEl('div', { className: 'admin-detail-grid admin-detail-grid--patients' });
    grid.append(
      detail('MapPin', 'पता', patient.address),
      detail('Phone', 'आपातकालीन संपर्क', patient.emergencyContact),
      detail('Calendar', 'अंतिम यात्रा', formatListDateHi(patient.lastVisit))
    );

    const history = createEl('div', { className: 'admin-patient-history' });
    history.append(
      createEl('p', {
        className: 'admin-patient-history__label',
        text: 'चिकित्सा इतिहास:',
      })
    );
    const historyList = createEl('div', {
      className: 'admin-patient-history__list',
    });
    (patient.medicalHistory || []).forEach((condition) => {
      historyList.append(
        createEl('span', {
          className: 'badge badge--outline admin-history-chip',
          text: condition,
        })
      );
    });
    history.append(historyList);

    content.append(
      grid,
      history,
      createEl('div', {
        className: 'admin-patient-registered',
        text: `पंजीकरण तिथि: ${formatListDateHi(patient.registrationDate)}`,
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
