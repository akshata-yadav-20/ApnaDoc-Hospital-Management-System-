import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import {
  ADMIN_PASSCODE,
  DEMO_EMAIL,
  DEMO_PASSWORD,
  app,
  cleanupTestData,
  loginAdmin,
  loginDemoPatient,
  pool,
  registerTestUser,
  request,
} from './helpers.js';

after(async () => {
  await cleanupTestData();
  await pool.end();
  setTimeout(() => process.exit(0), 50).unref();
});

test('public pages are served without authentication', async () => {
  for (const path of ['/', '/auth', '/emergency', '/contact']) {
    const response = await request(app).get(path);
    assert.equal(response.status, 200, path);
    assert.match(response.headers['content-type'], /text\/html/);
  }
});

test('demo patient can log in, read the session, and log out', async () => {
  const agent = request.agent(app);
  const login = await loginDemoPatient(agent);
  assert.equal(login.status, 200);
  assert.equal(login.body.user.email, DEMO_EMAIL);
  assert.equal(login.body.user.role, 'patient');
  assert.ok(login.headers['set-cookie']?.some((cookie) => cookie.includes('HttpOnly')));

  const me = await agent.get('/api/auth/me');
  assert.equal(me.status, 200);
  assert.equal(me.body.user.email, DEMO_EMAIL);

  const logout = await agent.post('/api/auth/logout');
  assert.equal(logout.status, 200);

  const anonymous = await agent.get('/api/appointments');
  assert.equal(anonymous.status, 401);
});

test('wrong password is rejected without leaking account details', async () => {
  const response = await request(app).post('/api/auth/login').send({
    email: DEMO_EMAIL,
    password: 'wrong-password',
  });
  assert.equal(response.status, 401);
  assert.equal(response.body.error, 'Invalid credentials. Please check the email and password.');
});

test('admin login requires the configured passcode', async () => {
  const wrong = await request(app).post('/api/auth/admin-login').send({ passcode: 'nope' });
  assert.equal(wrong.status, 401);
  assert.equal(wrong.body.error, 'Invalid admin passcode');

  const agent = request.agent(app);
  const success = await loginAdmin(agent);
  assert.equal(success.status, 200);
  assert.equal(success.body.user.role, 'admin');

  const adminPage = await agent.get('/admin/appointments');
  assert.equal(adminPage.status, 200);
  assert.match(adminPage.text, /Manage Appointments/);
});

test('role checks block patients from admin pages and APIs', async () => {
  const agent = request.agent(app);
  const login = await loginDemoPatient(agent);
  assert.equal(login.status, 200);

  for (const path of ['/admin/appointments', '/admin/beds', '/admin/patients']) {
    const page = await agent.get(path);
    assert.equal(page.status, 302, path);
    assert.equal(page.headers.location, '/auth');
  }

  for (const path of ['/api/admin/appointments', '/api/admin/bed-bookings', '/api/admin/patients']) {
    const api = await agent.get(path);
    assert.equal(api.status, 403, path);
    assert.equal(api.body.error, 'Forbidden');
  }

  const patch = await agent
    .patch('/api/admin/appointments/1/status')
    .send({ status: 'confirmed' });
  assert.equal(patch.status, 403);
});

test('protected pages redirect anonymous visitors to auth', async () => {
  for (const path of ['/dashboard', '/appointments', '/admin/appointments']) {
    const response = await request(app).get(path);
    assert.equal(response.status, 302, path);
    assert.equal(response.headers.location, '/auth');
  }
});

test('registration logs the new patient in and redirects to the dashboard', async () => {
  const agent = request.agent(app);
  const { response, email, password } = await registerTestUser(agent, {
    label: 'register',
    name: 'नया मरीज़',
  });
  assert.equal(response.status, 201);
  assert.equal(response.body.user.email, email);
  assert.equal(response.body.user.role, 'patient');

  const dashboard = await agent.get('/dashboard');
  assert.equal(dashboard.status, 200);

  const me = await agent.get('/api/auth/me');
  assert.equal(me.body.user.email, email);

  const [rows] = await pool.query('SELECT name FROM users WHERE email = ?', [email]);
  assert.equal(rows[0].name, 'नया मरीज़');

  const logout = await agent.post('/api/auth/logout');
  assert.equal(logout.status, 200);

  const login = await agent.post('/api/auth/login').send({ email, password });
  assert.equal(login.status, 200);
  assert.equal(login.body.user.email, email);
});
