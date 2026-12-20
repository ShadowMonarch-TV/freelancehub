const express = require('express');
const { z } = require('zod');
const prisma = require('../prisma/client');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');

const router = express.Router();

const createBountySchema = z.object({
  title: z.string().trim().min(5).max(200),
  description: z.string().trim().min(20),
  rewardAmount: z.coerce.number().positive(),
  currency: z.string().default('INR'),
  deadline: z.string().datetime(),
});

const applyBountySchema = z.object({
  pitch: z.string().trim().min(10).max(2000),
});

const submitBountySchema = z.object({
  submissionUrl: z.string().trim().url(),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const bounties = await prisma.bountyTask.findMany({
      where: status ? { status } : {},
      orderBy: { createdAt: 'desc' },
      include: {
        client: { select: { companyName: true, user: { select: { firstName: true, lastName: true } } } },
        _count: { select: { applications: true } },
      },
    });
    return sendSuccess(res, { message: 'Bounties retrieved', data: bounties });
  })
);

router.get(
  '/leaderboard',
  asyncHandler(async (_req, res) => {
    const grouped = await prisma.bountyTask.groupBy({
      by: ['assignedFreelancerId'],
      where: { status: 'COMPLETED', assignedFreelancerId: { not: null } },
      _count: { id: true },
      _sum: { rewardAmount: true },
      orderBy: { _count: { id: 'desc' } },
      take: 20,
    });
    return sendSuccess(res, { message: 'Bounty leaderboard retrieved', data: grouped });
  })
);

router.post(
  '/',
  authenticate,
  authorize('CLIENT'),
  validate(createBountySchema),
  asyncHandler(async (req, res) => {
    const client = await prisma.clientProfile.findUnique({ where: { userId: req.user.id } });
    if (!client) throw new ApiError(404, 'Client profile not found');

    const bounty = await prisma.bountyTask.create({
      data: {
        clientId: client.id,
        title: req.body.title,
        description: req.body.description,
        rewardAmount: req.body.rewardAmount,
        currency: req.body.currency,
        deadline: new Date(req.body.deadline),
      },
    });
    return sendSuccess(res, { statusCode: 201, message: 'Bounty published', data: bounty });
  })
);

router.post(
  '/:id/apply',
  authenticate,
  authorize('FREELANCER'),
  validate(applyBountySchema),
  asyncHandler(async (req, res) => {
    const freelancer = await prisma.freelancerProfile.findUnique({ where: { userId: req.user.id } });
    if (!freelancer) throw new ApiError(404, 'Freelancer profile not found');

    const bounty = await prisma.bountyTask.findUnique({ where: { id: req.params.id } });
    if (!bounty || bounty.status !== 'OPEN') throw new ApiError(400, 'Bounty is not open');

    const application = await prisma.bountyApplication.create({
      data: { bountyId: bounty.id, freelancerId: freelancer.id, pitch: req.body.pitch },
    });
    return sendSuccess(res, { statusCode: 201, message: 'Applied to bounty', data: application });
  })
);

router.post(
  '/:id/assign/:freelancerId',
  authenticate,
  authorize('CLIENT'),
  asyncHandler(async (req, res) => {
    const bounty = await prisma.bountyTask.findUnique({ where: { id: req.params.id }, include: { client: true } });
    if (!bounty) throw new ApiError(404, 'Bounty not found');
    if (bounty.client.userId !== req.user.id) throw new ApiError(403, 'Not authorized');

    const updated = await prisma.bountyTask.update({
      where: { id: bounty.id },
      data: { assignedFreelancerId: req.params.freelancerId, status: 'ASSIGNED' },
    });
    return sendSuccess(res, { message: 'Bounty assigned', data: updated });
  })
);

router.post(
  '/:id/submit',
  authenticate,
  authorize('FREELANCER'),
  validate(submitBountySchema),
  asyncHandler(async (req, res) => {
    const freelancer = await prisma.freelancerProfile.findUnique({ where: { userId: req.user.id } });
    const updated = await prisma.$transaction(async (tx) => {
      const app = await tx.bountyApplication.update({
        where: { bountyId_freelancerId: { bountyId: req.params.id, freelancerId: freelancer.id } },
        data: { submissionUrl: req.body.submissionUrl, status: 'SUBMITTED' },
      });
      await tx.bountyTask.update({ where: { id: req.params.id }, data: { status: 'SUBMITTED' } });
      return app;
    });
    return sendSuccess(res, { message: 'Bounty work submitted', data: updated });
  })
);

router.post(
  '/:id/approve',
  authenticate,
  authorize('CLIENT'),
  asyncHandler(async (req, res) => {
    const bounty = await prisma.bountyTask.findUnique({ where: { id: req.params.id }, include: { client: true } });
    if (!bounty) throw new ApiError(404, 'Bounty not found');
    if (bounty.client.userId !== req.user.id) throw new ApiError(403, 'Not authorized');

    const updated = await prisma.bountyTask.update({
      where: { id: bounty.id },
      data: { status: 'COMPLETED' },
    });
    return sendSuccess(res, { message: 'Bounty approved and completed', data: updated });
  })
);

module.exports = router;
