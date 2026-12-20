const express = require('express');
const { z } = require('zod');
const prisma = require('../prisma/client');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');

const router = express.Router();

const createRescueSchema = z.object({
  projectId: z.string().uuid(),
  completedWorkSummary: z.string().trim().min(10),
  remainingWorkSummary: z.string().trim().min(10),
  preservedMilestoneNotes: z.string().trim().max(5000).optional(),
});

const assignReplacementSchema = z.object({
  replacementFreelancerId: z.string().uuid(),
});

router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const where = req.user.role === 'CLIENT' ? { client: { userId: req.user.id } } : {};
    const rescues = await prisma.rescueRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        project: { select: { id: true, title: true, status: true } },
        client: { select: { companyName: true } },
        replacementFreelancer: {
          select: { id: true, user: { select: { firstName: true, lastName: true } } },
        },
      },
    });
    return sendSuccess(res, { message: 'Rescue requests retrieved', data: rescues });
  })
);

router.post(
  '/',
  authenticate,
  authorize('CLIENT'),
  validate(createRescueSchema),
  asyncHandler(async (req, res) => {
    const project = await prisma.project.findUnique({
      where: { id: req.body.projectId },
      include: { client: true },
    });
    if (!project) throw new ApiError(404, 'Project not found');
    if (project.client.userId !== req.user.id) throw new ApiError(403, 'Not authorized');

    const rescue = await prisma.$transaction(async (tx) => {
      await tx.project.update({ where: { id: project.id }, data: { status: 'RESCUE_NEEDED' } });
      return tx.rescueRequest.create({
        data: {
          projectId: project.id,
          clientId: project.clientId,
          completedWorkSummary: req.body.completedWorkSummary,
          remainingWorkSummary: req.body.remainingWorkSummary,
          preservedMilestoneNotes: req.body.preservedMilestoneNotes || null,
        },
      });
    });

    return sendSuccess(res, { statusCode: 201, message: 'Project rescue request created', data: rescue });
  })
);

router.patch(
  '/:id/assign',
  authenticate,
  authorize('CLIENT', 'ADMIN'),
  validate(assignReplacementSchema),
  asyncHandler(async (req, res) => {
    const existing = await prisma.rescueRequest.findUnique({
      where: { id: req.params.id },
      include: { client: true },
    });
    if (!existing) throw new ApiError(404, 'Rescue request not found');
    if (req.user.role !== 'ADMIN' && existing.client.userId !== req.user.id) {
      throw new ApiError(403, 'Not authorized');
    }

    const updated = await prisma.rescueRequest.update({
      where: { id: existing.id },
      data: {
        replacementFreelancerId: req.body.replacementFreelancerId,
        status: 'ASSIGNED',
      },
    });
    return sendSuccess(res, { message: 'Replacement freelancer assigned', data: updated });
  })
);

module.exports = router;
