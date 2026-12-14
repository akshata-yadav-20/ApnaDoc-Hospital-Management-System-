import { Router } from 'express';
import pool from '../db/pool.js';
import { asyncHandler } from '../middleware/async-handler.js';
import { requireAdminApi } from '../middleware/require-admin.js';
import { appointmentStatusSchema, bedStatusSchema, fieldErrorsFromZod } from '../validation/schemas.js';
import {
  APPOINTMENT_TRANSITIONS,
  BED_TRANSITIONS,
  canTransition,
  generateAssignedBedNumber,
  serializeAppointment,
  serializeBedBooking,
  serializePatient,
} from '../services/serializers.js';

const router = Router();

router.use(requireAdminApi);

router.get(
  '/appointments',
  asyncHandler(async (request, response) => {
    const [rows] = await pool.query(
      'SELECT * FROM appointments ORDER BY created_at DESC, id DESC'
    );
    return response.json({ appointments: rows.map(serializeAppointment) });
  })
);

router.get(
  '/bed-bookings',
  asyncHandler(async (request, response) => {
    const [rows] = await pool.query(
      'SELECT * FROM bed_bookings ORDER BY created_at DESC, id DESC'
    );
    return response.json({ bookings: rows.map(serializeBedBooking) });
  })
);

router.get(
  '/patients',
  asyncHandler(async (request, response) => {
    const [rows] = await pool.query('SELECT * FROM patients ORDER BY id ASC');
    return response.json({ patients: rows.map(serializePatient) });
  })
);

router.patch(
  '/appointments/:id/status',
  asyncHandler(async (request, response) => {
    const parsed = appointmentStatusSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      const fieldErrors = fieldErrorsFromZod(parsed.error);
      return response.status(400).json({
        error: Object.values(fieldErrors)[0] || 'Invalid status',
        fieldErrors,
      });
    }

    const [rows] = await pool.query('SELECT * FROM appointments WHERE id = ?', [
      request.params.id,
    ]);
    const appointment = rows[0];
    if (!appointment) {
      return response.status(404).json({ error: 'Appointment not found' });
    }

    const nextStatus = parsed.data.status;
    if (!canTransition(APPOINTMENT_TRANSITIONS, appointment.status, nextStatus)) {
      return response.status(400).json({
        error: `Cannot change status from ${appointment.status} to ${nextStatus}`,
      });
    }

    await pool.query('UPDATE appointments SET status = ? WHERE id = ?', [
      nextStatus,
      appointment.id,
    ]);
    const [updatedRows] = await pool.query('SELECT * FROM appointments WHERE id = ?', [
      appointment.id,
    ]);
    return response.json({ appointment: serializeAppointment(updatedRows[0]) });
  })
);

router.patch(
  '/bed-bookings/:id/status',
  asyncHandler(async (request, response) => {
    const parsed = bedStatusSchema.safeParse(request.body ?? {});
    if (!parsed.success) {
      const fieldErrors = fieldErrorsFromZod(parsed.error);
      return response.status(400).json({
        error: Object.values(fieldErrors)[0] || 'Invalid status',
        fieldErrors,
      });
    }

    const [rows] = await pool.query('SELECT * FROM bed_bookings WHERE id = ?', [
      request.params.id,
    ]);
    const booking = rows[0];
    if (!booking) {
      return response.status(404).json({ error: 'Bed booking not found' });
    }

    const nextStatus = parsed.data.status;
    if (!canTransition(BED_TRANSITIONS, booking.status, nextStatus)) {
      return response.status(400).json({
        error: `Cannot change status from ${booking.status} to ${nextStatus}`,
      });
    }

    const bedNumber =
      nextStatus === 'confirmed' && !booking.bed_number
        ? generateAssignedBedNumber(booking.bed_type)
        : booking.bed_number;

    await pool.query('UPDATE bed_bookings SET status = ?, bed_number = ? WHERE id = ?', [
      nextStatus,
      bedNumber,
      booking.id,
    ]);
    const [updatedRows] = await pool.query('SELECT * FROM bed_bookings WHERE id = ?', [
      booking.id,
    ]);
    return response.json({ booking: serializeBedBooking(updatedRows[0]) });
  })
);

export default router;
