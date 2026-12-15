import { MESSAGES } from './messages.js';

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
  if (!isEmail(values.email)) errors.email = MESSAGES.invalidEmail;
  if (!minChars(values.password, 6)) errors.password = MESSAGES.passwordMin;
  return errors;
}

export function validateRegister(values) {
  const errors = {};
  if (!minChars(values.name, 2)) errors.name = MESSAGES.nameMin;
  if (!isEmail(values.email)) errors.email = MESSAGES.invalidEmail;
  if (!minChars(values.phone, 10)) errors.phone = MESSAGES.phoneMin;
  if (!minChars(values.password, 6)) errors.password = MESSAGES.passwordMin;
  if (String(values.password) !== String(values.confirmPassword)) {
    errors.confirmPassword = MESSAGES.passwordsMismatch;
  }
  return errors;
}

export function validateAdminLogin(values) {
  const errors = {};
  if (!isFilled(values.passcode)) errors.passcode = MESSAGES.passcodeRequired;
  return errors;
}

export function validateAppointment(values) {
  const errors = {};
  if (values.department === undefined) errors.department = MESSAGES.required;
  else if (!isFilled(values.department)) errors.department = MESSAGES.departmentRequired;
  if (values.doctor === undefined) errors.doctor = MESSAGES.required;
  else if (!isFilled(values.doctor)) errors.doctor = MESSAGES.doctorRequired;
  if (!values.date) errors.date = MESSAGES.dateRequired;
  if (values.time === undefined) errors.time = MESSAGES.required;
  else if (!isFilled(values.time)) errors.time = MESSAGES.timeRequired;
  if (!minChars(values.reason, 10)) errors.reason = MESSAGES.appointmentReasonMin;
  return errors;
}

export function validateBedBooking(values) {
  const errors = {};
  if (values.bedType === undefined) errors.bedType = MESSAGES.required;
  else if (!isFilled(values.bedType)) errors.bedType = MESSAGES.bedTypeRequired;
  if (values.ward === undefined) errors.ward = MESSAGES.required;
  else if (!isFilled(values.ward)) errors.ward = MESSAGES.wardRequired;
  if (!values.admissionDate) errors.admissionDate = MESSAGES.admissionDateRequired;
  if (!minChars(values.reason, 10)) errors.reason = MESSAGES.bedReasonMin;
  if (!minChars(values.emergencyContact, 10)) {
    errors.emergencyContact = MESSAGES.emergencyContactRequired;
  }
  if (!minChars(values.medicalHistory, 5)) {
    errors.medicalHistory = MESSAGES.medicalHistoryMin;
  }
  return errors;
}

export function validateContact(values) {
  const errors = {};
  if (!minChars(values.name, 2)) errors.name = MESSAGES.nameMin;
  if (!isEmail(values.email)) errors.email = MESSAGES.invalidEmail;
  if (!minChars(values.phone, 10)) errors.phone = MESSAGES.phoneMin;
  if (!isFilled(values.subject)) errors.subject = MESSAGES.subjectRequired;
  if (!minChars(values.message, 10)) errors.message = MESSAGES.messageMin;
  return errors;
}

export function firstError(errors) {
  return Object.values(errors)[0] || '';
}
