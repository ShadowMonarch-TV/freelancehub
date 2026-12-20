const express = require('express');
const { z } = require('zod');
const prisma = require('../prisma/client');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middleware/validate');
const { authenticate } = require('../middleware/auth');
const ApiError = require('../utils/ApiError');
const { sendSuccess } = require('../utils/ApiResponse');

const router = express.Router();

const sendMessageSchema = z.object({
  content: z.string().trim().min(1).max(5000),
  attachmentUrl: z.string().trim().url().optional().or(z.literal('')),
  attachmentName: z.string().trim().max(255).optional(),
});

const createTaskSchema = z.object({
  contractId: z.string().uuid(),
  title: z.string().trim().min(2).max(180),
  description: z.string().trim().max(2000).optional(),
  assigneeId: z.string().uuid().optional().nullable(),
  dueDate: z.string().datetime().optional().nullable(),
});

const updateTaskStatusSchema = z.object({
  status: z.enum(['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE']),
});

// Conversations
router.get(
  '/conversations',
  authenticate,
  asyncHandler(async (req, res) => {
    const conversations = await prisma.conversation.findMany({
      where: { participants: { some: { userId: req.user.id } } },
      orderBy: { updatedAt: 'desc' },
      include: {
        participants: {
          include: { user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true, role: true } } },
        },
        messages: { take: 1, orderBy: { createdAt: 'desc' } },
      },
    });
    return sendSuccess(res, { message: 'Conversations retrieved', data: conversations });
  })
);

router.get(
  '/conversations/:id/messages',
  authenticate,
  asyncHandler(async (req, res) => {
    const member = await prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId: req.params.id, userId: req.user.id } },
    });
    if (!member) throw new ApiError(403, 'You are not a participant in this conversation');

    const messages = await prisma.message.findMany({
      where: { conversationId: req.params.id },
      orderBy: { createdAt: 'asc' },
      include: { sender: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
    });
    return sendSuccess(res, { message: 'Messages retrieved', data: messages });
  })
);

router.post(
  '/conversations/:id/messages',
  authenticate,
  validate(sendMessageSchema),
  asyncHandler(async (req, res) => {
    const member = await prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId: req.params.id, userId: req.user.id } },
    });
    if (!member) throw new ApiError(403, 'You are not a participant in this conversation');

    const message = await prisma.message.create({
      data: {
        conversationId: req.params.id,
        senderId: req.user.id,
        content: req.body.content,
        attachmentUrl: req.body.attachmentUrl || null,
        attachmentName: req.body.attachmentName || null,
      },
      include: { sender: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } } },
    });

    await prisma.conversation.update({ where: { id: req.params.id }, data: { updatedAt: new Date() } });

    const io = req.app.get('io');
    if (io) {
      io.to(`conversation:${req.params.id}`).emit('message:new', message);
    }

    return sendSuccess(res, { statusCode: 201, message: 'Message sent', data: message });
  })
);

// Collaboration tasks
router.get(
  '/contracts/:contractId/tasks',
  authenticate,
  asyncHandler(async (req, res) => {
    const tasks = await prisma.collaborationTask.findMany({
      where: { contractId: req.params.contractId },
      orderBy: { createdAt: 'desc' },
      include: { assignee: { select: { id: true, firstName: true, lastName: true } } },
    });
    return sendSuccess(res, { message: 'Workspace tasks retrieved', data: tasks });
  })
);

router.post(
  '/tasks',
  authenticate,
  validate(createTaskSchema),
  asyncHandler(async (req, res) => {
    const task = await prisma.collaborationTask.create({
      data: {
        contractId: req.body.contractId,
        title: req.body.title,
        description: req.body.description || null,
        assigneeId: req.body.assigneeId || null,
        dueDate: req.body.dueDate ? new Date(req.body.dueDate) : null,
      },
    });
    return sendSuccess(res, { statusCode: 201, message: 'Task created', data: task });
  })
);

router.patch(
  '/tasks/:taskId',
  authenticate,
  validate(updateTaskStatusSchema),
  asyncHandler(async (req, res) => {
    const task = await prisma.collaborationTask.update({
      where: { id: req.params.taskId },
      data: { status: req.body.status },
    });
    return sendSuccess(res, { message: 'Task status updated', data: task });
  })
);

// Notifications
router.get(
  '/notifications',
  authenticate,
  asyncHandler(async (req, res) => {
    const [items, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId: req.user.id },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.notification.count({ where: { userId: req.user.id, isRead: false } }),
    ]);
    return sendSuccess(res, { message: 'Notifications retrieved', data: { items, unreadCount } });
  })
);

router.patch(
  '/notifications/:id/read',
  authenticate,
  asyncHandler(async (req, res) => {
    const updated = await prisma.notification.updateMany({
      where: { id: req.params.id, userId: req.user.id },
      data: { isRead: true, readAt: new Date() },
    });
    return sendSuccess(res, { message: 'Notification marked as read', data: updated });
  })
);

module.exports = router;
