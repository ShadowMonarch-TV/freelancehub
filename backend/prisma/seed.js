const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

const categories = [
  { name: 'Web Development', slug: 'web-development', icon: 'code' },
  { name: 'Mobile Development', slug: 'mobile-development', icon: 'smartphone' },
  { name: 'UI/UX Design', slug: 'ui-ux-design', icon: 'palette' },
  { name: 'Backend & APIs', slug: 'backend-apis', icon: 'dns' },
  { name: 'DevOps & Cloud', slug: 'devops-cloud', icon: 'cloud' },
  { name: 'QA & Testing', slug: 'qa-testing', icon: 'verified' },
  { name: 'Technical Writing', slug: 'technical-writing', icon: 'article' },
  { name: 'Database Engineering', slug: 'database-engineering', icon: 'storage' },
];

const skills = [
  'Angular', 'TypeScript', 'Node.js', 'Express.js', 'PostgreSQL',
  'Prisma', 'Docker', 'Tailwind CSS', 'REST APIs', 'Socket.IO',
  'GitHub Actions', 'Jest', 'Figma', 'Redis', 'Linux', 'AWS',
];

const achievements = [
  { code: 'FIRST_CONTRACT', name: 'First Contract', description: 'Completed your first FreelanceHub contract.', points: 25 },
  { code: 'ARENA_WINNER', name: 'Arena Champion', description: 'Placed 1st in a Talent Arena competition.', points: 100 },
  { code: 'BOUNTY_HUNTER', name: 'Bounty Hunter', description: 'Completed 5 paid bounty tasks.', points: 60 },
  { code: 'TRIAL_PRO', name: 'Trial Pro', description: 'Passed a paid Try Before Hire trial task.', points: 30 },
  { code: 'LEARNER', name: 'Skill Builder', description: 'Completed a FreelanceHub learning course.', points: 40 },
];

async function main() {
  for (const cat of categories) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: {},
      create: cat,
    });
  }

  for (const name of skills) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    await prisma.skill.upsert({
      where: { slug },
      update: {},
      create: { name, slug },
    });
  }

  for (const ach of achievements) {
    await prisma.achievement.upsert({
      where: { code: ach.code },
      update: {},
      create: ach,
    });
  }

  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@freelancehub.local';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';
  const existingAdmin = await prisma.user.findUnique({ where: { email: adminEmail } });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await prisma.user.create({
      data: {
        email: adminEmail,
        passwordHash,
        firstName: 'Platform',
        lastName: 'Admin',
        role: 'ADMIN',
        isEmailVerified: true,
        referralCode: 'ADMIN-001',
      },
    });
  }

  await prisma.platformSetting.upsert({
    where: { key: 'platform_info' },
    update: {},
    create: {
      key: 'platform_info',
      value: { name: 'FreelanceHub', tagline: 'Where Skills Become Opportunities', aiFree: true },
      description: 'Core platform metadata and AI-free guarantee.',
    },
  });

  console.log('Seed completed: categories, skills, achievements, platform settings, admin user.');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
