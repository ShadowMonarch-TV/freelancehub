# FreelanceHub — PostgreSQL ER Diagram & Schema Guide

All entities use UUID primary keys (`id`), `created_at` and `updated_at` timestamps, foreign key constraints, unique constraints, and composite indexes optimized for filtering, pagination, and leaderboards.

---

## 1. High-Level Relational ER Diagram

```mermaid
erDiagram
    users ||--o| client_profiles : "has"
    users ||--o| freelancer_profiles : "has"
    users ||--o{ refresh_tokens : "issues"
    users ||--o{ notifications : "receives"
    users ||--o{ activity_logs : "generates"
    users ||--o{ referrals : "sends"
    users ||--o{ saved_projects : "bookmarks"

    freelancer_profiles ||--o{ freelancer_skills : "lists"
    skills ||--o{ freelancer_skills : "tagged_in"
    freelancer_profiles ||--o| passports : "publishes"
    freelancer_profiles ||--o| availability_status : "tracks"
    freelancer_profiles ||--o{ portfolio_items : "showcases"

    categories ||--o{ projects : "classifies"
    client_profiles ||--o{ projects : "posts"
    projects ||--o{ project_skills : "requires"
    skills ||--o{ project_skills : "required_by"
    projects ||--o{ saved_projects : "saved_as"
    projects ||--o{ proposals : "receives"
    freelancer_profiles ||--o{ proposals : "submits"

    projects ||--o| contracts : "creates"
    client_profiles ||--o{ contracts : "owns"
    freelancer_profiles ||--o{ contracts : "executes"
    contracts ||--o{ milestones : "contains"
    contracts ||--o{ collaboration_tasks : "tracks"
    contracts ||--o{ reviews : "evaluated_by"
    contracts ||--o{ disputes : "raises"
    contracts ||--o{ project_files : "stores"

    projects ||--o{ rescue_requests : "rescued_via"
    client_profiles ||--o{ rescue_requests : "submits"

    client_profiles ||--o{ trial_tasks : "creates"
    trial_tasks ||--o{ trial_submissions : "receives"
    freelancer_profiles ||--o{ trial_submissions : "submits"

    client_profiles ||--o{ bounty_tasks : "publishes"
    bounty_tasks ||--o{ bounty_applications : "receives"
    freelancer_profiles ||--o{ bounty_applications : "applies"

    users ||--o{ payments : "initiates"
    payments ||--o{ transactions : "logs"
    payments ||--o| invoices : "generates"

    conversations ||--o{ conversation_participants : "includes"
    users ||--o{ conversation_participants : "joins"
    conversations ||--o{ messages : "contains"
    users ||--o{ messages : "authors"

    categories ||--o{ challenges : "groups"
    challenges ||--o{ challenge_submissions : "accepts"
    freelancer_profiles ||--o{ challenge_submissions : "enters"
    challenge_submissions ||--o| challenge_results : "judged_as"
    achievements ||--o{ freelancer_achievements : "awarded_in"
    freelancer_profiles ||--o{ freelancer_achievements : "earns"

    freelancer_profiles ||--o{ leaderboard_scores : "ranked_by"

    users ||--o{ skill_exchanges : "offers"
    skill_exchanges ||--o{ skill_exchange_requests : "receives"

    freelancer_profiles ||--o{ showcase_projects : "publishes"
    showcase_projects ||--o{ comments : "receives"
    showcase_projects ||--o{ likes : "receives"

    learning_courses ||--o{ course_modules : "contains"
    learning_courses ||--o{ course_progress : "tracked_by"
    users ||--o{ course_progress : "completes"
    learning_courses ||--o{ certificates : "issues"
    users ||--o{ certificates : "earns"

    categories ||--o{ community_posts : "groups"
    users ||--o{ community_posts : "writes"
    community_posts ||--o{ comments : "has"
    community_posts ||--o{ likes : "has"
    users ||--o{ reports : "files"
```

---

## 2. Table Inventory by Domain

### User Management
| Table | Purpose | Key Constraints / Indexes |
| :--- | :--- | :--- |
| `users` | Core authentication identity (`ADMIN`, `CLIENT`, `FREELANCER`) | Unique `email`, `referral_code`; index on `role`, `is_active` |
| `refresh_tokens` | Revocable hashed refresh tokens for secure logout/rotation | Unique `token_hash`; index on `user_id`, `expires_at` |
| `client_profiles` | Company name, bio, website, rating summary | Unique `user_id` FK |
| `freelancer_profiles` | Headline, bio, hourly rate, experience, rating summary | Unique `user_id` FK; index on `hourly_rate`, `avg_rating` |
| `skills` | Canonical skill taxonomy | Unique `name`, `slug` |
| `freelancer_skills` | Many-to-many freelancer skills with proficiency level | Unique `(freelancer_id, skill_id)` |
| `portfolio_items` | Freelancer portfolio entries with media & links | Index on `freelancer_id` |

### Marketplace & Contracts
| Table | Purpose | Key Constraints / Indexes |
| :--- | :--- | :--- |
| `categories` | Shared taxonomy for projects, challenges, community | Unique `name`, `slug` |
| `projects` | Client project postings, budget range, deadline, status | Index on `client_id`, `category_id`, `status`, `created_at` |
| `project_skills` | Required skills per project | Unique `(project_id, skill_id)` |
| `saved_projects` | Bookmarked projects per user | Unique `(user_id, project_id)` |
| `proposals` | Freelancer bids, cover letter, proposed amount/timeline, status | Unique `(project_id, freelancer_id)`; index on `status` |
| `contracts` | Active/completed agreements linking client, freelancer, project | Unique `project_id`; index on `client_id`, `freelancer_id`, `status` |
| `milestones` | Deliverables, amounts, due dates, submissions, revision notes | Index on `contract_id`, `status`, `due_date` |
| `reviews` | Bidirectional client/freelancer ratings & comments | Unique `(contract_id, reviewer_id)`; index on `reviewee_id` |

### Payments & Disputes
| Table | Purpose | Key Constraints / Indexes |
| :--- | :--- | :--- |
| `payments` | Razorpay order record (project milestone, trial, or bounty) | Unique `razorpay_order_id`, `razorpay_payment_id`; index on `status` |
| `transactions` | Immutable financial event ledger (order, capture, refund, fail) | Index on `payment_id`, `event_type` |
| `invoices` | Downloadable/reference invoice numbers & tax metadata | Unique `invoice_number`, `payment_id` |
| `disputes` | Contract/payment dispute tickets resolved by admins | Index on `contract_id`, `status` |

### Communication & Collaboration
| Table | Purpose | Key Constraints / Indexes |
| :--- | :--- | :--- |
| `conversations` | Direct or project/contract-scoped chat threads | Index on `contract_id`, `type` |
| `conversation_participants` | Members of each conversation | Unique `(conversation_id, user_id)` |
| `messages` | Real-time chat messages with optional attachment metadata | Index on `conversation_id`, `created_at` |
| `notifications` | In-app notifications with read state | Index on `user_id`, `is_read`, `created_at` |
| `project_files` | Cloudinary-backed private/shared files with access scope | Index on `contract_id`, `rescue_request_id` |
| `collaboration_tasks` | Kanban/task items & shared notes inside a contract workspace | Index on `contract_id`, `status` |

### Talent Arena & Reputation
| Table | Purpose | Key Constraints / Indexes |
| :--- | :--- | :--- |
| `challenges` | Skill competitions, rules, deadlines, prize metadata | Unique `slug`; index on `category_id`, `status` |
| `challenge_submissions` | Freelancer entries & uploaded files | Unique `(challenge_id, freelancer_id)` |
| `challenge_results` | Manual judge scores, rank, feedback | Unique `submission_id` |
| `achievements` | Badge catalog (Arena wins, milestones, learning) | Unique `code` |
| `freelancer_achievements` | Earned badges per freelancer | Unique `(freelancer_id, achievement_id)` |
| `leaderboard_scores` | Transparent weekly/monthly/all-time rule-based scores | Unique `(freelancer_id, period_type, period_key)` |

### Differentiating Modules
| Table | Purpose | Key Constraints / Indexes |
| :--- | :--- | :--- |
| `trial_tasks` | Paid "Try Before Hire" tasks created by clients | Index on `client_id`, `status` |
| `trial_submissions` | Freelancer trial submissions, approval, payment link | Unique `(trial_task_id, freelancer_id)` |
| `passports` | Public Freelancer Passport (`slug`, QR code payload, visibility) | Unique `freelancer_id`, `slug` |
| `bounty_tasks` | Small fixed-reward bounty tasks | Index on `client_id`, `status`, `deadline` |
| `bounty_applications` | Freelancer applications, assignment & work submission | Unique `(bounty_id, freelancer_id)` |
| `availability_status` | Freelancer availability, weekly hours, start date | Unique `freelancer_id` |
| `rescue_requests` | Project Rescue handoff record preserving prior milestones | Index on `project_id`, `status` |
| `skill_exchanges` | Non-monetary skill swap listings | Index on `owner_id`, `status` |
| `skill_exchange_requests` | Incoming requests, acceptance & partner reviews | Unique `(exchange_id, requester_id)` |
| `showcase_projects` | Public completed project gallery with GitHub & demo links | Index on `freelancer_id`, `created_at` |

### Learning, Community, Referrals & Admin
| Table | Purpose | Key Constraints / Indexes |
| :--- | :--- | :--- |
| `learning_courses` | Course catalog, difficulty, estimated duration | Unique `slug`; index on `category_id` |
| `course_modules` | Ordered lessons, assignments, and assessment rules | Unique `(course_id, sort_order)` |
| `course_progress` | Per-user module/course completion tracking | Unique `(user_id, course_id)` |
| `certificates` | Verifiable completion certificates with unique code | Unique `certificate_code`, `(user_id, course_id)` |
| `community_posts` | Discussions, categories, pinned status | Index on `category_id`, `author_id`, `created_at` |
| `comments` | Comments on community posts or showcase projects | Index on `post_id`, `showcase_project_id` |
| `likes` | Likes on community posts or showcase projects | Composite unique constraints per target |
| `reports` | User reports for inappropriate content/users | Index on `status`, `target_type` |
| `referrals` | Referral tracking, referred user, reward status | Unique `referred_user_id`; index on `referrer_id` |
| `activity_logs` | Immutable admin/security audit logs | Index on `actor_id`, `action`, `created_at` |
| `platform_settings` | Key-value configurable platform rules & flags | Unique `key` |
