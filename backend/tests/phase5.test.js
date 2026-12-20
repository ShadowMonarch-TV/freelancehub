const request = require('supertest');
const app = require('../src/app');

describe('FreelanceHub API — Phase 5 Differentiating Modules', () => {
  test('GET /api/v1/challenges returns list', async () => {
    const res = await request(app).get('/api/v1/challenges');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  test('GET /api/v1/bounties returns list', async () => {
    const res = await request(app).get('/api/v1/bounties');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('GET /api/v1/bounties/leaderboard returns list', async () => {
    const res = await request(app).get('/api/v1/bounties/leaderboard');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('GET /api/v1/skill-exchanges returns list', async () => {
    const res = await request(app).get('/api/v1/skill-exchanges');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('GET /api/v1/showcase returns list', async () => {
    const res = await request(app).get('/api/v1/showcase');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  test('GET /api/v1/passports/non-existent-slug returns 404', async () => {
    const res = await request(app).get('/api/v1/passports/non-existent-slug');
    expect(res.status).toBe(404);
  });

  test('Protected endpoints reject unauthenticated access with 401', async () => {
    const trialRes = await request(app).get('/api/v1/trial-tasks');
    const rescueRes = await request(app).get('/api/v1/rescue-requests');
    expect(trialRes.status).toBe(401);
    expect(rescueRes.status).toBe(401);
  });
});
