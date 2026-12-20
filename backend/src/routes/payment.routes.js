const crypto = require('crypto');
const express = require('express');
const Razorpay = require('razorpay');
const { z } = require('zod');
const prisma = require('../prisma/client');
const env = require('../config/env');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate, authorize } = require('../middleware/auth');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');

const router = express.Router();

const getRazorpayClient = () => {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    throw new ApiError(
      503,
      'Razorpay test keys are not configured yet. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env.'
    );
  }
  return new Razorpay({
    key_id: env.RAZORPAY_KEY_ID,
    key_secret: env.RAZORPAY_KEY_SECRET,
  });
};

const createOrderSchema = z.object({
  purpose: z.enum(['MILESTONE', 'TRIAL_TASK', 'BOUNTY']),
  payeeId: z.string().uuid(),
  amount: z.coerce.number().positive(),
  currency: z.string().default('INR'),
  contractId: z.string().uuid().optional(),
  milestoneId: z.string().uuid().optional(),
  trialTaskId: z.string().uuid().optional(),
  bountyId: z.string().uuid().optional(),
});

const verifyPaymentSchema = z.object({
  paymentId: z.string().uuid(),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

router.get(
  '/history',
  authenticate,
  asyncHandler(async (req, res) => {
    const where =
      req.user.role === 'ADMIN'
        ? {}
        : { OR: [{ payerId: req.user.id }, { payeeId: req.user.id }] };

    const payments = await prisma.payment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        invoice: true,
        transactions: { orderBy: { createdAt: 'desc' } },
      },
    });
    return sendSuccess(res, { message: 'Payment history retrieved', data: payments });
  })
);

router.post(
  '/orders',
  authenticate,
  authorize('CLIENT', 'ADMIN'),
  validate(createOrderSchema),
  asyncHandler(async (req, res) => {
    const razorpay = getRazorpayClient();
    const amountInPaise = Math.round(req.body.amount * 100);

    const order = await razorpay.orders.create({
      amount: amountInPaise,
      currency: req.body.currency,
      receipt: `fh_${Date.now()}`,
      notes: { purpose: req.body.purpose, payerId: req.user.id },
    });

    const payment = await prisma.$transaction(async (tx) => {
      const created = await tx.payment.create({
        data: {
          payerId: req.user.id,
          payeeId: req.body.payeeId,
          contractId: req.body.contractId || null,
          milestoneId: req.body.milestoneId || null,
          trialTaskId: req.body.trialTaskId || null,
          bountyId: req.body.bountyId || null,
          purpose: req.body.purpose,
          amount: req.body.amount,
          currency: req.body.currency,
          razorpayOrderId: order.id,
          status: 'PENDING',
        },
      });
      await tx.transaction.create({
        data: {
          paymentId: created.id,
          eventType: 'ORDER_CREATED',
          amount: req.body.amount,
          currency: req.body.currency,
          externalRef: order.id,
        },
      });
      return created;
    });

    return sendSuccess(res, {
      statusCode: 201,
      message: 'Payment order created',
      data: {
        payment,
        razorpayOrderId: order.id,
        razorpayKeyId: env.RAZORPAY_KEY_ID,
        amount: amountInPaise,
        currency: req.body.currency,
      },
    });
  })
);

router.post(
  '/verify',
  authenticate,
  validate(verifyPaymentSchema),
  asyncHandler(async (req, res) => {
    if (!env.RAZORPAY_KEY_SECRET) {
      throw new ApiError(503, 'Razorpay secret is not configured on server');
    }

    const expectedSignature = crypto
      .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update(`${req.body.razorpay_order_id}|${req.body.razorpay_payment_id}`)
      .digest('hex');

    if (expectedSignature !== req.body.razorpay_signature) {
      throw new ApiError(400, 'Invalid Razorpay payment signature');
    }

    const existing = await prisma.payment.findUnique({ where: { id: req.body.paymentId } });
    if (!existing || existing.razorpayOrderId !== req.body.razorpay_order_id) {
      throw new ApiError(404, 'Matching payment order not found');
    }
    if (existing.payerId !== req.user.id && req.user.role !== 'ADMIN') {
      throw new ApiError(403, 'Not authorized to verify this payment');
    }

    const updated = await prisma.$transaction(async (tx) => {
      const paid = await tx.payment.update({
        where: { id: existing.id },
        data: {
          razorpayPaymentId: req.body.razorpay_payment_id,
          razorpaySignature: req.body.razorpay_signature,
          status: 'PAID',
          paidAt: new Date(),
        },
      });
      await tx.transaction.create({
        data: {
          paymentId: existing.id,
          eventType: 'PAYMENT_CAPTURED',
          amount: existing.amount,
          currency: existing.currency,
          externalRef: req.body.razorpay_payment_id,
        },
      });
      await tx.invoice.upsert({
        where: { paymentId: existing.id },
        update: {},
        create: {
          paymentId: existing.id,
          invoiceNumber: `INV-${Date.now()}-${existing.id.slice(0, 6).toUpperCase()}`,
          subtotal: existing.amount,
          taxAmount: 0,
          totalAmount: existing.amount,
        },
      });
      return paid;
    });

    return sendSuccess(res, { message: 'Payment verified successfully', data: updated });
  })
);

// Raw-body Razorpay webhook verification
router.post(
  '/webhook',
  asyncHandler(async (req, res) => {
    const signature = req.headers['x-razorpay-signature'];
    if (!env.RAZORPAY_WEBHOOK_SECRET || !signature || !req.rawBody) {
      throw new ApiError(400, 'Webhook signature or secret missing');
    }

    const expected = crypto
      .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
      .update(req.rawBody)
      .digest('hex');

    if (expected !== signature) {
      throw new ApiError(400, 'Invalid webhook signature');
    }

    const event = req.body?.event;
    const entity = req.body?.payload?.payment?.entity;
    if (entity?.order_id) {
      const payment = await prisma.payment.findUnique({ where: { razorpayOrderId: entity.order_id } });
      if (payment) {
        await prisma.transaction.create({
          data: {
            paymentId: payment.id,
            eventType: 'WEBHOOK_EVENT',
            amount: payment.amount,
            currency: payment.currency,
            externalRef: entity.id || null,
            payload: { event },
          },
        });
      }
    }

    return sendSuccess(res, { message: 'Webhook processed', data: { received: true } });
  })
);

module.exports = router;
