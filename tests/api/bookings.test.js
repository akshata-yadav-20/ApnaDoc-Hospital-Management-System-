import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import {
  appointmentPayload,
  app,
  bedPayload,
  cleanupTestData,
  futureDate,
  pool,
  registerTestUser,
  request,
} from './helpers.js';

after(async () => {
  await cleanupTestData();
  await pool.end();
  setTimeout(() => process.exit(0), 50).unref();
});

test('appointment booking persists and appears in the patient list', async () => {
  const agent = request.agent(app);
  const { response } = await registerTestUser(agent, { label: 'booking' });
  assert.equal(response.status, 201);

  const payload = appointmentPayload();
  const created = await agent.post('/api/appointments').send(payload);
  assert.equal(created.status, 201);
  assert.equal(created.body.appointment.status, 'pending');
  assert.equal(created.body.appointment.department, 'Cardiology');
  assert.equal(created.body.appointment.doctor, 'Dr. Sarah Smith');
  assert.equal(created.body.appointment.time, '09:00');
  assert.equal(created.body.appointment.date, payload.date);

  const list = await agent.get('/api/appointments');
  assert.equal(list.status, 200);
  assert.equal(list.body.appointments.length, 1);
  assert.equal(list.body.appointments[0].id, created.body.appointment.id);
});

test('patients cannot see another patient appointments', async () => {
  const first = request.agent(app);
  const firstRegistration = await registerTestUser(first, { label: 'isolation-a' });
  assert.equal(firstRegistration.response.status, 201);
  const created = await first.post('/api/appointments').send(appointmentPayload());
  assert.equal(created.status, 201);

  const second = request.agent(app);
  const secondRegistration = await registerTestUser(second, { label: 'isolation-b' });
  assert.equal(secondRegistration.response.status, 201);

  const list = await second.get('/api/appointments');
  assert.equal(list.status, 200);
  assert.deepEqual(list.body.appointments, []);
});

test('booking rejects a doctor that does not belong to the department', async () => {
  const agent = request.agent(app);
  await registerTestUser(agent, { label: 'bad-doctor' });

  const response = await agent.post('/api/appointments').send(
    appointmentPayload({
      department: 'cardiology',
      doctor: 'dr-neuro',
    })
  );
  assert.equal(response.status, 400);
  assert.equal(response.body.fieldErrors.doctor, 'Please select a doctor');
});

test('booking rejects a time slot that the doctor does not offer', async () => {
  const agent = request.agent(app);
  await registerTestUser(agent, { label: 'bad-time' });

  const response = await agent.post('/api/appointments').send(
    appointmentPayload({ time: '03:17' })
  );
  assert.equal(response.status, 400);
  assert.equal(response.body.fieldErrors.time, 'Please select a time');
});

test('booking rejects today and past dates', async () => {
  const agent = request.agent(app);
  await registerTestUser(agent, { label: 'bad-date' });

  const today = await agent.post('/api/appointments').send(
    appointmentPayload({ date: futureDate(0) })
  );
  assert.equal(today.status, 400);
  assert.equal(today.body.fieldErrors.date, 'Please select a date');

  const past = await agent.post('/api/appointments').send(
    appointmentPayload({ date: '2000-01-01' })
  );
  assert.equal(past.status, 400);
});

test('Hindi text and literal HTML survive a MySQL round trip', async () => {
  const agent = request.agent(app);
  const { response } = await registerTestUser(agent, {
    label: 'hindi',
    name: 'अपनाडॉक मरीज़',
  });
  assert.equal(response.body.user.name, 'अपनाडॉक मरीज़');

  const reason = '<script>window.__xss = true</script> सीने में दर्द और बुखार';
  const created = await agent.post('/api/appointments').send(
    appointmentPayload({
      reason,
      department: 'general',
      doctor: 'dr-garcia',
    })
  );
  assert.equal(created.status, 201);
  assert.equal(created.body.appointment.reason, reason);

  const list = await agent.get('/api/appointments');
  const stored = list.body.appointments.find(
    (appointment) => appointment.id === created.body.appointment.id
  );
  assert.equal(stored.reason, reason);
  assert.equal(stored.department, 'General Medicine');

  const [rows] = await pool.query('SELECT reason FROM appointments WHERE id = ?', [
    created.body.appointment.id,
  ]);
  assert.equal(rows[0].reason, reason);
});

test('bed booking generates a patient bed number and starts pending', async () => {
  const agent = request.agent(app);
  await registerTestUser(agent, { label: 'bed' });

  const payload = bedPayload();
  const created = await agent.post('/api/bed-bookings').send(payload);
  assert.equal(created.status, 201);
  assert.equal(created.body.booking.status, 'pending');
  assert.match(created.body.booking.bedNumber, /^B-(?:[1-9]|[1-9][0-9]|100)$/);
  assert.equal(created.body.booking.ward, 'General Ward A');
  assert.equal(created.body.booking.admissionDate, payload.admissionDate);
  assert.equal(created.body.booking.dischargeDate, undefined);
});

test('bed booking supports optional discharge on or after admission', async () => {
  const agent = request.agent(app);
  await registerTestUser(agent, { label: 'bed-discharge' });

  const admissionDate = futureDate(10);
  const dischargeDate = futureDate(10);
  const sameDay = await agent.post('/api/bed-bookings').send(
    bedPayload({ admissionDate, dischargeDate })
  );
  assert.equal(sameDay.status, 201);
  assert.equal(sameDay.body.booking.dischargeDate, dischargeDate);

  const before = await agent.post('/api/bed-bookings').send(
    bedPayload({ admissionDate: futureDate(10), dischargeDate: futureDate(9) })
  );
  assert.equal(before.status, 400);
  assert.equal(
    before.body.fieldErrors.dischargeDate,
    'Discharge date cannot be before the admission date'
  );
});

test('bed booking validates the required field messages', async () => {
  const agent = request.agent(app);
  await registerTestUser(agent, { label: 'bed-validation' });

  const response = await agent.post('/api/bed-bookings').send(
    bedPayload({ medicalHistory: 'no', emergencyContact: '12' })
  );
  assert.equal(response.status, 400);
  assert.equal(response.body.fieldErrors.emergencyContact, 'Please provide emergency contact number');
  assert.equal(response.body.fieldErrors.medicalHistory, 'Please provide brief medical history');
});
