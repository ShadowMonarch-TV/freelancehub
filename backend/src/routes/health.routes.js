const express = require('express');
const prisma = require('../prisma/client');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/ApiResponse');

const router = express.Router();

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    let dbStatus = 'disconnected';
    try {
      await prisma.$queryRaw`SELECT 1`;
      dbStatus = 'connected';
    } catch {
      dbStatus = 'error';
    }

    return sendSuccess(res, {
      statusCode: dbStatus === 'connected' ? 200 : 503,
      message: dbStatus === 'connected' ? 'FreelanceHub API is healthy' : 'Database connectivity issue',
      data: {
        service: 'freelancehub-backend',
        aiFree: true,
        status: dbStatus === 'connected' ? 'ok' : 'degraded',
        database: dbStatus,
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
      },
    });
  })
);

module.exports = router;
