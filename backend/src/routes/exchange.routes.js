const express = require('express');
const { z } = require('zod');
const prisma = require('../prisma/client');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');

const router = express.Router();

const createExchangeSchema = z.object({
  title: z.string().trim().min(5).max(180),
  offeredSkill: z.string().trim().min(2).max(100),
  wantedSkill: z.string().trim().min(2).max(100),
  description: z.string().trim().min(10).max(2000),
});

const createRequestSchema = z.object({
  message: z.string().trim().min(5).max(1000),
});

const updateRequestStatusSchema = z.object({
  status: z.enum(['ACCEPTED', 'REJECTED', 'COMPLETED']),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const exchanges = await prisma.skillExchange.findMany({
      where: {
        ...(search
          ? {
              OR: [
                { offeredSkill: { contains: search, mode: 'insensitive' } },
                { wantedSkill: { contains: search, mode: 'insensitive' } },
                { title: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        owner: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
        _count: { select: { requests: true } },
      },
    });
    return sendSuccess(res, { message: 'Skill exchanges retrieved', data: exchanges });
  })
);

router.post(
  '/',
  authenticate,
  validate(createExchangeSchema),
  asyncHandler(async (req, res) => {
    const exchange = await prisma.skillExchange.create({
      data: { ownerId: req.user.id, ...req.body },
    });
    return sendSuccess(res, { statusCode: 201, message: 'Skill exchange offer created', data: exchange });
  })
);

router.post(
  '/:id/requests',
  authenticate,
  validate(createRequestSchema),
  asyncHandler(async (req, res) => {
    const exchange = await prisma.skillExchange.findUnique({ where: { id: req.params.id } });
    if (!exchange) throw new ApiError(404, 'Skill exchange not found');
    if (exchange.ownerId === req.user.id) {
      throw new ApiError(400, 'You cannot request your own skill exchange');
    }

    const requestRecord = await prisma.skillExchangeRequest.create({
      data: { exchangeId: exchange.id, requesterId: req.user.id, message: req.body.message },
    });
    return sendSuccess(res, { statusCode: 201, message: 'Exchange request sent', data: requestRecord });
  })
);

router.patch(
  '/requests/:requestId',
  authenticate,
  validate(updateRequestStatusSchema),
  asyncHandler(async (req, res) => {
    const existing = await prisma.skillExchangeRequest.findUnique({
      where: { id: req.params.requestId },
      include: { exchange: true },
    });
    if (!existing) throw new ApiError(404, 'Exchange request not found');
    if (existing.exchange.ownerId !== req.user.id) {
      throw new ApiError(403, 'Only the offer owner can update this request');
    }

    const updated = await prisma.skillExchangeRequest.update({
      where: { id: existing.id },
      data: { status: req.body.status },
    });
    if (req.body.status === 'ACCEPTED') {
      await prisma.skillExchange.update({ where: { id: existing.exchangeId }, data: { status: 'MATCHED' } });
    } else if (req.body.status === 'COMPLETED') {
      await prisma.skillExchange.update({ where: { id: existing.exchangeId }, data: { status: 'COMPLETED' } });
    }

    return sendSuccess(res, { message: 'Exchange request updated', data: updated });
  })
);

module.exports = router;
