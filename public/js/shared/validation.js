import { getLanguage } from './i18n.js';
import { getMessages } from './messages.js';

function message(key) {
  return getMessages(getLanguage())[key];
}

export function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value).trim());
}

export function isFilled(value) {
  return String(value ?? '').trim().length > 0;
}

export function minChars(value, length) {
  return String(value ?? '').trim().length >= length;
}

export function validateLogin(values) {
  const errors = {};
  if (!isEmail(values.email)) errors.email = message('invalidEmail');
  if (!minChars(values.password, 6)) errors.password = message('passwordMin');
  return errors;
}

export function validateRegister(values) {
  const errors = {};
  if (!minChars(values.name, 2)) errors.name = message('nameMin');
  if (!isEmail(values.email)) errors.email = message('invalidEmail');
  if (!minChars(values.phone, 10)) errors.phone = message('phoneMin');
  if (!minChars(values.password, 6)) errors.password = message('passwordMin');
  if (String(values.password) !== String(values.confirmPassword)) {
    errors.confirmPassword = message('passwordsMismatch');
  }
  return errors;
}

export function validateAdminLogin(values) {
  const errors = {};
  if (!isFilled(values.passcode)) errors.passcode = message('passcodeRequired');
  return errors;
}

export function validateAppointment(values) {
  const errors = {};
  if (values.department === undefined) errors.department = message('required');
  else if (!isFilled(values.department)) errors.department = message('departmentRequired');
  if (values.doctor === undefined) errors.doctor = message('required');
  else if (!isFilled(values.doctor)) errors.doctor = message('doctorRequired');
  if (!values.date) errors.date = message('dateRequired');
  if (values.time === undefined) errors.time = message('required');
  else if (!isFilled(values.time)) errors.time = message('timeRequired');
  if (!minChars(values.reason, 10)) errors.reason = message('appointmentReasonMin');
  return errors;
}

export function validateBedBooking(values) {
  const errors = {};
  if (values.bedType === undefined) errors.bedType = message('required');
  else if (!isFilled(values.bedType)) errors.bedType = message('bedTypeRequired');
  if (values.ward === undefined) errors.ward = message('required');
  else if (!isFilled(values.ward)) errors.ward = message('wardRequired');
  if (!values.admissionDate) errors.admissionDate = message('admissionDateRequired');
  if (!minChars(values.reason, 10)) errors.reason = message('bedReasonMin');
  if (!minChars(values.emergencyContact, 10)) {
    errors.emergencyContact = message('emergencyContactRequired');
  }
  if (!minChars(values.medicalHistory, 5)) {
    errors.medicalHistory = message('medicalHistoryMin');
  }
  return errors;
}

export function validateContact(values) {
  const errors = {};
  if (!minChars(values.name, 2)) errors.name = message('nameMin');
  if (!isEmail(values.email)) errors.email = message('invalidEmail');
  if (!minChars(values.phone, 10)) errors.phone = message('phoneMin');
  if (!isFilled(values.subject)) errors.subject = message('subjectRequired');
  if (!minChars(values.message, 10)) errors.message = message('messageMin');
  return errors;
}

export function firstError(errors) {
  return Object.values(errors)[0] || '';
}
