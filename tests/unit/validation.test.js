import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APPOINTMENT_TRANSITIONS,
  BED_TRANSITIONS,
  canTransition,
  generateAssignedBedNumber,
  generatePatientBedNumber,
} from '../../src/services/serializers.js';
import {
  isValidDateOnly,
  isDischargeOnOrAfterAdmission,
  isFutureDateOnly,
  todayDateOnly,
} from '../../src/services/dates.js';
import { normalizePhoneNumber } from '../../src/services/sms.js';
import { formatPPP } from '../../public/js/shared/format.js';
import { MESSAGES } from '../../public/js/shared/messages.js';
import { appointmentSchema, bedBookingSchema } from '../../src/validation/schemas.js';

test('appointment schema accepts a valid future booking', () => {
  const result = appointmentSchema.safeParse({
    department: 'cardiology',
    doctor: 'dr-smith',
    date: '2099-01-15',
    time: '09:00',
    reason: 'Follow-up consultation for chest pain',
  });
  assert.equal(result.success, true);
});

test('untouched appointment selects and date use the reference required messages', () => {
  const result = appointmentSchema.safeParse({});
  assert.equal(result.success, false);
  const fieldErrors = result.error.flatten().fieldErrors;
  assert.equal(fieldErrors.department[0], 'Required');
  assert.equal(fieldErrors.doctor[0], 'Required');
  assert.equal(fieldErrors.time[0], 'Required');
  assert.equal(fieldErrors.date[0], 'Please select a date');
});

test('appointment schema uses the exact reason validation message', () => {
  const result = appointmentSchema.safeParse({
    department: 'cardiology',
    doctor: 'dr-smith',
    date: '2099-01-15',
    time: '09:00',
    reason: 'short',
  });
  assert.equal(result.success, false);
  assert.equal(
    result.error.flatten().fieldErrors.reason[0],
    'Please provide a detailed reason (minimum 10 characters)'
  );
});

test('bed schema enforces emergency contact, reason, and medical history', () => {
  const result = bedBookingSchema.safeParse({
    bedType: 'icu',
    ward: 'ICU',
    admissionDate: '2099-01-15',
    emergencyContact: '123',
    reason: 'short',
    medicalHistory: 'no',
  });
  assert.equal(result.success, false);
  const fieldErrors = result.error.flatten().fieldErrors;
  assert.equal(fieldErrors.emergencyContact[0], MESSAGES.emergencyContactRequired);
  assert.equal(fieldErrors.reason[0], MESSAGES.bedReasonMin);
  assert.equal(fieldErrors.medicalHistory[0], MESSAGES.medicalHistoryMin);
});

test('date helpers reject today, invalid dates, and early discharge', () => {
  assert.equal(isValidDateOnly('2026-12-15'), true);
  assert.equal(isValidDateOnly('2026-02-30'), false);
  assert.equal(isFutureDateOnly(todayDateOnly()), false);
  assert.equal(isFutureDateOnly('2099-01-01'), true);
  assert.equal(isDischargeOnOrAfterAdmission('2099-01-01', '2098-12-31'), false);
  assert.equal(isDischargeOnOrAfterAdmission('2099-01-01', '2099-01-01'), true);
  assert.equal(isDischargeOnOrAfterAdmission('2099-01-01', null), true);
});

test('normalizes Indian and international phone numbers for SMS', () => {
  assert.equal(normalizePhoneNumber('9876543210'), '+919876543210');
  assert.equal(normalizePhoneNumber('+91 98765 43210'), '+919876543210');
  assert.equal(normalizePhoneNumber('+1 (555) 123-4567'), '+15551234567');
  assert.equal(normalizePhoneNumber('0091 9876543210'), '+919876543210');
  assert.equal(normalizePhoneNumber(''), null);
  assert.equal(normalizePhoneNumber(null), null);
});

test('formats dates with date-fns PPP-style ordinals', () => {
  assert.equal(formatPPP(new Date(2026, 11, 15)), 'December 15th, 2026');
  assert.equal(formatPPP(new Date(2026, 0, 1)), 'January 1st, 2026');
  assert.equal(formatPPP(new Date(2026, 0, 2)), 'January 2nd, 2026');
  assert.equal(formatPPP(new Date(2026, 0, 3)), 'January 3rd, 2026');
  assert.equal(formatPPP(new Date(2026, 0, 11)), 'January 11th, 2026');
  assert.equal(formatPPP(new Date(2026, 0, 22)), 'January 22nd, 2026');
});

test('status transition maps match the healthcare workflow', () => {
  assert.equal(canTransition(APPOINTMENT_TRANSITIONS, 'pending', 'confirmed'), true);
  assert.equal(canTransition(APPOINTMENT_TRANSITIONS, 'pending', 'cancelled'), true);
  assert.equal(canTransition(APPOINTMENT_TRANSITIONS, 'confirmed', 'completed'), true);
  assert.equal(canTransition(APPOINTMENT_TRANSITIONS, 'pending', 'completed'), false);
  assert.equal(canTransition(BED_TRANSITIONS, 'confirmed', 'occupied'), true);
  assert.equal(canTransition(BED_TRANSITIONS, 'occupied', 'discharged'), true);
  assert.equal(canTransition(BED_TRANSITIONS, 'confirmed', 'discharged'), false);
});

test('patient bed numbers stay in B-1 through B-100', () => {
  for (let index = 0; index < 250; index += 1) {
    const bedNumber = generatePatientBedNumber();
    assert.match(bedNumber, /^B-(?:[1-9]|[1-9][0-9]|100)$/);
  }
});

test('admin assigned bed numbers use the ward prefix', () => {
  assert.match(generateAssignedBedNumber('icu'), /^ICU-\d{2,3}$/);
  assert.match(generateAssignedBedNumber('private'), /^P-\d{2,3}$/);
  assert.match(generateAssignedBedNumber('general'), /^G-\d{2,3}$/);
});
