// Idempotent demo data seeder for FreelanceHub (100% AI-Free sample content)
const bcrypt = require('bcryptjs');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('Demo@12345', 12);

  // Lookup existing categories & skills
  const categories = await prisma.category.findMany();
  const skills = await prisma.skill.findMany();
  const catBySlug = Object.fromEntries(categories.map((c) => [c.slug, c]));
  const skillBySlug = Object.fromEntries(skills.map((s) => [s.slug, s]));

  const fallbackCat = categories[0];
  const getCat = (slug) => catBySlug[slug] || fallbackCat;

  // 1. Demo Clients
  const clientUsers = [
    {
      email: 'arjun.client@freelancehub.demo',
      firstName: 'Arjun',
      lastName: 'Mehta',
      referralCode: 'ARJU-DEMO1',
      companyName: 'NovaStack Technologies',
      industry: 'SaaS',
      bio: 'Product engineering team building workflow tools for distributed teams.',
    },
    {
      email: 'priya.client@freelancehub.demo',
      firstName: 'Priya',
      lastName: 'Nair',
      referralCode: 'PRIY-DEMO1',
      companyName: 'Coastal Commerce',
      industry: 'E-Commerce',
      bio: 'Modern storefront and inventory automation platform.',
    },
  ];

  const clientProfiles = [];
  for (const c of clientUsers) {
    let user = await prisma.user.findUnique({
      where: { email: c.email },
      include: { clientProfile: true },
    });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: c.email,
          passwordHash,
          firstName: c.firstName,
          lastName: c.lastName,
          role: 'CLIENT',
          isEmailVerified: true,
          referralCode: c.referralCode,
          country: 'India',
          clientProfile: {
            create: {
              companyName: c.companyName,
              industry: c.industry,
              bio: c.bio,
              avgRating: 4.8,
              reviewCount: 4,
            },
          },
        },
        include: { clientProfile: true },
      });
    }
    clientProfiles.push({ user, profile: user.clientProfile });
  }

  // 2. Demo Freelancers (+ Passports + Availability + Skills)
  const freelancerDefs = [
    {
      email: 'karthik.dev@freelancehub.demo',
      firstName: 'Karthik',
      lastName: 'Rao',
      referralCode: 'KART-DEMO1',
      slug: 'karthik-rao-demo',
      headline: 'Full-Stack Angular & Node.js Engineer',
      bio: 'Specialized in scalable REST APIs, PostgreSQL schema design, and clean Angular dashboards.',
      hourlyRate: 1400,
      yearsExperience: 5,
      completedContracts: 14,
      avgRating: 4.9,
      reviewCount: 12,
      reputationScore: 215,
      skillSlugs: ['angular', 'typescript', 'node-js', 'postgresql', 'prisma'],
    },
    {
      email: 'meera.ux@freelancehub.demo',
      firstName: 'Meera',
      lastName: 'Sharma',
      referralCode: 'MEER-DEMO1',
      slug: 'meera-sharma-demo',
      headline: 'Product Designer & Design Systems Lead',
      bio: 'Crafting accessible, responsive SaaS interfaces in Figma and Tailwind CSS.',
      hourlyRate: 1200,
      yearsExperience: 4,
      completedContracts: 11,
      avgRating: 4.8,
      reviewCount: 9,
      reputationScore: 188,
      skillSlugs: ['figma', 'tailwind-css', 'angular', 'typescript'],
    },
    {
      email: 'rohan.devops@freelancehub.demo',
      firstName: 'Rohan',
      lastName: 'Verma',
      referralCode: 'ROHA-DEMO1',
      slug: 'rohan-verma-demo',
      headline: 'DevOps, Docker & CI/CD Specialist',
      bio: 'Helping teams ship reliably with Docker, GitHub Actions, Linux, and Prometheus monitoring.',
      hourlyRate: 1600,
      yearsExperience: 6,
      completedContracts: 18,
      avgRating: 4.9,
      reviewCount: 15,
      reputationScore: 232,
      skillSlugs: ['docker', 'github-actions', 'linux', 'aws', 'postgresql'],
    },
  ];

  const freelancerProfiles = [];
  for (const f of freelancerDefs) {
    let user = await prisma.user.findUnique({
      where: { email: f.email },
      include: { freelancerProfile: { include: { passport: true } } },
    });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: f.email,
          passwordHash,
          firstName: f.firstName,
          lastName: f.lastName,
          role: 'FREELANCER',
          isEmailVerified: true,
          referralCode: f.referralCode,
          country: 'India',
          freelancerProfile: {
            create: {
              headline: f.headline,
              bio: f.bio,
              hourlyRate: f.hourlyRate,
              yearsExperience: f.yearsExperience,
              completedContracts: f.completedContracts,
              avgRating: f.avgRating,
              reviewCount: f.reviewCount,
              reputationScore: f.reputationScore,
              availability: { create: { status: 'AVAILABLE', hoursPerWeek: 30 } },
              passport: {
                create: {
                  slug: f.slug,
                  isPublic: true,
                  qrPayload: `/passport/${f.slug}`,
                  customBio: f.bio,
                },
              },
            },
          },
        },
        include: { freelancerProfile: { include: { passport: true } } },
      });

      const skillData = f.skillSlugs
        .map((s) => skillBySlug[s])
        .filter(Boolean)
        .map((skill) => ({
          freelancerId: user.freelancerProfile.id,
          skillId: skill.id,
          proficiency: 'ADVANCED',
          yearsUsed: 3,
        }));
      if (skillData.length) {
        await prisma.freelancerSkill.createMany({ data: skillData, skipDuplicates: true });
      }
    }
    freelancerProfiles.push({ user, profile: user.freelancerProfile });
  }

  // 3. Projects
  const projectDefs = [
    {
      slug: 'angular-19-analytics-dashboard-demo',
      clientIdx: 0,
      catSlug: 'web-development',
      title: 'Build Responsive Angular 19 Analytics Dashboard',
      description: 'Need a clean, accessible Angular dashboard consuming REST APIs with server-side pagination, search filters, dark/light theme support, and reusable table components.',
      budgetMin: 25000,
      budgetMax: 45000,
    },
    {
      slug: 'postgresql-schema-optimization-demo',
      clientIdx: 0,
      catSlug: 'database-engineering',
      title: 'PostgreSQL Query Tuning & Index Review',
      description: 'Review slow reporting queries on a 12-table PostgreSQL schema, recommend composite indexes, and document safe Prisma migrations with before/after benchmarks.',
      budgetMin: 12000,
      budgetMax: 22000,
    },
    {
      slug: 'ecommerce-ui-design-system-demo',
      clientIdx: 1,
      catSlug: 'ui-ux-design',
      title: 'Design System & Checkout Flow in Figma',
      description: 'Create a reusable Figma component library (buttons, cards, forms, modals) and responsive mobile/desktop checkout screens for our e-commerce storefront.',
      budgetMin: 18000,
      budgetMax: 32000,
    },
    {
      slug: 'docker-github-actions-pipeline-demo',
      clientIdx: 1,
      catSlug: 'devops-cloud',
      title: 'Dockerize Node API & Configure GitHub Actions CI',
      description: 'Set up multi-stage Dockerfiles, health checks, automated Jest test runs in GitHub Actions, and Prometheus/Grafana scrape configuration.',
      budgetMin: 15000,
      budgetMax: 28000,
    },
  ];

  for (const p of projectDefs) {
    await prisma.project.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        clientId: clientProfiles[p.clientIdx].profile.id,
        categoryId: getCat(p.catSlug).id,
        title: p.title,
        slug: p.slug,
        description: p.description,
        budgetMin: p.budgetMin,
        budgetMax: p.budgetMax,
        currency: 'INR',
        status: 'OPEN',
        deadline: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });
  }

  // 4. Talent Arena Challenges
  const challengeDefs = [
    {
      slug: 'rest-api-security-audit-challenge-demo',
      catSlug: 'backend-apis',
      title: 'REST API Security & RBAC Design Challenge',
      description: 'Design and implement a clean Express middleware suite covering JWT validation, role-based access control, rate limiting, and Zod request validation.',
      rules: 'Open to all registered freelancers. Zero AI-generated submissions allowed. Evaluated manually on code clarity, security coverage, and test cases.',
      prizePool: 25000,
    },
    {
      slug: 'responsive-dashboard-ui-sprint-demo',
      catSlug: 'ui-ux-design',
      title: 'Accessible SaaS Dashboard UI Sprint',
      description: 'Build a responsive dashboard layout supporting light and dark themes with keyboard navigation, empty states, and clear data hierarchy.',
      rules: 'Submit a live demo URL and public GitHub repository. Judged manually on accessibility, visual consistency, and responsiveness.',
      prizePool: 18000,
    },
  ];

  for (const ch of challengeDefs) {
    await prisma.challenge.upsert({
      where: { slug: ch.slug },
      update: {},
      create: {
        categoryId: getCat(ch.catSlug).id,
        title: ch.title,
        slug: ch.slug,
        description: ch.description,
        rules: ch.rules,
        prizePool: ch.prizePool,
        registrationDeadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        submissionDeadline: new Date(Date.now() + 28 * 24 * 60 * 60 * 1000),
        status: 'OPEN',
      },
    });
  }

  // 5. Bounty Tasks
  const existingBounties = await prisma.bountyTask.count();
  if (existingBounties === 0) {
    await prisma.bountyTask.createMany({
      data: [
        {
          clientId: clientProfiles[0].profile.id,
          title: 'Fix Responsive Navbar Wrapping on Mobile',
          description: 'Resolve horizontal overflow and wrapping glitches at 375px viewport width while keeping desktop layout unchanged.',
          rewardAmount: 2500,
          currency: 'INR',
          deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
          status: 'OPEN',
        },
        {
          clientId: clientProfiles[1].profile.id,
          title: 'Write Supertest Cases for Pagination Edge Cases',
          description: 'Add automated Jest + Supertest integration tests covering negative page numbers, limit capping at 100, and empty search results.',
          rewardAmount: 3500,
          currency: 'INR',
          deadline: new Date(Date.now() + 12 * 24 * 60 * 60 * 1000),
          status: 'OPEN',
        },
        {
          clientId: clientProfiles[0].profile.id,
          title: 'Create Docker Compose Healthcheck Docs',
          description: 'Document local startup, PostgreSQL readiness health checks, and common Windows troubleshooting steps in Markdown.',
          rewardAmount: 1800,
          currency: 'INR',
          deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          status: 'OPEN',
        },
      ],
    });
  }

  // 6. Skill Exchanges
  const existingExchanges = await prisma.skillExchange.count();
  if (existingExchanges === 0) {
    await prisma.skillExchange.createMany({
      data: [
        {
          ownerId: freelancerProfiles[0].user.id,
          title: 'Angular Code Review for Figma UX Feedback',
          offeredSkill: 'Angular / TypeScript',
          wantedSkill: 'UI/UX Figma Critique',
          description: 'Happy to do a thorough 2-hour Angular architecture & performance review in exchange for UX feedback on my portfolio site.',
          status: 'OPEN',
        },
        {
          ownerId: freelancerProfiles[1].user.id,
          title: 'Design System Polish for Docker CI Setup',
          offeredSkill: 'Figma Design Systems',
          wantedSkill: 'Docker & GitHub Actions',
          description: 'I can clean up your component tokens and dark-mode palette in exchange for help containerizing a small static app.',
          status: 'OPEN',
        },
      ],
    });
  }

  // 7. Public Project Showcase
  const existingShowcase = await prisma.showcaseProject.count();
  if (existingShowcase === 0) {
    await prisma.showcaseProject.createMany({
      data: [
        {
          freelancerId: freelancerProfiles[0].profile.id,
          title: 'InvoiceFlow — Freelance Billing Tracker',
          description: 'Clean full-stack invoice and milestone tracker built with Angular, Express, Prisma, and PostgreSQL with CSV export.',
          techStack: ['Angular', 'Node.js', 'Express.js', 'PostgreSQL', 'Prisma'],
          githubUrl: 'https://github.com/ShadowMonarch-TV/freelancehub',
          liveDemoUrl: 'https://freelancehub-orcin.vercel.app',
          likeCount: 14,
        },
        {
          freelancerId: freelancerProfiles[1].profile.id,
          title: 'SlateUI — Accessible SaaS Component Kit',
          description: 'Light and dark theme token library designed for WCAG AA contrast and rapid SaaS prototyping.',
          techStack: ['Figma', 'Tailwind CSS', 'TypeScript'],
          likeCount: 19,
        },
        {
          freelancerId: freelancerProfiles[2].profile.id,
          title: 'MetricsStack — Express + Prometheus Starter',
          description: 'Zero-dependency Prometheus exporter with pre-built Grafana dashboards for Node.js REST APIs.',
          techStack: ['Node.js', 'Docker', 'Prometheus', 'Grafana'],
          likeCount: 23,
        },
      ],
    });
  }

  // 8. Community Posts
  const existingPosts = await prisma.communityPost.count();
  if (existingPosts === 0) {
    await prisma.communityPost.createMany({
      data: [
        {
          authorId: freelancerProfiles[0].user.id,
          categoryId: getCat('web-development').id,
          title: 'Checklist for Writing Clear Project Milestones',
          content: 'Breaking a project into small, testable milestones avoids scope creep and helps both clients and freelancers track real progress transparently.',
          likeCount: 11,
          isPinned: true,
        },
        {
          authorId: freelancerProfiles[2].user.id,
          categoryId: getCat('devops-cloud').id,
          title: 'Keeping Prisma Migrations Safe on Render PostgreSQL',
          content: 'Always run prisma validate locally, keep secrets strictly in environment variables, and use Internal Database URLs for same-region backend deployments.',
          likeCount: 17,
        },
        {
          authorId: freelancerProfiles[1].user.id,
          categoryId: getCat('ui-ux-design').id,
          title: 'Why Dark & Light Mode Tokens Save Hours Later',
          content: 'Defining CSS custom properties early keeps components consistent and makes contrast audits straightforward across every dashboard page.',
          likeCount: 9,
        },
      ],
    });
  }

  // 9. Learning Courses
  const courseDefs = [
    {
      slug: 'prisma-postgresql-foundations-demo',
      catSlug: 'database-engineering',
      title: 'Prisma & PostgreSQL Foundations',
      description: 'Learn relational modeling, foreign keys, composite indexes, safe migrations, and transactions using Prisma ORM with PostgreSQL.',
      level: 'BEGINNER',
      durationHours: 6,
      modules: [
        { title: 'Schema Modeling & Enums', content: 'Define clean UUID models, timestamps, and relations in schema.prisma.' },
        { title: 'Indexes & Query Performance', content: 'Use composite indexes and pagination to keep APIs fast as tables grow.' },
      ],
    },
    {
      slug: 'secure-express-rest-apis-demo',
      catSlug: 'backend-apis',
      title: 'Building Secure Express REST APIs',
      description: 'Implement JWT authentication, refresh token rotation, RBAC authorization, Helmet, CORS allowlists, rate limiting, and Zod validation.',
      level: 'INTERMEDIATE',
      durationHours: 8,
      modules: [
        { title: 'Authentication & RBAC', content: 'Hash passwords with bcrypt and enforce role checks on every protected route.' },
        { title: 'Validation & Error Envelopes', content: 'Return predictable JSON errors without leaking stack traces in production.' },
      ],
    },
    {
      slug: 'angular-19-standalone-apps-demo',
      catSlug: 'web-development',
      title: 'Modern Angular 19 Standalone Architecture',
      description: 'Structure lazy-loaded standalone routes, signals, reactive forms, interceptors, and Karma/Jasmine unit tests.',
      level: 'INTERMEDIATE',
      durationHours: 7,
      modules: [
        { title: 'Lazy Standalone Routes', content: 'Split feature screens into lean chunks for faster initial load times.' },
        { title: 'Reactive Forms & Guards', content: 'Validate user input clearly and protect authenticated routes cleanly.' },
      ],
    },
  ];

  for (const c of courseDefs) {
    const existing = await prisma.learningCourse.findUnique({ where: { slug: c.slug } });
    if (!existing) {
      await prisma.learningCourse.create({
        data: {
          categoryId: getCat(c.catSlug).id,
          title: c.title,
          slug: c.slug,
          description: c.description,
          level: c.level,
          durationHours: c.durationHours,
          isPublished: true,
          modules: {
            create: c.modules.map((m, i) => ({
              title: m.title,
              content: m.content,
              sortOrder: i + 1,
            })),
          },
        },
      });
    }
  }

  console.log('DEMO_SEED_COMPLETE');
}

main()
  .catch((err) => {
    console.error('DEMO_SEED_FAILED:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
