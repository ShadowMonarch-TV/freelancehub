const express = require('express');
const prisma = require('../prisma/client');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');
const { parsePagination, buildMeta } = require('../utils/pagination');
const { toSlug, generateRandomToken } = require('../utils/crypto');
const { createProjectSchema, updateProjectSchema } = require('../validators/marketplace.validator');

const router = express.Router();

// Browse / search / filter projects (public)
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sortOrder } = parsePagination(req.query);
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const categoryId = typeof req.query.categoryId === 'string' ? req.query.categoryId : undefined;
    const skillId = typeof req.query.skillId === 'string' ? req.query.skillId : undefined;
    const status = typeof req.query.status === 'string' ? req.query.status : 'OPEN';
    const minBudget = req.query.minBudget ? Number(req.query.minBudget) : undefined;
    const maxBudget = req.query.maxBudget ? Number(req.query.maxBudget) : undefined;

    const where = {
      ...(status !== 'ALL' ? { status } : {}),
      ...(categoryId ? { categoryId } : {}),
      ...(skillId ? { skills: { some: { skillId } } } : {}),
      ...(minBudget !== undefined ? { budgetMax: { gte: minBudget } } : {}),
      ...(maxBudget !== undefined ? { budgetMin: { lte: maxBudget } } : {}),
      ...(search
        ? {
            OR: [
              { title: { contains: search, mode: 'insensitive' } },
              { description: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const allowedSort = ['createdAt', 'budgetMin', 'budgetMax', 'deadline', 'viewCount'];
    const sortBy = allowedSort.includes(req.query.sortBy) ? req.query.sortBy : 'createdAt';

    const [items, total] = await Promise.all([
      prisma.project.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          category: { select: { id: true, name: true, slug: true } },
          client: {
            select: {
              id: true,
              companyName: true,
              avgRating: true,
              user: { select: { firstName: true, lastName: true, avatarUrl: true } },
            },
          },
          skills: { include: { skill: true } },
          _count: { select: { proposals: true } },
        },
      }),
      prisma.project.count({ where }),
    ]);

    return sendSuccess(res, {
      message: 'Projects retrieved',
      data: items,
      meta: buildMeta(page, limit, total),
    });
  })
);

// Client's own projects
router.get(
  '/mine',
  authenticate,
  authorize('CLIENT'),
  asyncHandler(async (req, res) => {
    const client = await prisma.clientProfile.findUnique({ where: { userId: req.user.id } });
    if (!client) throw new ApiError(404, 'Client profile not found');

    const projects = await prisma.project.findMany({
      where: { clientId: client.id },
      orderBy: { createdAt: 'desc' },
      include: {
        category: true,
        skills: { include: { skill: true } },
        _count: { select: { proposals: true } },
      },
    });
    return sendSuccess(res, { message: 'Client projects retrieved', data: projects });
  })
);

// Saved/bookmarked projects
router.get(
  '/saved',
  authenticate,
  asyncHandler(async (req, res) => {
    const saved = await prisma.savedProject.findMany({
      where: { userId: req.user.id },
      include: {
        project: {
          include: {
            category: true,
            skills: { include: { skill: true } },
            _count: { select: { proposals: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, { message: 'Saved projects retrieved', data: saved });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const project = await prisma.project.findUnique({
      where: { id: req.params.id },
      include: {
        category: true,
        client: {
          select: {
            id: true,
            companyName: true,
            avgRating: true,
            reviewCount: true,
            user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
          },
        },
        skills: { include: { skill: true } },
        _count: { select: { proposals: true } },
      },
    });
    if (!project) throw new ApiError(404, 'Project not found');
    return sendSuccess(res, { message: 'Project retrieved', data: project });
  })
);

router.post(
  '/',
  authenticate,
  authorize('CLIENT'),
  validate(createProjectSchema),
  asyncHandler(async (req, res) => {
    const client = await prisma.clientProfile.findUnique({ where: { userId: req.user.id } });
    if (!client) throw new ApiError(404, 'Client profile not found');

    const slug = `${toSlug(req.body.title).slice(0, 180)}-${generateRandomToken(3)}`;
    const project = await prisma.project.create({
      data: {
        clientId: client.id,
        categoryId: req.body.categoryId,
        title: req.body.title,
        slug,
        description: req.body.description,
        budgetMin: req.body.budgetMin,
        budgetMax: req.body.budgetMax,
        currency: req.body.currency,
        deadline: req.body.deadline ? new Date(req.body.deadline) : null,
        status: req.body.status,
        skills: {
          create: req.body.skillIds.map((skillId) => ({ skillId })),
        },
      },
      include: { category: true, skills: { include: { skill: true } } },
    });

    return sendSuccess(res, { statusCode: 201, message: 'Project created', data: project });
  })
);

router.patch(
  '/:id',
  authenticate,
  authorize('CLIENT', 'ADMIN'),
  validate(updateProjectSchema),
  asyncHandler(async (req, res) => {
    const existing = await prisma.project.findUnique({
      where: { id: req.params.id },
      include: { client: true },
    });
    if (!existing) throw new ApiError(404, 'Project not found');
    if (req.user.role !== 'ADMIN' && existing.client.userId !== req.user.id) {
      throw new ApiError(403, 'You can only edit your own projects');
    }

    const { skillIds, deadline, ...rest } = req.body;
    const updated = await prisma.$transaction(async (tx) => {
      if (skillIds !== undefined) {
        await tx.projectSkill.deleteMany({ where: { projectId: existing.id } });
        if (skillIds.length > 0) {
          await tx.projectSkill.createMany({
            data: skillIds.map((skillId) => ({ projectId: existing.id, skillId })),
          });
        }
      }
      return tx.project.update({
        where: { id: existing.id },
        data: {
          ...rest,
          ...(deadline !== undefined ? { deadline: deadline ? new Date(deadline) : null } : {}),
        },
        include: { category: true, skills: { include: { skill: true } } },
      });
    });

    return sendSuccess(res, { message: 'Project updated', data: updated });
  })
);

router.delete(
  '/:id',
  authenticate,
  authorize('CLIENT', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const existing = await prisma.project.findUnique({
      where: { id: req.params.id },
      include: { client: true, contract: true },
    });
    if (!existing) throw new ApiError(404, 'Project not found');
    if (req.user.role !== 'ADMIN' && existing.client.userId !== req.user.id) {
      throw new ApiError(403, 'You can only delete your own projects');
    }
    if (existing.contract) {
      throw new ApiError(409, 'Cannot delete a project with an active contract');
    }
    await prisma.project.delete({ where: { id: existing.id } });
    return sendSuccess(res, { message: 'Project deleted', data: null });
  })
);

router.post(
  '/:id/save',
  authenticate,
  asyncHandler(async (req, res) => {
    const project = await prisma.project.findUnique({ where: { id: req.params.id } });
    if (!project) throw new ApiError(404, 'Project not found');

    const existing = await prisma.savedProject.findUnique({
      where: { userId_projectId: { userId: req.user.id, projectId: project.id } },
    });

    if (existing) {
      await prisma.savedProject.delete({ where: { id: existing.id } });
      return sendSuccess(res, { message: 'Project removed from saved', data: { saved: false } });
    }
    await prisma.savedProject.create({ data: { userId: req.user.id, projectId: project.id } });
    return sendSuccess(res, { message: 'Project saved', data: { saved: true } });
  })
);

module.exports = router;
