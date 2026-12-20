const { z } = require('zod');

const updateFreelancerProfileSchema = z.object({
  headline: z.string().trim().max(200).optional(),
  bio: z.string().trim().max(3000).optional(),
  hourlyRate: z.coerce.number().min(0).max(1000000).optional(),
  yearsExperience: z.coerce.number().int().min(0).max(60).optional(),
  githubUrl: z.string().trim().url().optional().or(z.literal('')),
  linkedinUrl: z.string().trim().url().optional().or(z.literal('')),
  portfolioUrl: z.string().trim().url().optional().or(z.literal('')),
});

const updateClientProfileSchema = z.object({
  companyName: z.string().trim().max(150).optional(),
  website: z.string().trim().url().optional().or(z.literal('')),
  industry: z.string().trim().max(100).optional(),
  bio: z.string().trim().max(2000).optional(),
});

const setFreelancerSkillsSchema = z.object({
  skills: z
    .array(
      z.object({
        skillId: z.string().uuid(),
        proficiency: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'EXPERT']).default('INTERMEDIATE'),
        yearsUsed: z.coerce.number().int().min(0).max(50).default(0),
      })
    )
    .max(30),
});

const updateAvailabilitySchema = z.object({
  status: z.enum(['AVAILABLE', 'PARTIALLY_AVAILABLE', 'BUSY', 'NOT_AVAILABLE']),
  hoursPerWeek: z.coerce.number().int().min(0).max(80).default(30),
  availableFrom: z.string().datetime().optional().nullable(),
  note: z.string().trim().max(255).optional().nullable(),
});

const createPortfolioItemSchema = z.object({
  title: z.string().trim().min(2).max(150),
  description: z.string().trim().min(10).max(2000),
  imageUrl: z.string().trim().url().optional().or(z.literal('')),
  projectUrl: z.string().trim().url().optional().or(z.literal('')),
  repoUrl: z.string().trim().url().optional().or(z.literal('')),
  techStack: z.array(z.string().trim().max(50)).max(20).default([]),
});

module.exports = {
  updateFreelancerProfileSchema,
  updateClientProfileSchema,
  setFreelancerSkillsSchema,
  updateAvailabilitySchema,
  createPortfolioItemSchema,
};
