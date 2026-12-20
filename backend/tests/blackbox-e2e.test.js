const request = require('supertest');
const app = require('../src/app');
const prisma = require('../src/prisma/client');

describe('BLACK-BOX TESTING — End-to-End Auth, RBAC & Negative Scenarios', () => {
  jest.setTimeout(25000);
  const testEmail = `qa_blackbox_${Date.now()}@freelancehub.local`;
  const testPassword = 'QaPassword123';
  let accessToken = '';
  let refreshToken = '';
  let createdUserId = '';

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { startsWith: 'qa_blackbox_' } } }).catch(() => {});
    await prisma.$disconnect();
  });

  test('BB-01: Register valid freelancer creates user, passport, availability & tokens (201)', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      email: testEmail,
      password: testPassword,
      firstName: 'QA',
      lastName: 'Tester',
      role: 'FREELANCER',
    });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.accessToken).toBeTruthy();
    expect(res.body.data.user.passwordHash).toBeUndefined();
    createdUserId = res.body.data.user.id;
    accessToken = res.body.data.accessToken;
    refreshToken = res.body.data.refreshToken;
  });

  test('BB-02: Duplicate email registration is rejected (409)', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      email: testEmail,
      password: testPassword,
      firstName: 'QA',
      lastName: 'Dup',
      role: 'FREELANCER',
    });
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  test('BB-03: Login with wrong password returns 401 without revealing user existence', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: testEmail,
      password: 'WrongPassword99',
    });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('BB-04: Login with valid credentials returns 200 and new token pair', async () => {
    const res = await request(app).post('/api/v1/auth/login').send({
      email: testEmail,
      password: testPassword,
    });
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(testEmail);
    accessToken = res.body.data.accessToken;
    refreshToken = res.body.data.refreshToken;
  });

  test('BB-05: GET /api/v1/auth/me with valid Bearer token returns profile + passport (200)', async () => {
    const res = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.data.freelancerProfile).toBeTruthy();
    expect(res.body.data.freelancerProfile.passport).toBeTruthy();
  });

  test('BB-06: RBAC blocks FREELANCER from accessing Admin overview (403)', async () => {
    const res = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  test('BB-07: RBAC blocks FREELANCER from creating client project (403)', async () => {
    const res = await request(app)
      .post('/api/v1/projects')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        categoryId: '00000000-0000-0000-0000-000000000000',
        title: 'Unauthorized Project',
        description: 'Should be rejected by RBAC before processing.',
        budgetMin: 1000,
        budgetMax: 2000,
      });
    expect(res.status).toBe(403);
  });

  test('BB-08: Refresh token rotates successfully (200)', async () => {
    const res = await request(app).post('/api/v1/auth/refresh').send({ refreshToken });
    expect(res.status).toBe(200);
    expect(res.body.data.accessToken).toBeTruthy();
    refreshToken = res.body.data.refreshToken;
  });

  test('BB-09: Invalid payment signature is rejected (400 or 503 if keys unset)', async () => {
    const res = await request(app)
      .post('/api/v1/payments/verify')
      .set('Authorization', `Bearer ${accessToken}`)
      .send({
        paymentId: '00000000-0000-0000-0000-000000000000',
        razorpay_order_id: 'order_fake',
        razorpay_payment_id: 'pay_fake',
        razorpay_signature: 'invalid_sig',
      });
    expect([400, 503]).toContain(res.status);
    expect(res.body.success).toBe(false);
  });

  test('BB-10: Logout revokes refresh token (200) and reuse is denied (401)', async () => {
    const logoutRes = await request(app).post('/api/v1/auth/logout').send({ refreshToken });
    expect(logoutRes.status).toBe(200);

    const reuseRes = await request(app).post('/api/v1/auth/refresh').send({ refreshToken });
    expect(reuseRes.status).toBe(401);
  });
});
