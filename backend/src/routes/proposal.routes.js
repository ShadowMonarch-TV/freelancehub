const express = require('express');
const prisma = require('../prisma/client');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');
const { createProposalSchema, updateProposalStatusSchema } = require('../validators/marketplace.validator');

const router = express.Router();

// Submit proposal (Freelancer)
router.post(
  '/',
  authenticate,
  authorize('FREELANCER'),
  validate(createProposalSchema),
  asyncHandler(async (req, res) => {
    const freelancer = await prisma.freelancerProfile.findUnique({ where: { userId: req.user.id } });
    if (!freelancer) throw new ApiError(404, 'Freelancer profile not found');

    const project = await prisma.project.findUnique({ where: { id: req.body.projectId } });
    if (!project || project.status !== 'OPEN') {
      throw new ApiError(400, 'Project is not open for proposals');
    }

    const proposal = await prisma.proposal.create({
      data: {
        projectId: project.id,
        freelancerId: freelancer.id,
        coverLetter: req.body.coverLetter,
        proposedAmount: req.body.proposedAmount,
        estimatedDays: req.body.estimatedDays,
      },
      include: { project: { select: { id: true, title: true } } },
    });

    return sendSuccess(res, { statusCode: 201, message: 'Proposal submitted', data: proposal });
  })
);

// List freelancer's own proposals
router.get(
  '/mine',
  authenticate,
  authorize('FREELANCER'),
  asyncHandler(async (req, res) => {
    const freelancer = await prisma.freelancerProfile.findUnique({ where: { userId: req.user.id } });
    if (!freelancer) throw new ApiError(404, 'Freelancer profile not found');

    const proposals = await prisma.proposal.findMany({
      where: { freelancerId: freelancer.id },
      orderBy: { createdAt: 'desc' },
      include: {
        project: {
          select: {
            id: true,
            title: true,
            budgetMin: true,
            budgetMax: true,
            status: true,
            category: { select: { name: true } },
          },
        },
      },
    });

    return sendSuccess(res, { message: 'Proposals retrieved', data: proposals });
  })
);

// List proposals for a project (Client owner or Admin)
router.get(
  '/project/:projectId',
  authenticate,
  authorize('CLIENT', 'ADMIN'),
  asyncHandler(async (req, res) => {
    const project = await prisma.project.findUnique({
      where: { id: req.params.projectId },
      include: { client: true },
    });
    if (!project) throw new ApiError(404, 'Project not found');
    if (req.user.role !== 'ADMIN' && project.client.userId !== req.user.id) {
      throw new ApiError(403, 'You can only view proposals for your own projects');
    }

    const proposals = await prisma.proposal.findMany({
      where: { projectId: project.id },
      orderBy: { createdAt: 'desc' },
      include: {
        freelancer: {
          include: {
            user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
            skills: { include: { skill: true } },
            passport: { select: { slug: true } },
          },
        },
      },
    });

    return sendSuccess(res, { message: 'Project proposals retrieved', data: proposals });
  })
);

// Shortlist / reject (Client) or withdraw (Freelancer)
router.patch(
  '/:id/status',
  authenticate,
  validate(updateProposalStatusSchema),
  asyncHandler(async (req, res) => {
    const proposal = await prisma.proposal.findUnique({
      where: { id: req.params.id },
      include: { project: { include: { client: true } }, freelancer: true },
    });
    if (!proposal) throw new ApiError(404, 'Proposal not found');

    if (req.body.status === 'WITHDRAWN') {
      if (proposal.freelancer.userId !== req.user.id) {
        throw new ApiError(403, 'Only the applicant can withdraw this proposal');
      }
    } else if (req.user.role !== 'ADMIN' && proposal.project.client.userId !== req.user.id) {
      throw new ApiError(403, 'Only the project owner can update proposal status');
    }

    const updated = await prisma.proposal.update({
      where: { id: proposal.id },
      data: { status: req.body.status },
    });
    return sendSuccess(res, { message: 'Proposal status updated', data: updated });
  })
);

// Accept proposal & hire freelancer (transactional)
router.post(
  '/:id/hire',
  authenticate,
  authorize('CLIENT'),
  asyncHandler(async (req, res) => {
    const proposal = await prisma.proposal.findUnique({
      where: { id: req.params.id },
      include: {
        project: { include: { client: true, contract: true } },
        freelancer: true,
      },
    });
    if (!proposal) throw new ApiError(404, 'Proposal not found');
    if (proposal.project.client.userId !== req.user.id) {
      throw new ApiError(403, 'Only the project owner can hire for this project');
    }
    if (proposal.project.contract || proposal.project.status !== 'OPEN') {
      throw new ApiError(409, 'This project already has a contract or is no longer open');
    }

    const contract = await prisma.$transaction(async (tx) => {
      await tx.proposal.update({
        where: { id: proposal.id },
        data: { status: 'ACCEPTED' },
      });

      await tx.proposal.updateMany({
        where: {
          projectId: proposal.projectId,
          id: { not: proposal.id },
          status: { in: ['SUBMITTED', 'SHORTLISTED'] },
        },
        data: { status: 'REJECTED' },
      });

      await tx.project.update({
        where: { id: proposal.projectId },
        data: { status: 'IN_PROGRESS' },
      });

      const createdContract = await tx.contract.create({
        data: {
          projectId: proposal.projectId,
          clientId: proposal.project.clientId,
          freelancerId: proposal.freelancerId,
          title: proposal.project.title,
          totalAmount: proposal.proposedAmount,
          currency: proposal.project.currency,
          status: 'ACTIVE',
        },
      });

      await tx.conversation.create({
        data: {
          contractId: createdContract.id,
          type: 'CONTRACT',
          title: createdContract.title,
          participants: {
            create: [{ userId: proposal.project.client.userId }, { userId: proposal.freelancer.userId }],
          },
        },
      });

      await tx.notification.create({
        data: {
          userId: proposal.freelancer.userId,
          type: 'PROPOSAL_ACCEPTED',
          title: 'You have been hired!',
          body: `Your proposal for "${proposal.project.title}" was accepted.`,
          linkUrl: `/freelancer/contracts/${createdContract.id}`,
        },
      });

      return createdContract;
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Freelancer hired and contract created successfully',
      data: contract,
    });
  })
);

module.exports = router;
