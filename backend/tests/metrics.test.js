const request = require('supertest');
const app = require('../src/app');

describe('Prometheus Monitoring — /metrics', () => {
  test('GET /metrics returns Prometheus exposition format with core gauges and counters', async () => {
    await request(app).get('/api/v1/does-not-exist-metrics-check');
    const res = await request(app).get('/metrics');
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/plain');
    expect(res.text).toContain('freelancehub_up 1');
    expect(res.text).toContain('freelancehub_process_uptime_seconds');
    expect(res.text).toContain('freelancehub_http_requests_total');
  });
});
