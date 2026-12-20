const request = require('supertest');
const app = require('../src/app');

describe('FreelanceHub API — Health & Auth Guard', () => {
  test('GET /api/v1/health returns healthy response with aiFree: true', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.aiFree).toBe(true);
    expect(res.body.data.database).toBe('connected');
  });

  test('GET /api/v1/auth/me without token returns 401', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  test('POST /api/v1/auth/register rejects weak password with 400', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      email: 'weak@example.com',
      password: 'weak',
      firstName: 'Test',
      lastName: 'User',
      role: 'FREELANCER',
    });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  test('Unknown route returns 404 JSON envelope', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
