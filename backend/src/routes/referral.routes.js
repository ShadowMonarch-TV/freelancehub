const express = require('express');
const prisma = require('../prisma/client');
const asyncHandler = require('../utils/asyncHandler');
const { authenticate } = require('../middleware/auth');
const { sendSuccess } = require('../utils/ApiResponse');

const router = express.Router();

router.get(
  '/me',
  authenticate,
  asyncHandler(async (req, res) => {
    const [user, referrals] = await Promise.all([
      prisma.user.findUnique({ where: { id: req.user.id }, select: { referralCode: true } }),
      prisma.referral.findMany({
        where: { referrerId: req.user.id },
        orderBy: { createdAt: 'desc' },
        include: {
          referredUser: { select: { firstName: true, lastName: true, role: true, createdAt: true } },
        },
      }),
    ]);

    return sendSuccess(res, {
      message: 'Referral summary retrieved',
      data: {
        referralCode: user?.referralCode,
        totalReferrals: referrals.length,
        rewardedCount: referrals.filter((r) => r.status === 'REWARDED').length,
        referrals,
      },
    });
  })
);

module.exports = router;
