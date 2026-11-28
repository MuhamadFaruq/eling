# ELINGWAY — AI-Powered Digital English Village (Enterprise LMS)

Modern Multi-Tenant Enterprise Learning Management System for **ELINGWAY** (*AI-powered Digital English Village*), built with **React 19**, **TypeScript 5**, **Vite 8**, **Tailwind CSS v4**, and **Node.js / Express + MySQL** using a clean, scalable **MVC (Model-View-Controller)** architecture.

---

## Key Features & Complete Modules

### 0. Public Website & Authentication (`src/public/`)
- **Public Landing Page (`PublicLandingPage.tsx`)**: Branded hero showcase with docked solution cards, canonical 4-track program overview (**SHINE**, **GLORY**, **TRIUMPH**, **EXCLUSIVE**), institutional partner highlights, and direct onboarding CTAs.
- **Full-Page Login & SSO (`LoginPage.tsx`)**: Full-page authentication experience with email/password login, SSO entry points, Forgot/Reset Password workflow, and configurable demo shortcuts (`VITE_DEMO_MODE`).

---

### 1. Learner / Student Portal (`src/student/`)
- **Student Dashboard (Home)**: Aggregated progress donut gauge, average score synced from MySQL, active learning programs, upcoming live classes/deadlines, and quick access to Meet Eling AI.
- **My Learning Program**: Enrolled program overview across canonical tracks (**SHINE, GLORY, TRIUMPH, EXCLUSIVE**) and 5-stage **Structured Learning Path** with two-way progress synchronization back to Admin (`learners.progress`) and Teacher (`teacher_students`).
- **LearnSpace**:
  - *Watch & Explore*: Published courses approved by Superadmin, video player controls, bookmarks, and persistent AI Q&A (`student_ai_chats`).
  - *Gamified Comprehension* & *SmartBook*: Interactive mini-games and narrated digital reader.
- **Assessment & Tasks (5 Unified Categories)**:
  1. *Form-focused Task* (Grammar, Vocabulary, Language Focus)
  2. *Quiz* (authoritative server-side auto-grading + Superadmin-configured **Shuffled** vs. **Sequential** question ordering in `InteractiveExamRunner`)
  3. *Individual Assignment* (**3 Submission Modes**: *Direct Online Text Entry*, *File Upload* with magic-byte & ownership validation, or *Hybrid / Both*, complete with live word/character counts)
  4. *Group Assignment* (supporting online text entry, file attachment, and team roster)
  5. *Achievement Test*
- **MasterFeedback**: Real-time scores and feedback synced from Teacher grading and Eling AI, plus student-to-tutor replies and **SMF Student Surveys** (*FUSPOEL* & *OSEL-OSE*).
- **Meet Eling AI Co-Facilitator**: 6-in-1 workspace (*AI Chat*, *Practice Scenarios*, *Speaking Practice*, *Writing Assistant*, *Learning Support*, *My Conversation*) persisted in MySQL.
- **Student ETalks (`StudentETalksView.tsx`)**: Dedicated menu positioned directly below **Meet Eling**, featuring live session spotlights, webinar catalog, interactive Live Room / Replay modal, live Q&A chat, slide downloads, attendance XP claim, and student topic voting polls.
- **My Progress & Learning Analytics**:
  - **My Goals**: Dynamically derived from actual student **Submissions** (completion counts & evaluated score targets) combined with persistent custom learning goals (`student_goals`).
  - **Learning Components / Skill Summary**: Dynamically computed from **Form-Focused class** tasks & quizzes across Grammar, Vocabulary, Reading, Listening, Speaking, and Writing.
  - **Assessment Performance**: Displays explicit numeric grades/scores (e.g., `85 / 100`, `88 / 100`) synchronized from submissions and quizzes.
- **Calendar, Announcements & Help Support**: Live class schedules, campus announcements (`StudentAnnouncementsView.tsx`), searchable FAQs, and cross-portal support tickets with file attachments.

---

### 2. Teacher / Educator Portal (`src/teacher/`)
- **Teacher Dashboard**: Live KPIs for assigned classes, active students, and pending submissions to grade.
- **My Classes (`Kelas Saya`)**: Classes assigned by Superadmin with syllabus progress tracking (`PUT /api/teacher/classes/:id/progress`) protected by intra-tenant tutor ownership guards.
- **Session Attendance & Course Discussions**: Track student attendance per session and moderate course Q&A forums.
- **Teaching Schedule**: Weekly timetable synchronized from `Classes & Scheduling`.
- **Active Student Roster**: Synchronized learner directory per class with progress and average score.
- **Teaching Materials**: Real binary file upload (PDF/Audio/Docs) with magic-byte verification, streaming downloads, and download counters.
- **Grading & Submissions**: Review student direct-text answers or download uploaded files, leverage AI Feedback drafting, assign grades + feedback, and automatically reverse-sync scores to Student `MasterFeedback`, `My Progress`, and Admin `learners.avg_score`.
- **Assessment Proposals & MasterFeedback**: Submit new assessment proposals for Superadmin ACC review and send targeted skill feedback synced to Student and Admin portals.

---

### 3. Institution Admin Portal (`src/admin/`)
- **Program Management (Dashboard)**: Multi-tenant institution KPIs, program tracking across canonical tracks (**SHINE, GLORY, TRIUMPH, EXCLUSIVE**), and cohort progress overview.
- **Course & Content (Program → Course → Superadmin Approval Flow)**:
  - Live **Program** selector synchronized with MySQL `programs` and dynamic **Course Categories** from `GET /api/catalog/categories`.
  - New courses are submitted with status **`Pending Approval`** (or saved as **`Draft`**); courses appear in Student LearnSpace only after **Superadmin approval**.
- **Learners Directory**: Paginated directory, manual creation, bulk CSV import, bulk class assignment, formula-safe CSV export, and interactive **Student Detail Pop-up Modal** displaying live assigned Teacher & status controls.
- **Tutors Directory**: Academic roster, specializations, teaching hours, and persistent status toggles.
- **Classes & Scheduling**: Class creation, editing/rescheduling, schedule conflict detection, Class Detail Roster, live KPIs, and persistent **Recurring Class Rules** (with Superadmin-enforced Teacher assignment).
- **Assessment Management**: Uses the 5 unified categories (extensible via Superadmin) synced to Student Calendar and Superadmin Assessment Library.
- **MasterFeedback & Live SMF Monitoring**: Live MySQL aggregation for **MOELAS**, **FUSPOEL**, and **OSEL-OSE** metrics, AI At-Risk student detection, and persistent SMF Interventions.
- **Reports & Analytics, Announcements, Settings & Helpdesk**: Exportable CSV reports, campus-wide header notifications, institution profile & admin team invitations, audit logs, and support ticket tracking.

---

### 4. Central Superadmin Portal (`src/superadmin/`)
- **Global Overview**: Multi-institution oversight, live server health metrics (`GET /api/superadmin/health-metrics`), and global activity feed from `audit_logs`.
- **Institutions & User Management**: Multi-tenant onboarding and transactional user synchronization to MySQL `users` with Optimistic Locking (`version` / HTTP `409`).
- **Program Catalogue & Content Management**:
  - Canonical 4-track program architecture (**SHINE, GLORY, TRIUMPH, EXCLUSIVE**) with full CRUD support (Add, Edit, Delete).
  - Toggleable **Card Grid View** & **Table View**, interactive **Program & Course Detail Modal**, and integrated **Course Syllabus & Modules** management directly inside the **Edit Program** modal.
  - Review Admin-submitted courses (`Pending Approval`) and click **Approve & Publish** (or **Reject to Draft**), syncing immediately to Student LearnSpace.
  - **Manage Categories** modal (Course Categories) persisted to MySQL.
- **Classes & Scheduling**: Centralized class oversight with exclusive **Superadmin Teacher Assignment** (`AssignTutorClassModal`), conflict warnings, and pending-assignment highlights.
- **Assessment Library & ACC Ordering**:
  - Standardized test packages, question pools, rubrics, and Teacher proposal approvals.
  - **ACC Assessment Modal**: Configure question delivery mode (**Shuffled / Acak Soal** vs. **Sequential / Urut Soal**), option shuffling, and navigation mode upon approval.
  - **Manage Categories** modal (Assessment Categories) synced dynamically across portals.
- **Support Helpdesk**: Unified cross-portal ticket queue where resolving tickets syncs back to Student and Admin portals.
- **System Settings & Security Logs**: Persistent platform feature flags and categorized security audit trail (*Login History*, *Security Events*, *Access Control*, *Audit Trail*).
- **Command Palette (`Ctrl+K` / `Cmd+K`)**: Instant keyboard navigation across all Superadmin views.

---

## Backend API, Security & Database Engine (`server/`)

Built with Express, TypeScript, Zod, and MySQL (`elingways`):
- **Auto-Initialization & Migrations**: Automatically creates database `elingways`, relational tables, composite multi-tenant indexes, and demo accounts on startup (`initDb.ts`).
- **Security Hardening**:
  - JWT Access Token + Refresh Token rotation & logout revocation (`token_version` invalidation).
  - Forgot Password & Reset Password token workflow (`password_reset_tokens`).
  - Strict Role-Based Access Control (RBAC), multi-tenant `institution_id` isolation, intra-tenant tutor ownership guards, and IDOR protection on file downloads.
  - Zod schema validation, Helmet security headers, Express rate limiting, and magic-byte binary file signature verification on uploads.
  - Formula-injection sanitization on CSV exports and comprehensive `audit_logs`.
- **Dynamic Catalog & Live SMF Pipeline**: Serves Superadmin-managed Course & Assessment categories (`GET /api/catalog/categories`) and computes live MOELAS/FUSPOEL/OSEL-OSE telemetry directly from MySQL tables.

---

## Project Architecture (MVC)

```text
Elingways_New_Template/
├── server/                           # Backend API Server (Express + TypeScript + MySQL)
│   ├── src/
│   │   ├── config/                   # DB pool, env config, catalogDefaults.ts
│   │   ├── controllers/              # Auth, Admin, Teacher, Student, Superadmin, File controllers
│   │   ├── db/                       # Auto-migration (initDb.ts) & seed scripts
│   │   ├── middlewares/              # JWT Auth, RBAC, rate limiter, Zod validator, error handler
│   │   ├── routes/                   # /api/auth, /api/admin, /api/teacher, /api/student, /api/superadmin, /api/files, /api/catalog
│   │   ├── services/                 # Business logic, SQL queries, audit logging
│   │   └── validators/               # Zod schemas (adminValidators, lmsValidators)
│   ├── tests/
│   │   └── api.test.ts               # 43 End-to-End Enterprise API & Security Integration Tests
│   └── .env                          # Backend environment configuration
├── src/
│   ├── public/                       # Public Landing Page & Full-Page Login/SSO
│   ├── config/                       # Shared frontend defaults (catalogDefaults.ts)
│   ├── lib/                          # Unified apiClient with auto JWT & refresh retry
│   ├── student/                      # Student Portal (MVC) incl. ETalks, Progress, Assessment, Meet Eling
│   ├── teacher/                      # Teacher / Educator Portal (MVC)
│   ├── admin/                        # Institution Admin Portal (MVC) incl. Live SMF Monitoring
│   ├── superadmin/                   # Central Superadmin Portal (MVC)
│   ├── components/                   # Shared UI (Header, Sidebar, LoginModal, FloatingBottomNav)
│   ├── types/                        # Global navigation & role interfaces
│   ├── App.tsx                       # Main router & layout shell with lazy loading
│   └── main.tsx
├── scripts/                          # Load testing utility (load-test.mjs)
├── public/ & image/                  # Static assets, hero backgrounds, avatars & icons
├── Dockerfile & docker-compose*.yml  # Production containerization (Nginx / Caddy HTTPS)
├── package.json
└── vite.config.ts
```

---

## Getting Started

### Prerequisites
- **Node.js** v18+
- **MySQL 8 / MariaDB** (e.g., XAMPP or Homebrew MySQL on port `3306`)
- **npm**

### 1. Database Setup
1. Start your MySQL service (e.g., XAMPP Control Panel → Start **MySQL**).
2. Verify database credentials in `server/.env`:
   ```ini
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=elingways
   ```

### 2. Install Dependencies
```bash
npm install
cd server && npm install && cd ..
```

### 3. Run Development Servers
Start backend and frontend in two terminals:

**Terminal 1 — Backend API (Port 5001):**
```bash
npm run server
```
> Automatically initializes the `elingways` database, tables, indexes, and demo accounts on first startup.

**Terminal 2 — Frontend Vite Dev Server (Port 5173 / 5174):**
```bash
npm run dev
```
Open in browser: [http://localhost:5173/](http://localhost:5173/) *(Vite proxies `/api/*` automatically to `http://localhost:5001`)*.

### 4. Run Automated Integration Tests (43 Tests) & Load Test
With the backend server running on port `5001`:
```bash
npm run test:api
```
Verifies authentication, token rotation, password reset, RBAC, IDOR, magic-byte file upload, course approval flow (Admin → Superadmin → Student), dynamic catalog categories, live SMF pipeline, two-way portal synchronization, and multi-tenant isolation directly against MySQL.

Optional load test:
```bash
npm run load-test
```

### 5. Production Build & Docker Deployment
**Standard Build:**
```bash
npm --prefix server run build
npm run build
```
> Set `VITE_DEMO_MODE=false` in production builds to hide demo login shortcuts and the header role switcher.

**Docker Compose (HTTP / HTTPS):**
```bash
cp .env.docker.example .env
# HTTP (Nginx on port 80)
docker compose up -d --build
# HTTPS (with Caddy reverse proxy)
docker compose -f docker-compose.yml -f docker-compose.https.yml up -d --build
```

---

## Demo Accounts (Local Mode)

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| **Superadmin** | Super Administrator | `superadmin@elingway.id` | `admin123` |
| **Institution Admin** | Karin Sari Saputra | `karin@ush.ac.id` | `password123` |
| **Teacher / Tutor** | Dr. Maya Lin, M.Hum. | `maya@tutor.ush.ac.id` | `tutor123` |
| **Student / Learner** | Rina Wijaya | `rina@student.ush.ac.id` | `student123` |

---

## Tech Stack
- **Frontend:** React 19, TypeScript 5, Vite 8, Tailwind CSS v4, Lucide React
- **Backend:** Node.js, Express 4, TypeScript, Zod, JWT, bcryptjs, Helmet, express-rate-limit, tsx
- **Database:** MySQL 8 / MariaDB (`mysql2`)
- **Testing:** Node Test Runner (`tsx --test`) — 43 Integration Tests
- **Deployment:** Docker, Nginx, Caddy (HTTPS)
- **Architecture:** Modular Multi-Tenant MVC
