import { z } from 'zod';
import { MESSAGES } from '../../public/js/shared/messages.js';

const email = z
  .string({ required_error: MESSAGES.invalidEmail })
  .trim()
  .email(MESSAGES.invalidEmail);

const password = z
  .string({ required_error: MESSAGES.passwordMin })
  .min(6, MESSAGES.passwordMin);

const dateOnly = (message) =>
  z
    .string({ required_error: message })
    .regex(/^\d{4}-\d{2}-\d{2}$/, message);

export const loginSchema = z.object({
  email,
  password,
});

export const registerSchema = z
  .object({
    name: z
      .string({ required_error: MESSAGES.nameMin })
      .trim()
      .min(2, MESSAGES.nameMin),
    email,
    phone: z
      .string({ required_error: MESSAGES.phoneMin })
      .trim()
      .min(10, MESSAGES.phoneMin),
    password,
    confirmPassword: z
      .string({ required_error: MESSAGES.passwordsMismatch })
      .min(1, MESSAGES.passwordsMismatch),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: MESSAGES.passwordsMismatch,
    path: ['confirmPassword'],
  });

export const adminLoginSchema = z.object({
  passcode: z
    .string({ required_error: MESSAGES.passcodeRequired })
    .min(1, MESSAGES.passcodeRequired),
});

export const appointmentSchema = z.object({
  department: z
    .string({ required_error: MESSAGES.departmentRequired })
    .min(1, MESSAGES.departmentRequired),
  doctor: z
    .string({ required_error: MESSAGES.doctorRequired })
    .min(1, MESSAGES.doctorRequired),
  date: dateOnly(MESSAGES.dateRequired),
  time: z
    .string({ required_error: MESSAGES.timeRequired })
    .min(1, MESSAGES.timeRequired),
  reason: z
    .string({ required_error: MESSAGES.appointmentReasonMin })
    .trim()
    .min(10, MESSAGES.appointmentReasonMin),
});

export const bedBookingSchema = z.object({
  bedType: z
    .string({ required_error: MESSAGES.bedTypeRequired })
    .min(1, MESSAGES.bedTypeRequired),
  ward: z
    .string({ required_error: MESSAGES.wardRequired })
    .min(1, MESSAGES.wardRequired),
  admissionDate: dateOnly(MESSAGES.admissionDateRequired),
  dischargeDate: dateOnly(MESSAGES.dischargeBeforeAdmission).nullable().optional(),
  emergencyContact: z
    .string({ required_error: MESSAGES.emergencyContactRequired })
    .trim()
    .min(10, MESSAGES.emergencyContactRequired),
  reason: z
    .string({ required_error: MESSAGES.bedReasonMin })
    .trim()
    .min(10, MESSAGES.bedReasonMin),
  medicalHistory: z
    .string({ required_error: MESSAGES.medicalHistoryMin })
    .trim()
    .min(5, MESSAGES.medicalHistoryMin),
});

export const appointmentStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'cancelled', 'completed'], {
    errorMap: () => ({ message: 'Invalid status' }),
  }),
});

export const bedStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'occupied', 'discharged', 'cancelled'], {
    errorMap: () => ({ message: 'Invalid status' }),
  }),
});

export const chatSchema = z.object({
  message: z
    .string({ required_error: 'Message is required' })
    .trim()
    .min(1, 'Message is required'),
});

export function fieldErrorsFromZod(error) {
  const flattened = error.flatten();
  const fieldErrors = {};
  for (const [field, messages] of Object.entries(flattened.fieldErrors)) {
    if (Array.isArray(messages) && messages.length) {
      fieldErrors[field] = messages[0];
    }
  }
  return fieldErrors;
}
