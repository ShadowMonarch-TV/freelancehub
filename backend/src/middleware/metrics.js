// Lightweight, zero-dependency Prometheus exposition metrics exporter (AI-free).
const requestCounts = new Map();
const durationSums = new Map();
let activeRequests = 0;

const normalizeRoute = (req) => {
  const path = (req.baseUrl || '') + (req.route?.path || req.path || '');
  return path.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, ':id') || '/';
};

const metricsMiddleware = (req, res, next) => {
  if (req.path === '/metrics') {
    return next();
  }
  const start = process.hrtime.bigint();
  activeRequests += 1;

  res.on('finish', () => {
    activeRequests = Math.max(0, activeRequests - 1);
    const durationSec = Number(process.hrtime.bigint() - start) / 1e9;
    const key = `${req.method}|${normalizeRoute(req)}|${res.statusCode}`;
    requestCounts.set(key, (requestCounts.get(key) || 0) + 1);
    durationSums.set(key, (durationSums.get(key) || 0) + durationSec);
  });

  return next();
};

const metricsHandler = (_req, res) => {
  const mem = process.memoryUsage();
  const lines = [
    '# HELP freelancehub_up Service availability gauge (1 = up).',
    '# TYPE freelancehub_up gauge',
    'freelancehub_up 1',
    '# HELP freelancehub_process_uptime_seconds Process uptime in seconds.',
    '# TYPE freelancehub_process_uptime_seconds gauge',
    `freelancehub_process_uptime_seconds ${process.uptime().toFixed(2)}`,
    '# HELP freelancehub_memory_rss_bytes Resident set size memory in bytes.',
    '# TYPE freelancehub_memory_rss_bytes gauge',
    `freelancehub_memory_rss_bytes ${mem.rss}`,
    '# HELP freelancehub_memory_heap_used_bytes V8 heap used in bytes.',
    '# TYPE freelancehub_memory_heap_used_bytes gauge',
    `freelancehub_memory_heap_used_bytes ${mem.heapUsed}`,
    '# HELP freelancehub_active_requests In-flight HTTP requests.',
    '# TYPE freelancehub_active_requests gauge',
    `freelancehub_active_requests ${activeRequests}`,
    '# HELP freelancehub_http_requests_total Total HTTP requests by method, route, and status.',
    '# TYPE freelancehub_http_requests_total counter',
  ];

  for (const [key, count] of requestCounts.entries()) {
    const [method, route, status] = key.split('|');
    lines.push(
      `freelancehub_http_requests_total{method="${method}",route="${route}",status="${status}"} ${count}`
    );
  }

  lines.push('# HELP freelancehub_http_request_duration_seconds_sum Cumulative HTTP request duration in seconds.');
  lines.push('# TYPE freelancehub_http_request_duration_seconds_sum counter');
  for (const [key, sum] of durationSums.entries()) {
    const [method, route, status] = key.split('|');
    lines.push(
      `freelancehub_http_request_duration_seconds_sum{method="${method}",route="${route}",status="${status}"} ${sum.toFixed(6)}`
    );
  }

  res.setHeader('Content-Type', 'text/plain; version=0.0.4; charset=utf-8');
  return res.status(200).send(`${lines.join('\n')}\n`);
};

module.exports = { metricsMiddleware, metricsHandler };
