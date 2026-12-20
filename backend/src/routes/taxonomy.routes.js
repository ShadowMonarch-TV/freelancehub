const express = require('express');
const { z } = require('zod');
const prisma = require('../prisma/client');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const { sendSuccess } = require('../utils/ApiResponse');
const { toSlug } = require('../utils/crypto');

const createCategorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).optional(),
  icon: z.string().trim().max(60).optional(),
});

const createSkillSchema = z.object({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500).optional(),
});

const categoriesRouter = express.Router();
categoriesRouter.get(
  '/',
  asyncHandler(async (_req, res) => {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { name: 'asc' },
    });
    return sendSuccess(res, { message: 'Categories retrieved', data: categories });
  })
);
categoriesRouter.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  validate(createCategorySchema),
  asyncHandler(async (req, res) => {
    const category = await prisma.category.create({
      data: {
        name: req.body.name,
        slug: toSlug(req.body.name),
        description: req.body.description || null,
        icon: req.body.icon || null,
      },
    });
    return sendSuccess(res, { statusCode: 201, message: 'Category created', data: category });
  })
);

const skillsRouter = express.Router();
skillsRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const skills = await prisma.skill.findMany({
      where: {
        isActive: true,
        ...(search ? { name: { contains: search, mode: 'insensitive' } } : {}),
      },
      orderBy: { name: 'asc' },
    });
    return sendSuccess(res, { message: 'Skills retrieved', data: skills });
  })
);
skillsRouter.post(
  '/',
  authenticate,
  authorize('ADMIN'),
  validate(createSkillSchema),
  asyncHandler(async (req, res) => {
    const skill = await prisma.skill.create({
      data: {
        name: req.body.name,
        slug: toSlug(req.body.name),
        description: req.body.description || null,
      },
    });
    return sendSuccess(res, { statusCode: 201, message: 'Skill created', data: skill });
  })
);

module.exports = { categoriesRouter, skillsRouter };
