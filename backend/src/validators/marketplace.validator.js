const { z } = require('zod');

const createProjectSchema = z
  .object({
    categoryId: z.string().uuid('Valid categoryId is required'),
    title: z.string().trim().min(5, 'Title must be at least 5 characters').max(200),
    description: z.string().trim().min(20, 'Description must be at least 20 characters').max(10000),
    budgetMin: z.coerce.number().positive(),
    budgetMax: z.coerce.number().positive(),
    currency: z.string().trim().max(10).default('INR'),
    deadline: z.string().datetime().optional().nullable(),
    skillIds: z.array(z.string().uuid()).max(20).default([]),
    status: z.enum(['DRAFT', 'OPEN']).default('OPEN'),
  })
  .refine((data) => data.budgetMax >= data.budgetMin, {
    message: 'budgetMax must be greater than or equal to budgetMin',
    path: ['budgetMax'],
  });

const updateProjectSchema = z.object({
  categoryId: z.string().uuid().optional(),
  title: z.string().trim().min(5).max(200).optional(),
  description: z.string().trim().min(20).max(10000).optional(),
  budgetMin: z.coerce.number().positive().optional(),
  budgetMax: z.coerce.number().positive().optional(),
  deadline: z.string().datetime().optional().nullable(),
  status: z.enum(['DRAFT', 'OPEN', 'CANCELLED', 'ARCHIVED']).optional(),
  skillIds: z.array(z.string().uuid()).max(20).optional(),
});

const createProposalSchema = z.object({
  projectId: z.string().uuid(),
  coverLetter: z.string().trim().min(20, 'Cover letter must be at least 20 characters').max(5000),
  proposedAmount: z.coerce.number().positive(),
  estimatedDays: z.coerce.number().int().min(1).max(365),
});

const updateProposalStatusSchema = z.object({
  status: z.enum(['SHORTLISTED', 'REJECTED', 'WITHDRAWN']),
});

const createMilestoneSchema = z.object({
  title: z.string().trim().min(3).max(200),
  description: z.string().trim().min(10).max(3000),
  amount: z.coerce.number().positive(),
  dueDate: z.string().datetime(),
  sortOrder: z.coerce.number().int().min(1).default(1),
});

const submitMilestoneSchema = z.object({
  submissionNote: z.string().trim().min(5).max(3000),
  submissionUrl: z.string().trim().url().optional().or(z.literal('')),
});

const revisionMilestoneSchema = z.object({
  revisionNote: z.string().trim().min(5).max(2000),
});

const updateContractWorkspaceSchema = z.object({
  meetingUrl: z.string().trim().url().optional().or(z.literal('')),
  sharedNotes: z.string().max(15000).optional(),
});

const createReviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().min(5).max(2000),
});

module.exports = {
  createProjectSchema,
  updateProjectSchema,
  createProposalSchema,
  updateProposalStatusSchema,
  createMilestoneSchema,
  submitMilestoneSchema,
  revisionMilestoneSchema,
  updateContractWorkspaceSchema,
  createReviewSchema,
};
