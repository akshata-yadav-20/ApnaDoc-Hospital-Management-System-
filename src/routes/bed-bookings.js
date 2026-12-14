import { Router } from 'express';
import pool from '../db/pool.js';
import { asyncHandler } from '../middleware/async-handler.js';
import { requireAuthApi } from '../middleware/require-auth.js';
import { bedBookingSchema, fieldErrorsFromZod } from '../validation/schemas.js';
import { WARDS, findBedType } from '../../public/js/shared/catalog.js';
import { isDischargeOnOrAfterAdmission, isFutureDateOnly } from '../services/dates.js';
import { formatLongDate } from '../services/format.js';
import { generatePatientBedNumber, serializeBedBooking } from '../services/serializers.js';
import { sendBedBookingConfirmation } from '../services/sms.js';

const router = Router();

router.use(requireAuthApi);

router.post(
  '/',
  asyncHandler(async (request, response) => {
    const parsed = bedBookingSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      const fieldErrors = fieldErrorsFromZod(parsed.error);
      return response.status(400).json({
        error: Object.values(fieldErrors)[0] || 'Invalid bed booking details',
        fieldErrors,
      });
    }

    const values = parsed.data;
    const bedType = findBedType(values.bedType);
    if (!bedType) {
      return response
        .status(400)
        .json({ error: 'Please select a bed type', fieldErrors: { bedType: 'Please select a bed type' } });
    }

    if (!WARDS.includes(values.ward)) {
      return response
        .status(400)
        .json({ error: 'Please select a ward', fieldErrors: { ward: 'Please select a ward' } });
    }

    if (!isFutureDateOnly(values.admissionDate)) {
      return response
        .status(400)
        .json({ error: 'Please select admission date', fieldErrors: { admissionDate: 'Please select admission date' } });
    }

    const dischargeDate = values.dischargeDate || null;
    if (dischargeDate && !isDischargeOnOrAfterAdmission(values.admissionDate, dischargeDate)) {
      return response.status(400).json({
        error: 'Discharge date cannot be before the admission date',
        fieldErrors: {
          dischargeDate: 'Discharge date cannot be before the admission date',
        },
      });
    }

    const user = request.session.user;
    const bedNumber = generatePatientBedNumber();

    const [result] = await pool.query(
      `INSERT INTO bed_bookings
         (patient_id, patient_name, patient_email, patient_phone, bed_type, ward, bed_number,
          admission_date, discharge_date, reason, emergency_contact, medical_history, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        user.id,
        user.name,
        user.email,
        user.phone || '',
        bedType.id,
        values.ward,
        bedNumber,
        values.admissionDate,
        dischargeDate,
        values.reason,
        values.emergencyContact,
        values.medicalHistory,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM bed_bookings WHERE id = ?', [result.insertId]);
    const booking = serializeBedBooking(rows[0]);

    void sendBedBookingConfirmation(user.phone, {
      bedNumber,
      ward: values.ward,
      date: formatLongDate(values.admissionDate),
    }).catch(() => {});

    return response.status(201).json({ booking });
  })
);

export default router;
