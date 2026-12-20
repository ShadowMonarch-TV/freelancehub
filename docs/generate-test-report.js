const path = require('path');
const ExcelJS = require(path.join(__dirname, '..', 'backend', 'node_modules', 'exceljs'));

const outputPath = path.join(__dirname, 'FreelanceHub_Test_Report_and_Changelog.xlsx');

const testRows = [
  // White Box Testing
  ['White Box — Utils', 'Rule-Based Scoring', 'WB-01', 'Default Empty Score', 'Verify empty input yields 0 score and zeroed breakdown.', 'Call computeReputationScore({})', '2026-12-20 16:49:00 +05:30', 'total=0, all breakdown fields=0', 'total=0, all breakdown fields=0', 'PASS', '100% coverage on utils/scoring.js'],
  ['White Box — Utils', 'Boundary Clamping (Upper)', 'WB-02', 'Upper Cap Enforcement', 'Verify rating capped at 5, contracts at 100 pts, onTime at 1.', 'Call computeReputationScore({avgRating:99, completedContracts:100, onTimeMilestoneRate:5})', '2026-12-20 16:49:00 +05:30', 'rating=100, contract=100, onTime=50, total=250', 'rating=100, contract=100, onTime=50, total=250', 'PASS', 'Deterministic zero-AI formula'],
  ['White Box — Utils', 'Boundary Clamping (Lower)', 'WB-03', 'Negative Inputs & Dispute Floor', 'Verify negative metrics clamp to 0 and penalty floors total at 0.', 'Call computeReputationScore with negative values & resolvedDisputesAgainst=10', '2026-12-20 16:49:00 +05:30', 'total=0, disputePenalty=200', 'total=0, disputePenalty=200', 'PASS', 'Floor condition verified'],
  ['White Box — Utils', 'Pagination Boundaries', 'WB-04', 'Clamp Page & Cap Limit', 'Verify negative page clamps to 1 and limit caps at 100.', 'Call parsePagination({page:"-5", limit:"999", sortOrder:"asc", sortBy:"budgetMin"})', '2026-12-20 16:49:00 +05:30', 'page=1, limit=100, skip=0, sortBy=budgetMin, sortOrder=asc', 'Matched expected object', 'PASS', 'Prevents oversized DB queries'],
  ['White Box — Utils', 'Pagination Defaults', 'WB-05', 'Invalid Query Fallback', 'Verify non-numeric page/limit/sortOrder fall back safely.', 'Call parsePagination({page:"abc", limit:"0", sortOrder:"invalid"})', '2026-12-20 16:49:00 +05:30', 'page=1, limit=20, skip=0, sortBy=createdAt, sortOrder=desc', 'Matched expected object', 'PASS', 'Safe defaults'],
  ['White Box — Utils', 'Pagination Metadata', 'WB-06', 'buildMeta Calculation', 'Verify totalPages for zero and partial pages.', 'Call buildMeta(1,20,0) and buildMeta(2,10,25)', '2026-12-20 16:49:00 +05:30', 'totalPages=1 and totalPages=3', 'totalPages=1 and totalPages=3', 'PASS', 'Accurate meta envelope'],
  ['White Box — Crypto', 'Token Hashing', 'WB-07', 'SHA-256 Deterministic Hash', 'Verify hashToken returns consistent 64-char hex digest.', 'Call hashToken("sample-secret-token") twice', '2026-12-20 16:49:00 +05:30', 'Identical 64-char lowercase hex string', 'Matched expected SHA-256', 'PASS', 'Used for refresh/reset tokens'],
  ['White Box — Crypto', 'Random Token Entropy', 'WB-08', 'Unique Random Token', 'Verify generateRandomToken(16) returns unique 32-char hex.', 'Call generateRandomToken(16) twice and compare', '2026-12-20 16:49:00 +05:30', 'Length 32, t1 !== t2', 'Length 32, unique', 'PASS', 'CSPRNG via crypto.randomBytes'],
  ['White Box — Crypto', 'Referral Code Format', 'WB-09', 'Referral Code Fallback', 'Verify special-char prefix falls back to FH-XXXXXX.', 'Call generateReferralCode("!!@@") and generateReferralCode("Arjun")', '2026-12-20 16:49:00 +05:30', 'Matches ^FH-[A-F0-9]{6}$ and ^ARJU-[A-F0-9]{6}$', 'Matched regexes', 'PASS', 'Unique constraint on users'],
  ['White Box — Crypto', 'Slug Normalization', 'WB-10', 'toSlug Formatting', 'Verify spaces, casing, punctuation normalize cleanly.', 'Call toSlug("  Build Angular + Node.js API!!  ")', '2026-12-20 16:49:00 +05:30', 'build-angular-nodejs-api', 'build-angular-nodejs-api', 'PASS', 'Used for URL slugs'],
  ['White Box — Core', 'Error Model', 'WB-11', 'ApiError Properties', 'Verify statusCode, message, errors, isOperational.', 'Instantiate new ApiError(422, "Unprocessable", [...])', '2026-12-20 16:49:00 +05:30', 'Instance of Error, statusCode=422, isOperational=true', 'Matched all properties', 'PASS', 'Centralized error handler ready'],
  ['White Box — Middleware', 'RBAC Authorization', 'WB-12', 'authorize() Branches', 'Verify 401 unauthenticated, 403 forbidden, allow valid role.', 'Invoke authorize("ADMIN","CLIENT") with missing/wrong/valid role', '2026-12-20 16:49:00 +05:30', '401, 403, then next() with no error', 'Matched all 3 branches', 'PASS', 'RBAC guard verified'],
  ['White Box — Middleware', 'Input Validation', 'WB-13', 'Zod validate() Middleware', 'Verify coercion on valid input and 400 with field errors on invalid.', 'Invoke validate(schema) with {age:"25"} and {age:"12"}', '2026-12-20 16:49:00 +05:30', 'Coerced age=25; invalid returns ApiError(400) field="age"', 'Matched both cases', 'PASS', '100% coverage on validate.js'],

  // Black Box E2E (Render PostgreSQL)
  ['Black Box — Auth E2E', 'Registration', 'BB-01', 'Register Valid Freelancer', 'Create user, profile, availability, passport, tokens.', 'POST /api/v1/auth/register with valid payload', '2026-12-20 16:51:00 +05:30', 'HTTP 201, tokens returned, passwordHash omitted', 'HTTP 201 (9922 ms) after DEF-01 fix', 'PASS', 'DEF-01 fixed: tx timeout raised to 15000 ms'],
  ['Black Box — Auth E2E', 'Duplicate Handling', 'BB-02', 'Duplicate Email Rejection', 'Reject registering an email that already exists.', 'POST /api/v1/auth/register with existing email', '2026-12-20 16:51:00 +05:30', 'HTTP 409 Conflict', 'HTTP 409 (260 ms)', 'PASS', 'Prevented duplicate account'],
  ['Black Box — Auth E2E', 'Negative Login', 'BB-03', 'Wrong Password Rejected', 'Ensure wrong password returns generic 401.', 'POST /api/v1/auth/login with wrong password', '2026-12-20 16:51:00 +05:30', 'HTTP 401 Invalid email or password', 'HTTP 401 (1690 ms)', 'PASS', 'No email enumeration'],
  ['Black Box — Auth E2E', 'Positive Login', 'BB-04', 'Valid Credentials Login', 'Authenticate registered user and return tokens.', 'POST /api/v1/auth/login with valid credentials', '2026-12-20 16:51:00 +05:30', 'HTTP 200 with access & refresh tokens', 'HTTP 200 (3436 ms)', 'PASS', 'Session issued'],
  ['Black Box — Auth E2E', 'Profile Retrieval', 'BB-05', 'GET /auth/me With JWT', 'Retrieve current user with freelancerProfile & passport.', 'GET /api/v1/auth/me with Bearer token', '2026-12-20 16:51:00 +05:30', 'HTTP 200 with profile & passport', 'HTTP 200 (3460 ms)', 'PASS', 'Auto-created passport present'],
  ['Black Box — RBAC', 'Privilege Escalation Block', 'BB-06', 'Freelancer Blocked From Admin', 'Ensure FREELANCER cannot read admin overview.', 'GET /api/v1/admin/overview with FREELANCER JWT', '2026-12-20 16:51:00 +05:30', 'HTTP 403 Forbidden', 'HTTP 403 (708 ms)', 'PASS', 'RBAC enforced'],
  ['Black Box — RBAC', 'Role Restriction', 'BB-07', 'Freelancer Blocked From Post Project', 'Ensure FREELANCER cannot create a client project.', 'POST /api/v1/projects with FREELANCER JWT', '2026-12-20 16:51:00 +05:30', 'HTTP 403 Forbidden', 'HTTP 403 (925 ms)', 'PASS', 'RBAC enforced'],
  ['Black Box — Auth E2E', 'Token Rotation', 'BB-08', 'Refresh Token Rotation', 'Exchange valid refreshToken for new pair.', 'POST /api/v1/auth/refresh with active refreshToken', '2026-12-20 16:51:00 +05:30', 'HTTP 200 with new access & refresh tokens', 'HTTP 200 (2322 ms)', 'PASS', 'Old token revoked atomically'],
  ['Black Box — Payments', 'Signature Guard', 'BB-09', 'Invalid Razorpay Signature', 'Reject forged payment verification signature.', 'POST /api/v1/payments/verify with fake signature', '2026-12-20 16:51:00 +05:30', 'HTTP 400 or 503 (never marks PAID)', 'HTTP 503 (keys unset)', 'PASS', 'Safe fail-closed behavior'],
  ['Black Box — Auth E2E', 'Revocation', 'BB-10', 'Logout Revokes Refresh Token', 'Logout invalidates token; reuse must fail.', 'POST /auth/logout then POST /auth/refresh', '2026-12-20 16:51:00 +05:30', 'Logout 200, reuse 401', 'Logout 200, reuse 401', 'PASS', 'QA user deleted in afterAll'],

  // Backend Monitoring & Unit
  ['Monitoring — Backend', 'Prometheus Metrics', 'MON-01', 'GET /metrics Exposition Format', 'Verify Prometheus gauges & HTTP counters returned.', 'GET /metrics after hitting a route', '2026-12-20 18:22:36 +05:30', '200 text/plain containing freelancehub_up 1 & counters', '200 text/plain with all metrics', 'PASS', 'Grafana dashboard JSON added'],

  // Frontend Karma/Jasmine Unit Tests
  ['Frontend — Unit', 'App Shell', 'FE-01', 'Create AppComponent', 'Verify root shell initializes cleanly.', 'ng test --watch=false --browsers=ChromeHeadless', '2026-12-20 18:44:23 +05:30', 'Component truthy', 'SUCCESS', 'PASS', 'Karma v6.4.4 / ChromeHeadless'],
  ['Frontend — Unit', 'Branding', 'FE-02', 'Navbar Brand Rendered', 'Verify FreelanceHub appears in navbar.', 'Render AppComponent and inspect .brand', '2026-12-20 18:44:23 +05:30', 'Contains FreelanceHub', 'SUCCESS', 'PASS', '0.278s total suite time'],
  ['Frontend — Unit', 'Policy Compliance', 'FE-03', 'AI-Free Footer Badge', 'Verify footer states 100% AI-Free Marketplace.', 'Render AppComponent and inspect footer', '2026-12-20 18:44:23 +05:30', 'Contains 100% AI-Free Marketplace', 'SUCCESS', 'PASS', 'Policy displayed globally'],
  ['Frontend — Unit', 'Auth State', 'FE-04', 'Starts Unauthenticated', 'Verify empty localStorage means logged out.', 'Instantiate AuthService with clear localStorage', '2026-12-20 18:44:23 +05:30', 'isAuthenticated=false, currentUser=null', 'SUCCESS', 'PASS', 'Clean initial state'],
  ['Frontend — Unit', 'Auth Login', 'FE-05', 'Persists Token & User on Login', 'Verify login stores JWT & updates signal.', 'Mock POST /auth/login and assert AuthService state', '2026-12-20 18:44:23 +05:30', 'isAuthenticated=true, token stored', 'SUCCESS', 'PASS', 'HttpTestingController verified'],
  ['Frontend — Unit', 'Auth Logout', 'FE-06', 'Clears Session on Logout', 'Verify logout calls API and removes storage keys.', 'Call auth.logout() and flush POST /auth/logout', '2026-12-20 18:44:23 +05:30', 'isAuthenticated=false, token=null', 'SUCCESS', 'PASS', 'Session cleared'],
  ['Frontend — Unit', 'Route Guard', 'FE-07', 'Guard Redirects Guest to Login', 'Unauthenticated access redirects to /auth/login.', 'Invoke authGuard with isAuthenticated=false', '2026-12-20 18:44:23 +05:30', 'UrlTree(/auth/login)', 'SUCCESS', 'PASS', 'Protected routes secured'],
  ['Frontend — Unit', 'Route Guard', 'FE-08', 'Guard Allows Authenticated User', 'Authenticated access returns true.', 'Invoke authGuard with isAuthenticated=true', '2026-12-20 18:44:23 +05:30', 'true', 'SUCCESS', 'PASS', 'Guard verified'],

  // Live Production Smoke Tests (Render + Vercel)
  ['Live Smoke — Prod', 'Vercel Frontend', 'SMK-01', 'Vercel Frontend Home', 'Verify live Angular app serves HTTP 200.', 'GET https://freelancehub-orcin.vercel.app', '2026-12-20 13:27:20 UTC', 'HTTP 200', 'HTTP 200', 'PASS', 'Live production UI'],
  ['Live Smoke — Prod', 'Render Backend', 'SMK-02', 'Render Health Check', 'Verify live API and Render DB connected.', 'GET /api/v1/health', '2026-12-20 13:27:21 UTC', 'HTTP 200', 'HTTP 200', 'PASS', 'aiFree=true, db=connected'],
  ['Live Smoke — Prod', 'Monitoring', 'SMK-03', 'Prometheus Metrics Live', 'Verify live /metrics endpoint reachable.', 'GET https://freelancehub-backend-4751.onrender.com/metrics', '2026-12-20 13:27:21 UTC', 'HTTP 200', 'HTTP 200', 'PASS', 'Ready for Prometheus scrape'],
  ['Live Smoke — Prod', 'Taxonomy', 'SMK-04', 'Categories Endpoint', 'Verify seeded categories served.', 'GET /api/v1/categories', '2026-12-20 13:27:22 UTC', 'HTTP 200', 'HTTP 200', 'PASS', '8 categories live'],
  ['Live Smoke — Prod', 'Taxonomy', 'SMK-05', 'Skills Endpoint', 'Verify seeded skills served.', 'GET /api/v1/skills', '2026-12-20 13:27:22 UTC', 'HTTP 200', 'HTTP 200', 'PASS', '16 skills live'],
  ['Live Smoke — Prod', 'Marketplace', 'SMK-06', 'Projects Listing', 'Verify paginated projects API.', 'GET /api/v1/projects?page=1&limit=10', '2026-12-20 13:27:22 UTC', 'HTTP 200', 'HTTP 200', 'PASS', 'Pagination meta active'],
  ['Live Smoke — Prod', 'Marketplace', 'SMK-07', 'Freelancers Listing', 'Verify paginated freelancers API.', 'GET /api/v1/freelancers?page=1&limit=10', '2026-12-20 13:27:23 UTC', 'HTTP 200', 'HTTP 200', 'PASS', 'Sorted by reputationScore'],
  ['Live Smoke — Prod', 'Talent Arena', 'SMK-08', 'Challenges Listing', 'Verify Talent Arena endpoint.', 'GET /api/v1/challenges', '2026-12-20 13:27:23 UTC', 'HTTP 200', 'HTTP 200', 'PASS', 'OK'],
  ['Live Smoke — Prod', 'Bounty Board', 'SMK-09', 'Bounties Listing', 'Verify Bounty Board endpoint.', 'GET /api/v1/bounties', '2026-12-20 13:27:23 UTC', 'HTTP 200', 'HTTP 200', 'PASS', 'OK'],
  ['Live Smoke — Prod', 'Skill Exchange', 'SMK-10', 'Skill Exchanges Listing', 'Verify Skill Exchange endpoint.', 'GET /api/v1/skill-exchanges', '2026-12-20 13:27:23 UTC', 'HTTP 200', 'HTTP 200', 'PASS', 'OK'],
  ['Live Smoke — Prod', 'Showcase', 'SMK-11', 'Showcase Listing', 'Verify Showcase endpoint.', 'GET /api/v1/showcase', '2026-12-20 13:27:24 UTC', 'HTTP 200', 'HTTP 200', 'PASS', 'OK'],
  ['Live Smoke — Prod', 'Community', 'SMK-12', 'Community Posts', 'Verify Community posts endpoint.', 'GET /api/v1/community/posts', '2026-12-20 13:27:24 UTC', 'HTTP 200', 'HTTP 200', 'PASS', 'OK'],
  ['Live Smoke — Prod', 'Learning', 'SMK-13', 'Learning Courses', 'Verify Learning courses endpoint.', 'GET /api/v1/learning/courses', '2026-12-20 13:27:24 UTC', 'HTTP 200', 'HTTP 200', 'PASS', 'OK'],
  ['Live Smoke — Prod', 'Security', 'SMK-14', 'Auth Guard (/auth/me)', 'Verify unauthenticated access rejected.', 'GET /api/v1/auth/me (no token)', '2026-12-20 13:27:25 UTC', 'HTTP 401', 'HTTP 401', 'PASS', 'Protected route secured'],
  ['Live Smoke — Prod', 'Security', 'SMK-15', 'Admin Guard (/admin/overview)', 'Verify unauthenticated admin access rejected.', 'GET /api/v1/admin/overview (no token)', '2026-12-20 13:27:25 UTC', 'HTTP 401', 'HTTP 401', 'PASS', 'Protected admin route'],
  ['Live Smoke — Prod', 'Negative', 'SMK-16', 'Invalid Passport Slug', 'Verify missing passport returns 404.', 'GET /api/v1/passports/does-not-exist-qa', '2026-12-20 13:27:25 UTC', 'HTTP 404', 'HTTP 404', 'PASS', 'Graceful 404'],
  ['Live Smoke — Prod', 'Negative', 'SMK-17', 'Unknown API Route', 'Verify unknown route returns 404 JSON.', 'GET /api/v1/unknown-route-qa', '2026-12-20 13:27:25 UTC', 'HTTP 404', 'HTTP 404', 'PASS', 'Standard error envelope'],
];

const changelogRows = [
  ['2026-12-20 15:26:26 +0530', 'INIT', 'Planning', 'Created architecture, ER diagram, UI navigation docs, folder structure & 48-model Prisma schema'],
  ['2026-12-20 15:47:36 +0530', 'SETUP', 'Toolchain', 'Installed Node.js LTS v26.15.1 (npm 11.13.0) via winget'],
  ['2026-12-20 15:53:06 +0530', 'VERIFY', 'Database', 'Validated Prisma schema (npx prisma validate — 48 models valid)'],
  ['2026-12-20 15:57:15 +0530', 'SETUP', 'Toolchain', 'Installed Docker Desktop 4.103.0 via winget'],
  ['2026-12-20 16:18:43 +0530', 'DB', 'Render PostgreSQL', 'Generated Prisma Client v6.19.3 and synced all 48 tables via db push'],
  ['2026-12-20 16:22:23 +0530', 'DB', 'Seed', 'Seeded 8 categories, 16 skills, 5 achievements, platform settings (aiFree: true), and admin account'],
  ['2026-12-20 16:50:40 +0530', 'FIX', 'DEF-01', 'Increased Prisma interactive transaction timeout to 15000 ms for remote Render PostgreSQL'],
  ['2026-12-20 16:55:07 +0530', '0a63c03', 'Baseline Commit', 'feat: complete FreelanceHub full-stack marketplace (AI-free)'],
  ['2026-12-20 17:04:01 +0530', '13c019b', 'Deploy', 'chore(deploy): add render.yaml blueprint and Vercel SPA rewrite config'],
  ['2026-12-20 17:40:19 +0530', '707b254', 'Vercel', 'fix(vercel): set Angular 19 outputDirectory to dist/frontend/browser'],
  ['2026-12-20 17:45:10 +0530', '9fb0a43', 'Prod Config', 'chore(prod): point frontend to live Render backend URL'],
  ['2026-12-20 17:50:26 +0530', '6203cad', 'Frontend Fix', 'fix(frontend): add production fileReplacements so Vercel uses Render API URL'],
  ['2026-12-20 17:55:27 +0530', '4af4edb', 'Client UI', 'fix(client): show clear inline validation and API errors on Post Project form'],
  ['2026-12-20 18:03:01 +0530', 'MOVE', 'Workspace', 'Moved project from C drive scratch folder to D:\\devops\\freelancehub'],
  ['2026-12-20 18:09:00 +0530', 'f50423c', 'Marketplace', 'feat(marketplace): add Project Detail page with proposal submission and client hiring'],
  ['2026-12-20 18:12:55 +0530', '2eb04a6', 'Contracts', 'feat(contracts): add Contract & Milestone Workspace with review submission'],
  ['2026-12-20 18:15:34 +0530', '26c223c', 'Collaboration', 'feat(collaboration): add Messages page connected to conversations API'],
  ['2026-12-20 18:20:45 +0530', 'f95707c', 'Admin', 'feat(admin): add Admin Users management console page'],
  ['2026-12-20 18:23:02 +0530', 'ee39195', 'Monitoring', 'feat(monitoring): add Prometheus /metrics endpoint and Grafana dashboard JSON'],
  ['2026-12-20 18:25:11 +0530', 'bc93d7e', 'Admin', 'feat(admin): add Moderation & Audit Logs console page'],
  ['2026-12-20 18:30:35 +0530', 'cc22991', 'Unique Modules', 'feat(modules): add interactive Bounty Board and Skill Exchange pages'],
  ['2026-12-20 18:32:31 +0530', '15f1ac2', 'Trials', 'feat(trials): add Try Before Hire paid trial tasks page'],
  ['2026-12-20 18:35:36 +0530', '20804af', 'Rescue', 'feat(rescue): add Project Rescue request and milestone handoff page'],
  ['2026-12-20 18:44:41 +0530', 'b7e7eee', 'QA Frontend', 'test(frontend): add Karma/Jasmine unit tests (8/8 PASS)'],
  ['2026-12-20 18:51:45 +0530', '80a3891', 'Freelancer', 'feat(freelancer): add Profile & Portfolio editor page and Postman API collection'],
  ['2026-12-20 18:57:25 +0530', 'SMOKE', 'Live Prod', 'Executed 17/17 live HTTP smoke tests against Vercel and Render'],
  ['2026-12-20 18:58:00 +0530', 'PENDING', 'Freelancer + QA', 'Added Skills Tag Picker to Profile Editor & generated Excel Test Report + CHANGELOG_LOG.md'],
];

async function run() {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'FreelanceHub QA';
  wb.created = new Date();

  // Sheet 1: Test Report
  const ws = wb.addWorksheet('Test Report', { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.columns = [
    { header: 'Test Module', key: 'module', width: 22 },
    { header: 'Test Scenario', key: 'scenario', width: 26 },
    { header: 'Test ID', key: 'id', width: 10 },
    { header: 'Test Name', key: 'name', width: 28 },
    { header: 'Description', key: 'desc', width: 42 },
    { header: 'Steps to Reproduce', key: 'steps', width: 44 },
    { header: 'Date and Time', key: 'dt', width: 26 },
    { header: 'Expected Output', key: 'expected', width: 32 },
    { header: 'Actual Output', key: 'actual', width: 32 },
    { header: 'Pass or Fail', key: 'status', width: 14 },
    { header: 'Comment', key: 'comment', width: 34 },
  ];

  ws.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF101B33' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
  });
  ws.getRow(1).height = 28;

  for (const r of testRows) {
    const row = ws.addRow({
      module: r[0], scenario: r[1], id: r[2], name: r[3], desc: r[4],
      steps: r[5], dt: r[6], expected: r[7], actual: r[8], status: r[9], comment: r[10],
    });
    const statusCell = row.getCell('status');
    statusCell.font = { bold: true, color: { argb: r[9] === 'PASS' ? 'FF065F46' : 'FF991B1B' } };
    statusCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: r[9] === 'PASS' ? 'FFD1FAE5' : 'FFFEE2E2' },
    };
    statusCell.alignment = { horizontal: 'center', vertical: 'middle' };
    row.eachCell((c) => { c.alignment = { ...c.alignment, wrapText: true, vertical: 'top' }; });
  }
  ws.autoFilter = 'A1:K1';

  // Sheet 2: Change Log
  const logWs = wb.addWorksheet('Change Log', { views: [{ state: 'frozen', ySplit: 1 }] });
  logWs.columns = [
    { header: 'Date and Time', key: 'dt', width: 28 },
    { header: 'Commit / Event', key: 'commit', width: 16 },
    { header: 'Category', key: 'cat', width: 20 },
    { header: 'Change Description', key: 'desc', width: 80 },
  ];
  logWs.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF16B8A6' } };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  });
  logWs.getRow(1).height = 26;
  for (const l of changelogRows) {
    logWs.addRow({ dt: l[0], commit: l[1], cat: l[2], desc: l[3] });
  }
  logWs.autoFilter = 'A1:D1';

  // Sheet 3: Summary
  const sumWs = wb.addWorksheet('Summary');
  sumWs.columns = [
    { header: 'Metric', key: 'metric', width: 32 },
    { header: 'Value', key: 'val', width: 18 },
  ];
  sumWs.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4582FF' } };
  });
  sumWs.addRow({ metric: 'Total Test Cases Logged', val: { formula: "COUNTA('Test Report'!C2:C200)" } });
  sumWs.addRow({ metric: 'Total PASS', val: { formula: "COUNTIF('Test Report'!J2:J200,\"PASS\")" } });
  sumWs.addRow({ metric: 'Total FAIL', val: { formula: "COUNTIF('Test Report'!J2:J200,\"FAIL\")" } });
  sumWs.addRow({ metric: 'Pass Rate (%)', val: { formula: 'IF(B2=0,0,ROUND((B3/B2)*100,2))' } });
  sumWs.addRow({ metric: 'Total Change Log Entries', val: { formula: "COUNTA('Change Log'!A2:A200)" } });
  sumWs.addRow({ metric: 'AI-Free Policy', val: '100% AI-Free' });

  await wb.xlsx.writeFile(outputPath);
  console.log(`EXCEL_GENERATED: ${outputPath} (${testRows.length} test rows, ${changelogRows.length} log entries)`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
