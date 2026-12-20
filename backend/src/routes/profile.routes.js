const express = require('express');
const prisma = require('../prisma/client');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');
const { parsePagination, buildMeta } = require('../utils/pagination');
const {
  updateFreelancerProfileSchema,
  updateClientProfileSchema,
  setFreelancerSkillsSchema,
  updateAvailabilitySchema,
  createPortfolioItemSchema,
} = require('../validators/profile.validator');

const freelancersRouter = express.Router();

// Public search & filter freelancers
freelancersRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const { page, limit, skip, sortOrder } = parsePagination(req.query);
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const skillId = typeof req.query.skillId === 'string' ? req.query.skillId : undefined;
    const minRate = req.query.minRate ? Number(req.query.minRate) : undefined;
    const maxRate = req.query.maxRate ? Number(req.query.maxRate) : undefined;
    const availability = typeof req.query.availability === 'string' ? req.query.availability : undefined;

    const where = {
      user: { isActive: true },
      ...(search
        ? {
            OR: [
              { headline: { contains: search, mode: 'insensitive' } },
              { bio: { contains: search, mode: 'insensitive' } },
              { user: { firstName: { contains: search, mode: 'insensitive' } } },
              { user: { lastName: { contains: search, mode: 'insensitive' } } },
            ],
          }
        : {}),
      ...(skillId ? { skills: { some: { skillId } } } : {}),
      ...(minRate !== undefined || maxRate !== undefined
        ? {
            hourlyRate: {
              ...(minRate !== undefined ? { gte: minRate } : {}),
              ...(maxRate !== undefined ? { lte: maxRate } : {}),
            },
          }
        : {}),
      ...(availability ? { availability: { status: availability } } : {}),
    };

    const allowedSort = ['reputationScore', 'avgRating', 'hourlyRate', 'completedContracts', 'createdAt'];
    const sortBy = allowedSort.includes(req.query.sortBy) ? req.query.sortBy : 'reputationScore';

    const [items, total] = await Promise.all([
      prisma.freelancerProfile.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, country: true } },
          skills: { include: { skill: true } },
          availability: true,
          passport: { select: { slug: true, isPublic: true } },
        },
      }),
      prisma.freelancerProfile.count({ where }),
    ]);

    return sendSuccess(res, {
      message: 'Freelancers retrieved',
      data: items,
      meta: buildMeta(page, limit, total),
    });
  })
);

freelancersRouter.patch(
  '/me',
  authenticate,
  authorize('FREELANCER'),
  validate(updateFreelancerProfileSchema),
  asyncHandler(async (req, res) => {
    const updated = await prisma.freelancerProfile.update({
      where: { userId: req.user.id },
      data: {
        ...req.body,
        githubUrl: req.body.githubUrl || null,
        linkedinUrl: req.body.linkedinUrl || null,
        portfolioUrl: req.body.portfolioUrl || null,
      },
      include: { skills: { include: { skill: true } }, availability: true, passport: true },
    });
    return sendSuccess(res, { message: 'Freelancer profile updated', data: updated });
  })
);

freelancersRouter.put(
  '/me/skills',
  authenticate,
  authorize('FREELANCER'),
  validate(setFreelancerSkillsSchema),
  asyncHandler(async (req, res) => {
    const profile = await prisma.freelancerProfile.findUnique({ where: { userId: req.user.id } });
    if (!profile) throw new ApiError(404, 'Freelancer profile not found');

    const updatedSkills = await prisma.$transaction(async (tx) => {
      await tx.freelancerSkill.deleteMany({ where: { freelancerId: profile.id } });
      if (req.body.skills.length > 0) {
        await tx.freelancerSkill.createMany({
          data: req.body.skills.map((s) => ({
            freelancerId: profile.id,
            skillId: s.skillId,
            proficiency: s.proficiency,
            yearsUsed: s.yearsUsed,
          })),
        });
      }
      return tx.freelancerSkill.findMany({
        where: { freelancerId: profile.id },
        include: { skill: true },
      });
    });

    return sendSuccess(res, { message: 'Skills updated', data: updatedSkills });
  })
);

freelancersRouter.put(
  '/me/availability',
  authenticate,
  authorize('FREELANCER'),
  validate(updateAvailabilitySchema),
  asyncHandler(async (req, res) => {
    const profile = await prisma.freelancerProfile.findUnique({ where: { userId: req.user.id } });
    if (!profile) throw new ApiError(404, 'Freelancer profile not found');

    const availability = await prisma.availabilityStatus.upsert({
      where: { freelancerId: profile.id },
      update: {
        status: req.body.status,
        hoursPerWeek: req.body.hoursPerWeek,
        availableFrom: req.body.availableFrom ? new Date(req.body.availableFrom) : null,
        note: req.body.note || null,
      },
      create: {
        freelancerId: profile.id,
        status: req.body.status,
        hoursPerWeek: req.body.hoursPerWeek,
        availableFrom: req.body.availableFrom ? new Date(req.body.availableFrom) : null,
        note: req.body.note || null,
      },
    });
    return sendSuccess(res, { message: 'Availability updated', data: availability });
  })
);

freelancersRouter.post(
  '/me/portfolio',
  authenticate,
  authorize('FREELANCER'),
  validate(createPortfolioItemSchema),
  asyncHandler(async (req, res) => {
    const profile = await prisma.freelancerProfile.findUnique({ where: { userId: req.user.id } });
    if (!profile) throw new ApiError(404, 'Freelancer profile not found');

    const item = await prisma.portfolioItem.create({
      data: {
        freelancerId: profile.id,
        title: req.body.title,
        description: req.body.description,
        imageUrl: req.body.imageUrl || null,
        projectUrl: req.body.projectUrl || null,
        repoUrl: req.body.repoUrl || null,
        techStack: req.body.techStack,
      },
    });
    return sendSuccess(res, { statusCode: 201, message: 'Portfolio item added', data: item });
  })
);

freelancersRouter.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const profile = await prisma.freelancerProfile.findUnique({
      where: { id: req.params.id },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, country: true, createdAt: true } },
        skills: { include: { skill: true } },
        portfolioItems: { orderBy: { createdAt: 'desc' } },
        achievements: { include: { achievement: true } },
        availability: true,
        passport: { select: { slug: true, isPublic: true } },
      },
    });
    if (!profile) throw new ApiError(404, 'Freelancer not found');
    return sendSuccess(res, { message: 'Freelancer profile retrieved', data: profile });
  })
);

const clientsRouter = express.Router();

clientsRouter.patch(
  '/me',
  authenticate,
  authorize('CLIENT'),
  validate(updateClientProfileSchema),
  asyncHandler(async (req, res) => {
    const updated = await prisma.clientProfile.update({
      where: { userId: req.user.id },
      data: {
        ...req.body,
        website: req.body.website || null,
      },
    });
    return sendSuccess(res, { message: 'Client profile updated', data: updated });
  })
);

module.exports = { freelancersRouter, clientsRouter };
