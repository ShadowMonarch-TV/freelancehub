const express = require('express');
const prisma = require('../prisma/client');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');
const { computeReputationScore } = require('../utils/scoring');
const {
  createMilestoneSchema,
  submitMilestoneSchema,
  revisionMilestoneSchema,
  updateContractWorkspaceSchema,
  createReviewSchema,
} = require('../validators/marketplace.validator');

const router = express.Router();

const assertContractAccess = async (contractId, user) => {
  const contract = await prisma.contract.findUnique({
    where: { id: contractId },
    include: {
      client: { include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } } },
      freelancer: { include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } } },
      milestones: { orderBy: { sortOrder: 'asc' } },
      reviews: true,
    },
  });
  if (!contract) throw new ApiError(404, 'Contract not found');
  const isClient = contract.client.userId === user.id;
  const isFreelancer = contract.freelancer.userId === user.id;
  if (user.role !== 'ADMIN' && !isClient && !isFreelancer) {
    throw new ApiError(403, 'You do not have access to this contract');
  }
  return { contract, isClient, isFreelancer };
};

router.get(
  '/',
  authenticate,
  asyncHandler(async (req, res) => {
    const where =
      req.user.role === 'ADMIN'
        ? {}
        : req.user.role === 'CLIENT'
          ? { client: { userId: req.user.id } }
          : { freelancer: { userId: req.user.id } };

    const contracts = await prisma.contract.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        project: { select: { id: true, title: true, slug: true } },
        client: { select: { companyName: true, user: { select: { firstName: true, lastName: true } } } },
        freelancer: { select: { headline: true, user: { select: { firstName: true, lastName: true } } } },
        _count: { select: { milestones: true } },
      },
    });
    return sendSuccess(res, { message: 'Contracts retrieved', data: contracts });
  })
);

router.get(
  '/:id',
  authenticate,
  asyncHandler(async (req, res) => {
    const { contract } = await assertContractAccess(req.params.id, req.user);
    return sendSuccess(res, { message: 'Contract retrieved', data: contract });
  })
);

router.patch(
  '/:id/workspace',
  authenticate,
  validate(updateContractWorkspaceSchema),
  asyncHandler(async (req, res) => {
    const { contract } = await assertContractAccess(req.params.id, req.user);
    const updated = await prisma.contract.update({
      where: { id: contract.id },
      data: {
        ...(req.body.meetingUrl !== undefined ? { meetingUrl: req.body.meetingUrl || null } : {}),
        ...(req.body.sharedNotes !== undefined ? { sharedNotes: req.body.sharedNotes } : {}),
      },
    });
    return sendSuccess(res, { message: 'Workspace updated', data: updated });
  })
);

router.post(
  '/:id/milestones',
  authenticate,
  authorize('CLIENT'),
  validate(createMilestoneSchema),
  asyncHandler(async (req, res) => {
    const { contract, isClient } = await assertContractAccess(req.params.id, req.user);
    if (!isClient) throw new ApiError(403, 'Only the client can create milestones');

    const milestone = await prisma.milestone.create({
      data: {
        contractId: contract.id,
        title: req.body.title,
        description: req.body.description,
        amount: req.body.amount,
        dueDate: new Date(req.body.dueDate),
        sortOrder: req.body.sortOrder,
      },
    });
    return sendSuccess(res, { statusCode: 201, message: 'Milestone created', data: milestone });
  })
);

router.post(
  '/:id/milestones/:milestoneId/submit',
  authenticate,
  authorize('FREELANCER'),
  validate(submitMilestoneSchema),
  asyncHandler(async (req, res) => {
    const { isFreelancer } = await assertContractAccess(req.params.id, req.user);
    if (!isFreelancer) throw new ApiError(403, 'Only the hired freelancer can submit milestones');

    const milestone = await prisma.milestone.update({
      where: { id: req.params.milestoneId },
      data: {
        status: 'SUBMITTED',
        submissionNote: req.body.submissionNote,
        submissionUrl: req.body.submissionUrl || null,
        submittedAt: new Date(),
      },
    });
    return sendSuccess(res, { message: 'Milestone submitted for review', data: milestone });
  })
);

router.post(
  '/:id/milestones/:milestoneId/revision',
  authenticate,
  authorize('CLIENT'),
  validate(revisionMilestoneSchema),
  asyncHandler(async (req, res) => {
    const { isClient } = await assertContractAccess(req.params.id, req.user);
    if (!isClient) throw new ApiError(403, 'Only the client can request revisions');

    const milestone = await prisma.milestone.update({
      where: { id: req.params.milestoneId },
      data: {
        status: 'REVISION_REQUESTED',
        revisionNote: req.body.revisionNote,
      },
    });
    return sendSuccess(res, { message: 'Revision requested', data: milestone });
  })
);

router.post(
  '/:id/milestones/:milestoneId/approve',
  authenticate,
  authorize('CLIENT'),
  asyncHandler(async (req, res) => {
    const { contract, isClient } = await assertContractAccess(req.params.id, req.user);
    if (!isClient) throw new ApiError(403, 'Only the client can approve milestones');

    const milestone = await prisma.milestone.update({
      where: { id: req.params.milestoneId },
      data: { status: 'APPROVED', approvedAt: new Date() },
    });

    const remaining = await prisma.milestone.count({
      where: { contractId: contract.id, status: { not: 'APPROVED' } },
    });
    if (remaining === 0) {
      await prisma.$transaction([
        prisma.contract.update({
          where: { id: contract.id },
          data: { status: 'COMPLETED', completedAt: new Date() },
        }),
        prisma.project.update({
          where: { id: contract.projectId },
          data: { status: 'COMPLETED' },
        }),
        prisma.freelancerProfile.update({
          where: { id: contract.freelancerId },
          data: { completedContracts: { increment: 1 } },
        }),
      ]);
    }

    return sendSuccess(res, { message: 'Milestone approved', data: milestone });
  })
);

// Submit bidirectional review & update rule-based reputation score
router.post(
  '/:id/reviews',
  authenticate,
  validate(createReviewSchema),
  asyncHandler(async (req, res) => {
    const { contract, isClient } = await assertContractAccess(req.params.id, req.user);
    if (contract.status !== 'COMPLETED') {
      throw new ApiError(400, 'Reviews can only be submitted after contract completion');
    }

    const revieweeId = isClient ? contract.freelancer.userId : contract.client.userId;

    const review = await prisma.$transaction(async (tx) => {
      const created = await tx.review.create({
        data: {
          contractId: contract.id,
          reviewerId: req.user.id,
          revieweeId,
          rating: req.body.rating,
          comment: req.body.comment,
        },
      });

      const stats = await tx.review.aggregate({
        where: { revieweeId },
        _avg: { rating: true },
        _count: { rating: true },
      });

      if (isClient) {
        const freelancer = await tx.freelancerProfile.findUnique({ where: { id: contract.freelancerId } });
        const { total } = computeReputationScore({
          avgRating: stats._avg.rating || 0,
          completedContracts: freelancer.completedContracts,
          onTimeMilestoneRate: 1,
        });
        await tx.freelancerProfile.update({
          where: { id: contract.freelancerId },
          data: {
            avgRating: stats._avg.rating || 0,
            reviewCount: stats._count.rating,
            reputationScore: total,
          },
        });
      } else {
        await tx.clientProfile.update({
          where: { id: contract.clientId },
          data: {
            avgRating: stats._avg.rating || 0,
            reviewCount: stats._count.rating,
          },
        });
      }

      return created;
    });

    return sendSuccess(res, { statusCode: 201, message: 'Review submitted', data: review });
  })
);

module.exports = router;
