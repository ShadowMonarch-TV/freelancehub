const express = require('express');
const { z } = require('zod');
const prisma = require('../prisma/client');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const { sendSuccess } = require('../utils/ApiResponse');
const { parsePagination, buildMeta } = require('../utils/pagination');

const router = express.Router();
router.use(authenticate, authorize('ADMIN'));

const toggleUserSchema = z.object({ isActive: z.boolean() });
const resolveDisputeSchema = z.object({
  status: z.enum(['UNDER_REVIEW', 'RESOLVED_CLIENT', 'RESOLVED_FREELANCER', 'RESOLVED_SPLIT', 'CLOSED']),
  resolution: z.string().trim().min(5).max(3000),
});
const updateReportSchema = z.object({
  status: z.enum(['REVIEWED', 'ACTION_TAKEN', 'DISMISSED']),
  adminAction: z.string().trim().max(2000).optional(),
});
const upsertSettingSchema = z.object({
  value: z.any(),
  description: z.string().trim().max(500).optional(),
});

router.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    const [
      totalUsers,
      totalClients,
      totalFreelancers,
      totalProjects,
      activeContracts,
      openDisputes,
      openReports,
      paidAggregate,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'CLIENT' } }),
      prisma.user.count({ where: { role: 'FREELANCER' } }),
      prisma.project.count(),
      prisma.contract.count({ where: { status: 'ACTIVE' } }),
      prisma.dispute.count({ where: { status: { in: ['OPEN', 'UNDER_REVIEW'] } } }),
      prisma.report.count({ where: { status: 'OPEN' } }),
      prisma.payment.aggregate({ where: { status: 'PAID' }, _sum: { amount: true } }),
    ]);

    return sendSuccess(res, {
      message: 'Admin overview retrieved',
      data: {
        totalUsers,
        totalClients,
        totalFreelancers,
        totalProjects,
        activeContracts,
        openDisputes,
        openReports,
        totalPaidVolume: paidAggregate._sum.amount || 0,
      },
    });
  })
);

router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const { page, limit, skip } = parsePagination(req.query);
    const role = typeof req.query.role === 'string' ? req.query.role : undefined;
    const where = role ? { role } : {};

    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          role: true,
          isActive: true,
          createdAt: true,
          lastLoginAt: true,
        },
      }),
      prisma.user.count({ where }),
    ]);
    return sendSuccess(res, { message: 'Users retrieved', data: items, meta: buildMeta(page, limit, total) });
  })
);

router.patch(
  '/users/:id/status',
  validate(toggleUserSchema),
  asyncHandler(async (req, res) => {
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive: req.body.isActive },
      select: { id: true, email: true, role: true, isActive: true },
    });
    await prisma.activityLog.create({
      data: {
        actorId: req.user.id,
        action: req.body.isActive ? 'USER_ACTIVATED' : 'USER_DEACTIVATED',
        entityType: 'USER',
        entityId: user.id,
      },
    });
    return sendSuccess(res, { message: 'User status updated', data: user });
  })
);

router.get(
  '/disputes',
  asyncHandler(async (_req, res) => {
    const disputes = await prisma.dispute.findMany({
      orderBy: { createdAt: 'desc' },
      include: { contract: { select: { id: true, title: true } } },
    });
    return sendSuccess(res, { message: 'Disputes retrieved', data: disputes });
  })
);

router.patch(
  '/disputes/:id',
  validate(resolveDisputeSchema),
  asyncHandler(async (req, res) => {
    const updated = await prisma.dispute.update({
      where: { id: req.params.id },
      data: {
        status: req.body.status,
        resolution: req.body.resolution,
        resolvedBy: req.user.id,
        resolvedAt: new Date(),
      },
    });
    return sendSuccess(res, { message: 'Dispute updated', data: updated });
  })
);

router.get(
  '/reports',
  asyncHandler(async (_req, res) => {
    const reports = await prisma.report.findMany({
      orderBy: { createdAt: 'desc' },
      include: { reporter: { select: { firstName: true, lastName: true, email: true } } },
    });
    return sendSuccess(res, { message: 'Reports retrieved', data: reports });
  })
);

router.patch(
  '/reports/:id',
  validate(updateReportSchema),
  asyncHandler(async (req, res) => {
    const updated = await prisma.report.update({
      where: { id: req.params.id },
      data: {
        status: req.body.status,
        adminAction: req.body.adminAction || null,
        reviewerId: req.user.id,
      },
    });
    return sendSuccess(res, { message: 'Report updated', data: updated });
  })
);

router.get(
  '/activity-logs',
  asyncHandler(async (_req, res) => {
    const logs = await prisma.activityLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: { actor: { select: { firstName: true, lastName: true, email: true } } },
    });
    return sendSuccess(res, { message: 'Activity logs retrieved', data: logs });
  })
);

router.get(
  '/settings',
  asyncHandler(async (_req, res) => {
    const settings = await prisma.platformSetting.findMany({ orderBy: { key: 'asc' } });
    return sendSuccess(res, { message: 'Platform settings retrieved', data: settings });
  })
);

router.put(
  '/settings/:key',
  validate(upsertSettingSchema),
  asyncHandler(async (req, res) => {
    const setting = await prisma.platformSetting.upsert({
      where: { key: req.params.key },
      update: { value: req.body.value, description: req.body.description },
      create: { key: req.params.key, value: req.body.value, description: req.body.description },
    });
    return sendSuccess(res, { message: 'Setting updated', data: setting });
  })
);

module.exports = router;
