const request = require('supertest');
const app = require('../src/app');
const { computeReputationScore } = require('../src/utils/scoring');

describe('FreelanceHub API — Phase 4 Marketplace & Scoring', () => {
  test('GET /api/v1/categories returns seeded categories', async () => {
    const res = await request(app).get('/api/v1/categories');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(5);
  });

  test('GET /api/v1/skills returns seeded skills', async () => {
    const res = await request(app).get('/api/v1/skills?search=Angular');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.some((s) => s.name === 'Angular')).toBe(true);
  });

  test('GET /api/v1/projects supports pagination and returns standard meta', async () => {
    const res = await request(app).get('/api/v1/projects?page=1&limit=10');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.meta).toMatchObject({ page: 1, limit: 10 });
  });

  test('GET /api/v1/freelancers returns paginated list', async () => {
    const res = await request(app).get('/api/v1/freelancers?page=1&limit=10');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.meta).toMatchObject({ page: 1, limit: 10 });
  });

  test('POST /api/v1/projects without auth returns 401', async () => {
    const res = await request(app).post('/api/v1/projects').send({});
    expect(res.status).toBe(401);
  });

  test('Rule-based reputation scoring is deterministic and transparent', () => {
    const result = computeReputationScore({
      avgRating: 4.5,
      completedContracts: 4,
      onTimeMilestoneRate: 0.8,
      verifiedChallengesWon: 1,
      completedBounties: 2,
      completedCourses: 1,
      resolvedDisputesAgainst: 0,
    });
    expect(result.total).toBe(186);
    expect(result.breakdown.ratingComponent).toBe(90);
    expect(result.breakdown.contractComponent).toBe(20);
  });
});
