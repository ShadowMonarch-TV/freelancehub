const express = require('express');
const { z } = require('zod');
const prisma = require('../prisma/client');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');

const router = express.Router();

const updatePassportSchema = z.object({
  isPublic: z.boolean().optional(),
  customBio: z.string().trim().max(3000).optional(),
});

router.get(
  '/me',
  authenticate,
  authorize('FREELANCER'),
  asyncHandler(async (req, res) => {
    const freelancer = await prisma.freelancerProfile.findUnique({ where: { userId: req.user.id } });
    if (!freelancer) throw new ApiError(404, 'Freelancer profile not found');

    const passport = await prisma.passport.findUnique({ where: { freelancerId: freelancer.id } });
    return sendSuccess(res, { message: 'My passport retrieved', data: passport });
  })
);

router.patch(
  '/me',
  authenticate,
  authorize('FREELANCER'),
  validate(updatePassportSchema),
  asyncHandler(async (req, res) => {
    const freelancer = await prisma.freelancerProfile.findUnique({ where: { userId: req.user.id } });
    if (!freelancer) throw new ApiError(404, 'Freelancer profile not found');

    const passport = await prisma.passport.update({
      where: { freelancerId: freelancer.id },
      data: req.body,
    });
    return sendSuccess(res, { message: 'Passport updated', data: passport });
  })
);

// Public Freelancer Passport by slug
router.get(
  '/:slug',
  asyncHandler(async (req, res) => {
    const passport = await prisma.passport.findUnique({
      where: { slug: req.params.slug },
      include: {
        freelancer: {
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                avatarUrl: true,
                country: true,
                certificates: { include: { course: { select: { title: true, slug: true } } } },
                reviewsReceived: {
                  orderBy: { createdAt: 'desc' },
                  take: 10,
                  include: { reviewer: { select: { firstName: true, lastName: true } } },
                },
              },
            },
            skills: { include: { skill: true } },
            achievements: { include: { achievement: true } },
            portfolioItems: { orderBy: { createdAt: 'desc' } },
            showcaseProjects: { orderBy: { createdAt: 'desc' } },
            challengeSubmissions: {
              where: { result: { isNot: null } },
              include: { challenge: { select: { title: true } }, result: true },
            },
            availability: true,
          },
        },
      },
    });
    if (!passport || !passport.isPublic) {
      throw new ApiError(404, 'Public passport not found');
    }
    return sendSuccess(res, { message: 'Freelancer Passport retrieved', data: passport });
  })
);

module.exports = router;
