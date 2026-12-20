# FreelanceHub — UI/UX Design, Navigation & Dashboard Layouts

---

## 1. Visual Design System

### Colour Palette
| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--color-primary` | `#101B33` | Deep Navy — primary buttons, top nav (dark), sidebar, headings |
| `--color-secondary` | `#16B8A6` | Teal — verified badges, success accents, active indicators |
| `--color-accent` | `#4582FF` | Blue — links, interactive controls, charts, primary CTA hover |
| `--color-highlight` | `#F5B942` | Gold — ratings, achievements, Talent Arena medals, highlights |
| `--color-bg` | `#F5F7FB` | Light canvas background |
| `--color-surface` | `#FFFFFF` | Cards, modals, tables |
| `--color-text` | `#202B3C` | Primary body copy |
| `--color-muted` | `#64748B` | Secondary labels & metadata |

### Dark / Light Theme
Implemented via CSS custom properties (`:root` and `[data-theme="dark"]`) toggled from a ThemeService persisted in `localStorage`.

### Layout & Accessibility Standards
- Responsive breakpoints: mobile (`<640px`), tablet (`640–1024px`), desktop (`>1024px`).
- Collapsible sidebar drawer on mobile/tablet dashboards.
- Consistent 8px spacing grid, subtle shadows, clear focus rings, ARIA labels, semantic HTML, WCAG AA contrast.
- Standard states for every async view: **skeleton loader**, **empty state with action**, **error banner with retry**.

---

## 2. Public Navigation & Route Map

Top Navbar: Logo (`FreelanceHub`) · Browse Projects · Browse Freelancers · Talent Arena · Bounty Board · Community · Showcase · *(Theme Toggle)* · Login · **Get Started**

| # | Page | Route |
| :--- | :--- | :--- |
| 1 | Home | `/` |
| 2 | About | `/about` |
| 3 | Browse Projects | `/projects` and `/projects/:id` |
| 4 | Browse Freelancers | `/freelancers` and `/freelancers/:id` |
| 5 | Talent Arena | `/talent-arena` and `/talent-arena/:slug` |
| 6 | Bounty Board | `/bounties` and `/bounties/:id` |
| 7 | Community | `/community` and `/community/:id` |
| 8 | Public Freelancer Passport | `/passport/:slug` |
| 9 | Public Project Showcase | `/showcase` and `/showcase/:id` |
| 10 | Login | `/auth/login` |
| 11 | Register | `/auth/register` |
| 12 | Forgot / Reset Password | `/auth/forgot-password`, `/auth/reset-password` |

---

## 3. Authenticated Dashboard Shell

```text
+-------------------------------------------------------------------+
| Top Bar: [☰] Page Title     [Search...]   [🔔] [Theme] [Avatar ▾] |
+------------------+------------------------------------------------+
| Sidebar          | Main Content Area                              |
|  - Brand         |  - Breadcrumb / Action Buttons                 |
|  - Role Menu     |  - KPI Summary Strip (DB-backed)               |
|  - Quick Switch  |  - Filters / Data Table / Cards                |
|  - Logout        |  - Side Drawer / Dialog for create/edit        |
+------------------+------------------------------------------------+
```

### Client Dashboard (`/client/*`) — Guard: `authGuard` + `roleGuard('CLIENT')`
1. Overview (`/client/overview`)
2. My Projects (`/client/projects`)
3. Post Project (`/client/projects/new`)
4. Proposals (`/client/proposals`)
5. Hired Freelancers (`/client/hired`)
6. Contracts (`/client/contracts` & `/client/contracts/:id` workspace)
7. Milestones (`/client/milestones`)
8. Trial Tasks (`/client/trial-tasks`) — Try Before Hire
9. Project Rescue (`/client/rescue`)
10. Payments (`/client/payments`)
11. Messages (`/client/messages`)
12. Reviews (`/client/reviews`)
13. Settings (`/client/settings`)

### Freelancer Dashboard (`/freelancer/*`) — Guard: `authGuard` + `roleGuard('FREELANCER')`
1. Overview (`/freelancer/overview`)
2. Find Projects (`/freelancer/projects`)
3. My Proposals (`/freelancer/proposals`)
4. My Contracts (`/freelancer/contracts` & `/freelancer/contracts/:id` workspace)
5. My Milestones (`/freelancer/milestones`)
6. Bounty Board (`/freelancer/bounties`)
7. Talent Arena (`/freelancer/talent-arena`)
8. My Passport (`/freelancer/passport`)
9. My Portfolio (`/freelancer/portfolio`)
10. Skill Exchange (`/freelancer/skill-exchange`)
11. Learning (`/freelancer/learning`)
12. Achievements (`/freelancer/achievements`)
13. Earnings (`/freelancer/earnings`)
14. Availability (`/freelancer/availability`)
15. Referrals (`/freelancer/referrals`)
16. Messages (`/freelancer/messages`)
17. Settings (`/freelancer/settings`)

### Admin Dashboard (`/admin/*`) — Guard: `authGuard` + `roleGuard('ADMIN')`
1. Overview (`/admin/overview`)
2. Users (`/admin/users`)
3. Clients (`/admin/clients`)
4. Freelancers (`/admin/freelancers`)
5. Projects (`/admin/projects`)
6. Categories (`/admin/categories`)
7. Skills (`/admin/skills`)
8. Talent Arena (`/admin/talent-arena`)
9. Bounties (`/admin/bounties`)
10. Payments (`/admin/payments`)
11. Disputes (`/admin/disputes`)
12. Reports (`/admin/reports`)
13. Activity Logs (`/admin/activity-logs`)
14. Settings (`/admin/settings`)

---

## 4. Shared Reusable Angular Components

- `AppNavbarComponent`, `AppFooterComponent`, `DashboardShellComponent`
- `StatCardComponent`, `StatusBadgeComponent`, `SkillChipComponent`, `RatingStarsComponent`
- `DataTableComponent` (server-side pagination, sort, search)
- `EmptyStateComponent`, `ErrorStateComponent`, `LoadingSkeletonComponent`
- `ConfirmDialogComponent`, `FileUploadDropzoneComponent`, `QrCodeCardComponent`
- `PaginationBarComponent`, `FilterSidebarComponent`, `ToastNotificationComponent`
