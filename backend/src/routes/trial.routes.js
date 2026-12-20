const express = require('express');
const { z } = require('zod');
const prisma = require('../prisma/client');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');

const router = express.Router();

const createTrialSchema = z.object({
  title: z.string().trim().min(5).max(200),
  requirements: z.string().trim().min(15),
  paymentAmount: z.coerce.number().positive(),
  currency: z.string().default('INR'),
  deadline: z.string().datetime(),
});

const submitTrialSchema = z.object({
  submissionNote: z.string().trim().min(10),
  submissionUrl: z.string().trim().url().optional().or(z.literal('')),
});

const reviewTrialSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED', 'REVISION_REQUESTED']),
  reviewFeedback: z.string().trim().max(2000).optional(),
});

router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const where = req.user.role === 'CLIENT' ? { client: { userId: req.user.id } } : {};
    const tasks = await prisma.trialTask.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        client: { select: { companyName: true, user: { select: { firstName: true, lastName: true } } } },
        _count: { select: { submissions: true } },
      },
    });
    return sendSuccess(res, { message: 'Trial tasks retrieved', data: tasks });
  })
);

router.post(
  '/',
  authenticate,
  authorize('CLIENT'),
  validate(createTrialSchema),
  asyncHandler(async (req, res) => {
    const client = await prisma.clientProfile.findUnique({ where: { userId: req.user.id } });
    if (!client) throw new ApiError(404, 'Client profile not found');

    const task = await prisma.trialTask.create({
      data: {
        clientId: client.id,
        title: req.body.title,
        requirements: req.body.requirements,
        paymentAmount: req.body.paymentAmount,
        currency: req.body.currency,
        deadline: new Date(req.body.deadline),
      },
    });
    return sendSuccess(res, { statusCode: 201, message: 'Paid trial task created', data: task });
  })
);

router.post(
  '/:id/submissions',
  authenticate,
  authorize('FREELANCER'),
  validate(submitTrialSchema),
  asyncHandler(async (req, res) => {
    const freelancer = await prisma.freelancerProfile.findUnique({ where: { userId: req.user.id } });
    if (!freelancer) throw new ApiError(404, 'Freelancer profile not found');

    const submission = await prisma.trialSubmission.create({
      data: {
        trialTaskId: req.params.id,
        freelancerId: freelancer.id,
        submissionNote: req.body.submissionNote,
        submissionUrl: req.body.submissionUrl || null,
      },
    });
    return sendSuccess(res, { statusCode: 201, message: 'Trial submission sent', data: submission });
  })
);

router.patch(
  '/submissions/:submissionId/review',
  authenticate,
  authorize('CLIENT'),
  validate(reviewTrialSchema),
  asyncHandler(async (req, res) => {
    const existing = await prisma.trialSubmission.findUnique({
      where: { id: req.params.submissionId },
      include: { trialTask: { include: { client: true } } },
    });
    if (!existing) throw new ApiError(404, 'Submission not found');
    if (existing.trialTask.client.userId !== req.user.id) {
      throw new ApiError(403, 'Not authorized to review this submission');
    }

    const updated = await prisma.trialSubmission.update({
      where: { id: existing.id },
      data: {
        status: req.body.status,
        reviewFeedback: req.body.reviewFeedback || null,
        reviewedAt: new Date(),
      },
    });
    return sendSuccess(res, { message: 'Trial submission reviewed', data: updated });
  })
);

module.exports = router;
