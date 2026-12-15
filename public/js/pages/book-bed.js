import { BED_TYPES, WARDS } from '../shared/catalog.js';
import { getLanguage, initI18n, t } from '../shared/i18n.js';
import { hydrateIcons } from '../shared/icons.js';
import { $, onReady, setHidden } from '../shared/dom.js';
import { apiFetch } from '../shared/api.js';
import { validateBedBooking, minChars } from '../shared/validation.js';
import { getMessages } from '../shared/messages.js';
import { createSelect } from '../shared/select.js';
import { createDatePicker } from '../shared/datepicker.js';
import {
  dateKey,
  isBeforeDay,
  isTodayOrBefore,
  startOfDay,
} from '../shared/format.js';

function markInvalid(input, invalid) {
  if (!input) return;
  input.setAttribute('aria-invalid', String(invalid));
}

function setFieldError(form, field, message) {
  const error = form.querySelector(`[data-error-for="${field}"]`);
  if (!error) return;
  error.textContent = message || '';
  error.hidden = !message;
  const control = form.querySelector(
    `[data-select="${field}"] [data-select-trigger], [name="${field}"]`
  );
  markInvalid(control, Boolean(message));
}

function showErrors(form, errors) {
  for (const [field, message] of Object.entries(errors)) {
    const error = form.querySelector(`[data-error-for="${field}"]`);
    if (error && message) {
      error.textContent = message;
      error.hidden = false;
    }
    const control = form.querySelector(
      `[data-select="${field}"] [data-select-trigger], [name="${field}"], [data-datepicker="${field}"] [data-datepicker-trigger]`
    );
    markInvalid(control, Boolean(message));
  }
}

function showFormError(form, message) {
  const error = form.querySelector('[data-form-error]');
  if (!error) return;
  error.textContent = message;
  error.hidden = !message;
}

function focusFirstInvalid(form, errors) {
  for (const control of form.querySelectorAll('input[name], textarea[name]')) {
    if (errors[control.name] && !control.closest('[hidden]')) {
      control.focus();
      return;
    }
  }
}

function clearAllErrors(form) {
  form.querySelectorAll('[data-error-for]').forEach((error) => {
    error.hidden = true;
    error.textContent = '';
  });
  showFormError(form, '');
  form.querySelectorAll('[aria-invalid="true"]').forEach((control) => {
    markInvalid(control, false);
  });
}

function setSubmitting(button, busy) {
  const label = button.querySelector('[data-submit-label]');
  if (label) label.textContent = busy ? t('Booking Bed...') : t('Book Bed');
  button.disabled = busy;
}

onReady(() => {
  hydrateIcons();
  initI18n();

  const page = $('[data-bed-panel]');
  const success = $('[data-bed-success]');
  const form = $('[data-bed-form]');
  if (!form) return;

  const submitButton = form.querySelector('[data-submit]');
  const costHint = form.querySelector('[data-bed-cost]');

  const bedTypeSelect = createSelect(form.querySelector('[data-select="bedType"]'), {
    placeholder: 'Select bed type',
    options: BED_TYPES.map((type) => ({
      value: type.id,
      label: type.name,
      price: `$${type.price} per day`,
      icon: 'Bed',
    })),
    onChange() {
      updateCostHint();
    },
  });

  const updateCostHint = () => {
    const type = BED_TYPES.find((item) => item.id === bedTypeSelect.getValue());
    if (type && costHint) {
      costHint.textContent = `${t('Cost:')} $${type.price} ${t('per day')}`;
      costHint.hidden = false;
    } else if (costHint) {
      costHint.textContent = '';
      costHint.hidden = true;
    }
  };

  const wardSelect = createSelect(form.querySelector('[data-select="ward"]'), {
    placeholder: 'Select ward',
    options: WARDS.map((ward) => ({
      value: ward,
      label: ward,
      icon: 'MapPin',
    })),
  });

  const admissionPicker = createDatePicker(form.querySelector('[data-datepicker="admission"]'), {
    placeholder: 'Pick admission date',
    disabledDate: (date) => isTodayOrBefore(date),
    onChange(value) {
      dischargePicker.setDisabledDate((date) =>
        value ? isBeforeDay(date, startOfDay(value)) : isTodayOrBefore(date)
      );
      const current = dischargePicker.getValue();
      if (value && current && isBeforeDay(current, value)) {
        dischargePicker.clear({ silent: true });
      }
    },
  });

  const dischargePicker = createDatePicker(
    form.querySelector('[data-datepicker="discharge"]'),
    {
      placeholder: 'Pick discharge date (optional)',
      disabledDate: (date) => isTodayOrBefore(date),
    }
  );

  let hasSubmitted = false;

  const textValidators = {
    reason: (value) =>
      minChars(value, 10) ? '' : getMessages(getLanguage()).bedReasonMin,
    emergencyContact: (value) =>
      minChars(value, 10)
        ? ''
        : getMessages(getLanguage()).emergencyContactRequired,
    medicalHistory: (value) =>
      minChars(value, 5) ? '' : getMessages(getLanguage()).medicalHistoryMin,
  };

  window.addEventListener('apnadoc:languagechange', () => {
    updateCostHint();
    if (!hasSubmitted) return;
    clearAllErrors(form);
    const errors = validateBedBooking({
      bedType: bedTypeSelect.getValue() || undefined,
      ward: wardSelect.getValue() || undefined,
      admissionDate: admissionPicker.getValue() || undefined,
      dischargeDate: dischargePicker.getValue() || undefined,
      reason: form.querySelector('[name="reason"]').value,
      emergencyContact: form.querySelector('[name="emergencyContact"]').value,
      medicalHistory: form.querySelector('[name="medicalHistory"]').value,
    });
    if (Object.keys(errors).length) {
      showErrors(form, errors);
    }
  });

  form.querySelectorAll('input, textarea').forEach((input) => {
    input.addEventListener('input', () => {
      if (!hasSubmitted) return;
      const validate = textValidators[input.name];
      if (validate) setFieldError(form, input.name, validate(input.value));
    });
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    hasSubmitted = true;
    clearAllErrors(form);

    const values = {
      bedType: bedTypeSelect.getValue() || undefined,
      ward: wardSelect.getValue() || undefined,
      admissionDate: admissionPicker.getValue() || undefined,
      dischargeDate: dischargePicker.getValue() || undefined,
      reason: form.querySelector('[name="reason"]').value,
      emergencyContact: form.querySelector('[name="emergencyContact"]').value,
      medicalHistory: form.querySelector('[name="medicalHistory"]').value,
    };

    const errors = validateBedBooking(values);
    if (values.dischargeDate && values.admissionDate) {
      if (isBeforeDay(values.dischargeDate, values.admissionDate)) {
        errors.dischargeDate = getMessages(getLanguage()).dischargeBeforeAdmission;
      }
    }

    if (Object.keys(errors).length) {
      showErrors(form, errors);
      focusFirstInvalid(form, errors);
      return;
    }

    setSubmitting(submitButton, true);

    try {
      await apiFetch('/api/bed-bookings', {
        method: 'POST',
        body: {
          bedType: values.bedType,
          ward: values.ward,
          admissionDate: dateKey(values.admissionDate),
          dischargeDate: values.dischargeDate ? dateKey(values.dischargeDate) : null,
          reason: values.reason.trim(),
          emergencyContact: values.emergencyContact.trim(),
          medicalHistory: values.medicalHistory.trim(),
        },
      });

      setHidden(page, true);
      setHidden(success, false);
    } catch (error) {
      setSubmitting(submitButton, false);
      if (error.fieldErrors) {
        showErrors(form, error.fieldErrors);
        focusFirstInvalid(form, error.fieldErrors);
      }
      showFormError(form, error.message || t('Something went wrong. Please try again.'));
    }
  });
});
