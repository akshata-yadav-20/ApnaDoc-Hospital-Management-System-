import { DEPARTMENTS } from '../shared/catalog.js';
import { getLanguage, initI18n, t } from '../shared/i18n.js';
import { hydrateIcons } from '../shared/icons.js';
import { $, onReady, setHidden } from '../shared/dom.js';
import { apiFetch } from '../shared/api.js';
import { validateAppointment, minChars } from '../shared/validation.js';
import { getMessages } from '../shared/messages.js';
import { createSelect } from '../shared/select.js';
import { createDatePicker } from '../shared/datepicker.js';
import { dateKey, isTodayOrBefore } from '../shared/format.js';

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
      `[data-select="${field}"] [data-select-trigger], [name="${field}"]`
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
  if (label) label.textContent = busy ? t('Booking Appointment...') : t('Book Appointment');
  button.disabled = busy;
}

onReady(() => {
  hydrateIcons();
  initI18n();

  const page = $('[data-book-panel]');
  const success = $('[data-book-success]');
  const form = $('[data-appointment-form]');
  if (!form) return;

  const submitButton = form.querySelector('[data-submit]');
  const doctorField = form.querySelector('[data-doctor-field]');
  const timeField = form.querySelector('[data-time-field]');
  const reasonInput = form.querySelector('#reason');

  const departmentSelect = createSelect(form.querySelector('[data-select="department"]'), {
    placeholder: 'Select a department',
    options: DEPARTMENTS.map((department) => ({
      value: department.id,
      label: department.name,
      icon: 'Stethoscope',
    })),
    onChange(value) {
      const department = DEPARTMENTS.find((item) => item.id === value);
      if (!department) {
        setHidden(doctorField, true);
        setHidden(timeField, true);
        doctorSelect.setOptions([]);
        timeSelect.setOptions([]);
        timeSelect.clear({ silent: true });
        return;
      }

      setHidden(doctorField, false);
      setHidden(timeField, true);
      doctorSelect.setOptions(
        department.doctors.map((doctor) => ({
          value: doctor.id,
          label: doctor.name,
          description: doctor.specialization,
          icon: 'User',
        })),
        { keepValue: false }
      );
      doctorSelect.clear({ silent: true });
      timeSelect.setOptions([], { keepValue: false });
      timeSelect.clear({ silent: true });
    },
  });

  const doctorSelect = createSelect(form.querySelector('[data-select="doctor"]'), {
    placeholder: 'Select a doctor',
    options: [],
    onChange(value) {
      const department = DEPARTMENTS.find(
        (item) => item.id === departmentSelect.getValue()
      );
      const doctor = department?.doctors.find((item) => item.id === value);
      if (!doctor) {
        setHidden(timeField, true);
        timeSelect.setOptions([], { keepValue: false });
        timeSelect.clear({ silent: true });
        return;
      }

      setHidden(timeField, false);
      timeSelect.setOptions(
        doctor.availableSlots.map((slot) => ({
          value: slot,
          label: slot,
          icon: 'Clock',
        })),
        { keepValue: false }
      );
      timeSelect.clear({ silent: true });
    },
  });

  const timeSelect = createSelect(form.querySelector('[data-select="time"]'), {
    placeholder: 'Select a time slot',
    options: [],
  });

  const datePicker = createDatePicker(form.querySelector('[data-datepicker]'), {
    placeholder: 'Pick a date',
    disabledDate: (date) => isTodayOrBefore(date),
  });

  setHidden(doctorField, true);
  setHidden(timeField, true);

  let hasSubmitted = false;

  const collectValues = () => {
    const department = departmentSelect.getValue();
    return {
      department: department || undefined,
      doctor: department ? doctorSelect.getValue() : undefined,
      date: datePicker.getValue() || undefined,
      time: timeSelect.getValue() || undefined,
      reason: reasonInput.value,
    };
  };

  reasonInput.addEventListener('input', () => {
    if (!hasSubmitted) return;
    setFieldError(
      form,
      'reason',
      minChars(reasonInput.value, 10)
        ? ''
        : getMessages(getLanguage()).appointmentReasonMin
    );
  });

  window.addEventListener('apnadoc:languagechange', () => {
    if (!hasSubmitted) return;
    clearAllErrors(form);
    const errors = validateAppointment(collectValues());
    if (Object.keys(errors).length) {
      showErrors(form, errors);
    }
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    hasSubmitted = true;
    clearAllErrors(form);

    const values = collectValues();

    const errors = validateAppointment(values);
    if (Object.keys(errors).length) {
      showErrors(form, errors);
      focusFirstInvalid(form, errors);
      return;
    }

    setSubmitting(submitButton, true);

    try {
      await apiFetch('/api/appointments', {
        method: 'POST',
        body: {
          department: values.department,
          doctor: values.doctor,
          date: dateKey(values.date),
          time: values.time,
          reason: values.reason.trim(),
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
