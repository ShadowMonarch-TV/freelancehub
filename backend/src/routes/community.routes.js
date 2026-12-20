const express = require('express');
const { z } = require('zod');
const prisma = require('../prisma/client');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');

const router = express.Router();

const createPostSchema = z.object({
  categoryId: z.string().uuid(),
  title: z.string().trim().min(5).max(220),
  content: z.string().trim().min(10).max(10000),
});

const commentSchema = z.object({
  body: z.string().trim().min(1).max(2000),
});

const reportSchema = z.object({
  targetType: z.enum(['USER', 'PROJECT', 'COMMUNITY_POST', 'SHOWCASE_PROJECT', 'COMMENT']),
  targetId: z.string().uuid(),
  reason: z.string().trim().min(5).max(200),
  details: z.string().trim().max(2000).optional(),
});

router.get(
  '/posts',
  asyncHandler(async (req, res) => {
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId : undefined;
    const posts = await prisma.communityPost.findMany({
      where: categoryId ? { categoryId } : {},
      orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
      include: {
        author: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, role: true } },
        category: { select: { id: true, name: true, slug: true } },
        _count: { select: { comments: true, likes: true } },
      },
    });
    return sendSuccess(res, { message: 'Community posts retrieved', data: posts });
  })
);

router.get(
  '/posts/:id',
  asyncHandler(async (req, res) => {
    const post = await prisma.communityPost.findUnique({
      where: { id: req.params.id },
      include: {
        author: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
        category: true,
        comments: {
          orderBy: { createdAt: 'asc' },
          include: { author: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
        },
      },
    });
    if (!post) throw new ApiError(404, 'Post not found');
    return sendSuccess(res, { message: 'Community post retrieved', data: post });
  })
);

router.post(
  '/posts',
  authenticate,
  validate(createPostSchema),
  asyncHandler(async (req, res) => {
    const post = await prisma.communityPost.create({
      data: { authorId: req.user.id, ...req.body },
    });
    return sendSuccess(res, { statusCode: 201, message: 'Post published', data: post });
  })
);

router.post(
  '/posts/:id/comments',
  authenticate,
  validate(commentSchema),
  asyncHandler(async (req, res) => {
    const comment = await prisma.comment.create({
      data: { authorId: req.user.id, communityPostId: req.params.id, body: req.body.body },
      include: { author: { select: { firstName: true, lastName: true, avatarUrl: true } } },
    });
    return sendSuccess(res, { statusCode: 201, message: 'Comment added', data: comment });
  })
);

router.post(
  '/posts/:id/like',
  authenticate,
  asyncHandler(async (req, res) => {
    const existing = await prisma.like.findUnique({
      where: { userId_communityPostId: { userId: req.user.id, communityPostId: req.params.id } },
    });
    if (existing) {
      await prisma.$transaction([
        prisma.like.delete({ where: { id: existing.id } }),
        prisma.communityPost.update({ where: { id: req.params.id }, data: { likeCount: { decrement: 1 } } }),
      ]);
      return sendSuccess(res, { message: 'Like removed', data: { liked: false } });
    }
    await prisma.$transaction([
      prisma.like.create({ data: { userId: req.user.id, communityPostId: req.params.id } }),
      prisma.communityPost.update({ where: { id: req.params.id }, data: { likeCount: { increment: 1 } } }),
    ]);
    return sendSuccess(res, { message: 'Post liked', data: { liked: true } });
  })
);

router.post(
  '/reports',
  authenticate,
  validate(reportSchema),
  asyncHandler(async (req, res) => {
    const report = await prisma.report.create({
      data: { reporterId: req.user.id, ...req.body },
    });
    return sendSuccess(res, { statusCode: 201, message: 'Report submitted for admin review', data: report });
  })
);

module.exports = router;
