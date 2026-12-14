import { Router } from 'express';
import pool from '../db/pool.js';
import { asyncHandler } from '../middleware/async-handler.js';
import { requireAuthApi } from '../middleware/require-auth.js';
import { appointmentSchema, fieldErrorsFromZod } from '../validation/schemas.js';
import { findDepartment, findDoctor } from '../../public/js/shared/catalog.js';
import { isFutureDateOnly } from '../services/dates.js';
import { formatLongDate } from '../services/format.js';
import { sendAppointmentConfirmation } from '../services/sms.js';
import { serializeAppointment } from '../services/serializers.js';

const router = Router();

router.use(requireAuthApi);

router.get(
  '/',
  asyncHandler(async (request, response) => {
    const [rows] = await pool.query(
      'SELECT * FROM appointments WHERE patient_id = ? ORDER BY id ASC',
      [request.session.user.id]
    );
    return response.json({ appointments: rows.map(serializeAppointment) });
  })
);

router.post(
  '/',
  asyncHandler(async (request, response) => {
    const parsed = appointmentSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      const fieldErrors = fieldErrorsFromZod(parsed.error);
      return response.status(400).json({
        error: Object.values(fieldErrors)[0] || 'Invalid appointment details',
        fieldErrors,
      });
    }

    const values = parsed.data;
    const department = findDepartment(values.department);
    if (!department) {
      return response
        .status(400)
        .json({ error: 'Please select a department', fieldErrors: { department: 'Please select a department' } });
    }

    const doctor = findDoctor(department, values.doctor);
    if (!doctor) {
      return response
        .status(400)
        .json({ error: 'Please select a doctor', fieldErrors: { doctor: 'Please select a doctor' } });
    }

    if (!doctor.availableSlots.includes(values.time)) {
      return response
        .status(400)
        .json({ error: 'Please select a time', fieldErrors: { time: 'Please select a time' } });
    }

    if (!isFutureDateOnly(values.date)) {
      return response
        .status(400)
        .json({ error: 'Please select a date', fieldErrors: { date: 'Please select a date' } });
    }

    const user = request.session.user;
    const [result] = await pool.query(
      `INSERT INTO appointments
         (patient_id, patient_name, patient_email, patient_phone, department, doctor, date, time, reason, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
      [
        user.id,
        user.name,
        user.email,
        user.phone || '',
        department.name,
        doctor.name,
        values.date,
        values.time,
        values.reason,
      ]
    );

    const [rows] = await pool.query('SELECT * FROM appointments WHERE id = ?', [result.insertId]);
    const appointment = serializeAppointment(rows[0]);

    void sendAppointmentConfirmation(user.phone, {
      date: formatLongDate(values.date),
      time: values.time,
      doctor: doctor.name,
      department: department.name,
    }).catch(() => {});

    return response.status(201).json({ appointment });
  })
);

export default router;
