const express = require('express');
const { z } = require('zod');
const prisma = require('../prisma/client');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');

const router = express.Router();

const createShowcaseSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(10).max(4000),
  screenshots: z.array(z.string().url()).max(10).default([]),
  techStack: z.array(z.string().trim().max(50)).max(20).default([]),
  githubUrl: z.string().trim().url().optional().or(z.literal('')),
  liveDemoUrl: z.string().trim().url().optional().or(z.literal('')),
});

const commentSchema = z.object({
  body: z.string().trim().min(1).max(2000),
});

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const items = await prisma.showcaseProject.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        freelancer: {
          select: {
            id: true,
            headline: true,
            user: { select: { firstName: true, lastName: true, avatarUrl: true } },
            passport: { select: { slug: true } },
          },
        },
        _count: { select: { comments: true, likes: true } },
      },
    });
    return sendSuccess(res, { message: 'Showcase projects retrieved', data: items });
  })
);

router.post(
  '/',
  authenticate,
  authorize('FREELANCER'),
  validate(createShowcaseSchema),
  asyncHandler(async (req, res) => {
    const freelancer = await prisma.freelancerProfile.findUnique({ where: { userId: req.user.id } });
    if (!freelancer) throw new ApiError(404, 'Freelancer profile not found');

    const item = await prisma.showcaseProject.create({
      data: {
        freelancerId: freelancer.id,
        title: req.body.title,
        description: req.body.description,
        screenshots: req.body.screenshots,
        techStack: req.body.techStack,
        githubUrl: req.body.githubUrl || null,
        liveDemoUrl: req.body.liveDemoUrl || null,
      },
    });
    return sendSuccess(res, { statusCode: 201, message: 'Showcase project published', data: item });
  })
);

router.post(
  '/:id/like',
  authenticate,
  asyncHandler(async (req, res) => {
    const existing = await prisma.like.findUnique({
      where: { userId_showcaseProjectId: { userId: req.user.id, showcaseProjectId: req.params.id } },
    });
    if (existing) {
      await prisma.$transaction([
        prisma.like.delete({ where: { id: existing.id } }),
        prisma.showcaseProject.update({ where: { id: req.params.id }, data: { likeCount: { decrement: 1 } } }),
      ]);
      return sendSuccess(res, { message: 'Like removed', data: { liked: false } });
    }
    await prisma.$transaction([
      prisma.like.create({ data: { userId: req.user.id, showcaseProjectId: req.params.id } }),
      prisma.showcaseProject.update({ where: { id: req.params.id }, data: { likeCount: { increment: 1 } } }),
    ]);
    return sendSuccess(res, { message: 'Project liked', data: { liked: true } });
  })
);

router.post(
  '/:id/comments',
  authenticate,
  validate(commentSchema),
  asyncHandler(async (req, res) => {
    const comment = await prisma.comment.create({
      data: {
        authorId: req.user.id,
        showcaseProjectId: req.params.id,
        body: req.body.body,
      },
      include: { author: { select: { firstName: true, lastName: true, avatarUrl: true } } },
    });
    return sendSuccess(res, { statusCode: 201, message: 'Comment posted', data: comment });
  })
);

module.exports = router;
