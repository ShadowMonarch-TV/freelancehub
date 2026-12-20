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

const createCourseSchema = z.object({
  categoryId: z.string().uuid(),
  title: z.string().trim().min(5).max(200),
  description: z.string().trim().min(20),
  level: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).default('BEGINNER'),
  durationHours: z.coerce.number().int().min(1).max(200).default(4),
});

const completeModuleSchema = z.object({
  moduleId: z.string().uuid(),
});

router.get(
  '/courses',
  asyncHandler(async (_req, res) => {
    const courses = await prisma.learningCourse.findMany({
      where: { isPublished: true },
      orderBy: { createdAt: 'desc' },
      include: {
        category: { select: { name: true, slug: true } },
        _count: { select: { modules: true } },
      },
    });
    return sendSuccess(res, { message: 'Learning courses retrieved', data: courses });
  })
);

router.get(
  '/courses/:id',
  asyncHandler(async (req, res) => {
    const course = await prisma.learningCourse.findUnique({
      where: { id: req.params.id },
      include: { category: true, modules: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!course) throw new ApiError(404, 'Course not found');
    return sendSuccess(res, { message: 'Course retrieved', data: course });
  })
);

router.post(
  '/courses',
  authenticate,
  authorize('ADMIN'),
  validate(createCourseSchema),
  asyncHandler(async (req, res) => {
    const course = await prisma.learningCourse.create({
      data: {
        categoryId: req.body.categoryId,
        title: req.body.title,
        slug: `${toSlug(req.body.title).slice(0, 160)}-${generateRandomToken(3)}`,
        description: req.body.description,
        level: req.body.level,
        durationHours: req.body.durationHours,
      },
    });
    return sendSuccess(res, { statusCode: 201, message: 'Course created', data: course });
  })
);

router.post(
  '/courses/:id/complete-module',
  authenticate,
  validate(completeModuleSchema),
  asyncHandler(async (req, res) => {
    const course = await prisma.learningCourse.findUnique({
      where: { id: req.params.id },
      include: { modules: true },
    });
    if (!course) throw new ApiError(404, 'Course not found');

    const existing = await prisma.courseProgress.findUnique({
      where: { userId_courseId: { userId: req.user.id, courseId: course.id } },
    });

    const completedIds = new Set(existing?.completedModuleIds || []);
    completedIds.add(req.body.moduleId);
    const totalModules = Math.max(1, course.modules.length);
    const progressPercent = Math.min(100, Math.round((completedIds.size / totalModules) * 100));
    const isCompleted = progressPercent === 100;

    const progress = await prisma.courseProgress.upsert({
      where: { userId_courseId: { userId: req.user.id, courseId: course.id } },
      update: {
        completedModuleIds: Array.from(completedIds),
        progressPercent,
        ...(isCompleted ? { completedAt: new Date() } : {}),
      },
      create: {
        userId: req.user.id,
        courseId: course.id,
        completedModuleIds: Array.from(completedIds),
        progressPercent,
        ...(isCompleted ? { completedAt: new Date() } : {}),
      },
    });

    let certificate = null;
    if (isCompleted) {
      certificate = await prisma.certificate.upsert({
        where: { userId_courseId: { userId: req.user.id, courseId: course.id } },
        update: {},
        create: {
          userId: req.user.id,
          courseId: course.id,
          certificateCode: `FH-CERT-${generateRandomToken(4).toUpperCase()}`,
        },
      });
    }

    return sendSuccess(res, { message: 'Progress updated', data: { progress, certificate } });
  })
);

router.get(
  '/certificates/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const certificates = await prisma.certificate.findMany({
      where: { userId: req.user.id },
      include: { course: { select: { title: true, slug: true, level: true } } },
      orderBy: { issuedAt: 'desc' },
    });
    return sendSuccess(res, { message: 'Certificates retrieved', data: certificates });
  })
);

module.exports = router;
