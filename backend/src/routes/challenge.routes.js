const express = require('express');
const { z } = require('zod');
const prisma = require('../prisma/client');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');
const { toSlug, generateRandomToken } = require('../utils/crypto');

const router = express.Router();

const createChallengeSchema = z.object({
  categoryId: z.string().uuid(),
  title: z.string().trim().min(5).max(200),
  description: z.string().trim().min(20),
  rules: z.string().trim().min(10),
  prizePool: z.coerce.number().min(0).default(0),
  registrationDeadline: z.string().datetime(),
  submissionDeadline: z.string().datetime(),
});

const submitChallengeSchema = z.object({
  title: z.string().trim().min(3).max(200),
  summary: z.string().trim().min(10),
  fileUrl: z.string().trim().url().optional().or(z.literal('')),
  repoUrl: z.string().trim().url().optional().or(z.literal('')),
  demoUrl: z.string().trim().url().optional().or(z.literal('')),
});

const evaluateSchema = z.object({
  score: z.coerce.number().min(0).max(100),
  rank: z.coerce.number().int().min(1),
  judgeNotes: z.string().trim().max(2000).optional(),
  badgeAwarded: z.string().trim().max(120).optional(),
});

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId : undefined;
    const challenges = await prisma.challenge.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(categoryId ? { categoryId } : {}),
      },
      orderBy: { submissionDeadline: 'asc' },
      include: {
        category: { select: { id: true, name: true, slug: true } },
        _count: { select: { submissions: true } },
      },
    });
    return sendSuccess(res, { message: 'Challenges retrieved', data: challenges });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const challenge = await prisma.challenge.findUnique({
      where: { id: req.params.id },
      include: {
        category: true,
        submissions: {
          include: {
            freelancer: {
              select: {
                id: true,
                headline: true,
                user: { select: { firstName: true, lastName: true, avatarUrl: true } },
              },
            },
            result: true,
          },
          orderBy: { submittedAt: 'desc' },
        },
      },
    });
    if (!challenge) throw new ApiError(404, 'Challenge not found');
    return sendSuccess(res, { message: 'Challenge retrieved', data: challenge });
  })
);

router.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  validate(createChallengeSchema),
  asyncHandler(async (req, res) => {
    const challenge = await prisma.challenge.create({
      data: {
        categoryId: req.body.categoryId,
        title: req.body.title,
        slug: `${toSlug(req.body.title).slice(0, 160)}-${generateRandomToken(3)}`,
        description: req.body.description,
        rules: req.body.rules,
        prizePool: req.body.prizePool,
        registrationDeadline: new Date(req.body.registrationDeadline),
        submissionDeadline: new Date(req.body.submissionDeadline),
      },
    });
    return sendSuccess(res, { statusCode: 201, message: 'Challenge created', data: challenge });
  })
);

router.post(
  '/:id/submissions',
  authenticate,
  authorize('FREELANCER'),
  validate(submitChallengeSchema),
  asyncHandler(async (req, res) => {
    const freelancer = await prisma.freelancerProfile.findUnique({ where: { userId: req.user.id } });
    if (!freelancer) throw new ApiError(404, 'Freelancer profile not found');

    const challenge = await prisma.challenge.findUnique({ where: { id: req.params.id } });
    if (!challenge || challenge.status !== 'OPEN') {
      throw new ApiError(400, 'Challenge is not open for submissions');
    }

    const submission = await prisma.challengeSubmission.create({
      data: {
        challengeId: challenge.id,
        freelancerId: freelancer.id,
        title: req.body.title,
        summary: req.body.summary,
        fileUrl: req.body.fileUrl || null,
        repoUrl: req.body.repoUrl || null,
        demoUrl: req.body.demoUrl || null,
      },
    });
    return sendSuccess(res, { statusCode: 201, message: 'Submission created', data: submission });
  })
);

router.post(
  '/submissions/:submissionId/evaluate',
  authenticate,
  authorize('ADMIN'),
  validate(evaluateSchema),
  asyncHandler(async (req, res) => {
    const result = await prisma.challengeResult.upsert({
      where: { submissionId: req.params.submissionId },
      update: {
        score: req.body.score,
        rank: req.body.rank,
        judgeNotes: req.body.judgeNotes || null,
        badgeAwarded: req.body.badgeAwarded || null,
      },
      create: {
        submissionId: req.params.submissionId,
        score: req.body.score,
        rank: req.body.rank,
        judgeNotes: req.body.judgeNotes || null,
        badgeAwarded: req.body.badgeAwarded || null,
      },
    });
    return sendSuccess(res, { message: 'Submission evaluated', data: result });
  })
);

router.get(
  '/:id/leaderboard',
  asyncHandler(async (req, res) => {
    const results = await prisma.challengeResult.findMany({
      where: { submission: { challengeId: req.params.id } },
      orderBy: [{ rank: 'asc' }, { score: 'desc' }],
      include: {
        submission: {
          include: {
            freelancer: {
              select: {
                id: true,
                user: { select: { firstName: true, lastName: true, avatarUrl: true } },
              },
            },
          },
        },
      },
    });
    return sendSuccess(res, { message: 'Challenge leaderboard retrieved', data: results });
  })
);

module.exports = router;
