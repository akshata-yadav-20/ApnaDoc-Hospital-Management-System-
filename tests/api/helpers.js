import 'dotenv/config';
import request from 'supertest';
import app from '../../src/app.js';
import pool from '../../src/db/pool.js';

export { app, request, pool };

export const ADMIN_PASSCODE = process.env.ADMIN_PASSCODE || '123456';
export const DEMO_EMAIL = 'demo@apnadoc.com';
export const DEMO_PASSWORD = '123456';

let counter = 0;

export function uniqueTestEmail(label = 'user') {
  counter += 1;
  return `test-${label}-${Date.now()}-${counter}-${Math.random()
    .toString(36)
    .slice(2, 7)}@example.com`;
}

export function futureDate(days = 7) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export async function registerTestUser(agent, { label = 'user', name, phone } = {}) {
  const email = uniqueTestEmail(label);
  const password = 'secret123';
  const response = await agent.post('/api/auth/register').send({
    name: name || 'Test Patient',
    email,
    phone: phone || '9876543210',
    password,
    confirmPassword: password,
  });
  return { response, email, password };
}

export async function loginDemoPatient(agent) {
  return agent.post('/api/auth/login').send({
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
  });
}

export async function loginAdmin(agent) {
  return agent.post('/api/auth/admin-login').send({
    passcode: ADMIN_PASSCODE,
  });
}

export const appointmentPayload = (overrides = {}) => ({
  department: 'cardiology',
  doctor: 'dr-smith',
  date: futureDate(7),
  time: '09:00',
  reason: 'Regular checkup for chest discomfort',
  ...overrides,
});

export const bedPayload = (overrides = {}) => ({
  bedType: 'general',
  ward: 'General Ward A',
  admissionDate: futureDate(5),
  emergencyContact: '+1-555-999-0000',
  reason: 'Observation after minor surgery',
  medicalHistory: 'No prior medical conditions',
  ...overrides,
});

export async function cleanupTestData() {
  await pool.query("DELETE FROM appointments WHERE patient_email LIKE 'test-%@example.com'");
  await pool.query("DELETE FROM bed_bookings WHERE patient_email LIKE 'test-%@example.com'");
  await pool.query("DELETE FROM users WHERE email LIKE 'test-%@example.com'");
}
