const request = require('supertest');
const app = require('../src/app');

describe('FreelanceHub API — Phases 6–8 (Collaboration, Community, Learning, Referrals, Admin)', () => {
  test('GET /api/v1/community/posts returns list', async () => {
    const res = await request(app).get('/api/v1/community/posts');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  test('GET /api/v1/learning/courses returns list', async () => {
    const res = await request(app).get('/api/v1/learning/courses');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('Protected collaboration, referral, and admin routes return 401 without token', async () => {
    const [convRes, notifRes, refRes, adminRes] = await Promise.all([
      request(app).get('/api/v1/collaboration/conversations'),
      request(app).get('/api/v1/collaboration/notifications'),
      request(app).get('/api/v1/referrals/me'),
      request(app).get('/api/v1/admin/overview'),
    ]);
    expect(convRes.status).toBe(401);
    expect(notifRes.status).toBe(401);
    expect(refRes.status).toBe(401);
    expect(adminRes.status).toBe(401);
  });
});
