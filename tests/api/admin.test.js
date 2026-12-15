import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import {
  appointmentPayload,
  app,
  bedPayload,
  cleanupTestData,
  futureDate,
  loginAdmin,
  pool,
  registerTestUser,
  request,
} from './helpers.js';

after(async () => {
  await cleanupTestData();
  await pool.end();
  setTimeout(() => process.exit(0), 50).unref();
});

async function setup() {
  const patient = request.agent(app);
  const registration = await registerTestUser(patient, { label: 'admin-flow' });
  assert.equal(registration.response.status, 201);

  const appointment = await patient.post('/api/appointments').send(
    appointmentPayload({
      reason: '<img src=x onerror=alert(1)> Follow-up visit',
      department: 'cardiology',
      doctor: 'dr-smith',
    })
  );
  assert.equal(appointment.status, 201);

  const bed = await patient.post('/api/bed-bookings').send(
    bedPayload({ bedType: 'icu', ward: 'ICU' })
  );
  assert.equal(bed.status, 201);

  const admin = request.agent(app);
  const login = await loginAdmin(admin);
  assert.equal(login.status, 200);

  return {
    admin,
    appointmentId: appointment.body.appointment.id,
    bedId: bed.body.booking.id,
  };
}

test('admin lists are ordered by id and preserve literal text', async () => {
  const { admin, appointmentId } = await setup();

  const appointments = await admin.get('/api/admin/appointments');
  assert.equal(appointments.status, 200);
  const ids = appointments.body.appointments.map((appointment) => Number(appointment.id));
  assert.deepEqual(ids, [...ids].sort((left, right) => left - right));

  const created = appointments.body.appointments.find(
    (appointment) => appointment.id === appointmentId
  );
  assert.equal(created.reason, '<img src=x onerror=alert(1)> Follow-up visit');
  assert.equal(created.status, 'pending');

  const patients = await admin.get('/api/admin/patients');
  assert.equal(patients.status, 200);
  assert.ok(patients.body.patients.length >= 4);
});

test('appointment statuses follow pending to confirmed to completed', async () => {
  const { admin, appointmentId } = await setup();

  const invalid = await admin
    .patch(`/api/admin/appointments/${appointmentId}/status`)
    .send({ status: 'completed' });
  assert.equal(invalid.status, 400);
  assert.match(invalid.body.error, /Cannot change status from pending to completed/);

  const confirmed = await admin
    .patch(`/api/admin/appointments/${appointmentId}/status`)
    .send({ status: 'confirmed' });
  assert.equal(confirmed.status, 200);
  assert.equal(confirmed.body.appointment.status, 'confirmed');

  const completed = await admin
    .patch(`/api/admin/appointments/${appointmentId}/status`)
    .send({ status: 'completed' });
  assert.equal(completed.status, 200);
  assert.equal(completed.body.appointment.status, 'completed');

  const reopen = await admin
    .patch(`/api/admin/appointments/${appointmentId}/status`)
    .send({ status: 'pending' });
  assert.equal(reopen.status, 400);
});

test('bed statuses follow the bed lifecycle and assign a ward bed number', async () => {
  const { admin, bedId } = await setup();

  const pending = await admin.get('/api/admin/bed-bookings');
  const booking = pending.body.bookings.find((item) => item.id === bedId);
  assert.match(booking.bedNumber, /^B-(?:[1-9]|[1-9][0-9]|100)$/);

  const invalid = await admin
    .patch(`/api/admin/bed-bookings/${bedId}/status`)
    .send({ status: 'occupied' });
  assert.equal(invalid.status, 400);

  const confirmed = await admin
    .patch(`/api/admin/bed-bookings/${bedId}/status`)
    .send({ status: 'confirmed' });
  assert.equal(confirmed.status, 200);
  assert.equal(confirmed.body.booking.status, 'confirmed');
  assert.equal(confirmed.body.booking.bedNumber, booking.bedNumber);

  const occupied = await admin
    .patch(`/api/admin/bed-bookings/${bedId}/status`)
    .send({ status: 'occupied' });
  assert.equal(occupied.status, 200);
  assert.equal(occupied.body.booking.status, 'occupied');

  const discharged = await admin
    .patch(`/api/admin/bed-bookings/${bedId}/status`)
    .send({ status: 'discharged' });
  assert.equal(discharged.status, 200);
  assert.equal(discharged.body.booking.status, 'discharged');
});

test('confirming a booking without a bed number assigns a ward number', async () => {
  const { admin } = await setup();

  const [inserted] = await pool.query(
    `INSERT INTO bed_bookings (
       patient_id, patient_name, patient_email, patient_phone, bed_type, ward,
       bed_number, admission_date, discharge_date, reason, emergency_contact,
       medical_history, status
     ) VALUES (NULL, ?, ?, ?, 'icu', 'ICU', NULL, ?, NULL, ?, ?, ?, 'pending')`,
    [
      'Unassigned Bed Patient',
      'test-bed-null@example.com',
      '9876543210',
      futureDate(12),
      'Needs observation after a procedure',
      '9876543211',
      'No known allergies',
    ]
  );

  try {
    const response = await admin
      .patch(`/api/admin/bed-bookings/${inserted.insertId}/status`)
      .send({ status: 'confirmed' });
    assert.equal(response.status, 200);
    assert.equal(response.body.booking.status, 'confirmed');
    assert.match(response.body.booking.bedNumber, /^ICU-\d{2,3}$/);
  } finally {
    await pool.query('DELETE FROM bed_bookings WHERE id = ?', [inserted.insertId]);
  }
});

test('admin endpoints reject invalid ids and invalid status payloads', async () => {
  const { admin } = await setup();

  const missing = await admin
    .patch('/api/admin/appointments/999999999/status')
    .send({ status: 'confirmed' });
  assert.equal(missing.status, 404);

  const badStatus = await admin
    .patch('/api/admin/appointments/1/status')
    .send({ status: 'teleported' });
  assert.equal(badStatus.status, 400);
});
