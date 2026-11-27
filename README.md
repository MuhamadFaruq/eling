# ELINGWAY — AI-Powered Digital English Village (Enterprise LMS)

Modern Multi-Tenant Enterprise Learning Management System for **ELINGWAY** (*AI-powered Digital English Village*), built with **React 19**, **TypeScript 5**, **Vite 8**, **Tailwind CSS v4**, and **Node.js / Express + MySQL** using a clean, scalable **MVC (Model-View-Controller)** architecture.

---

## Key Features & Complete Modules (4 Integrated Portals)

### 1. Learner / Student Portal (`src/student/`)
- **Student Dashboard (Home)**: Aggregated progress donut gauge, average score from MySQL, active learning programs, upcoming live classes/deadlines, and quick access to Meet Eling AI.
- **My Learning Program**: Enrolled program overview and 5-stage **Structured Learning Path** with two-way progress synchronization back to Admin (`learners.progress`) and Teacher (`teacher_students`).
- **LearnSpace**:
  - *Watch & Explore*: Published courses approved by Superadmin, video player controls, bookmarks, and persistent AI Q&A (`student_ai_chats`).
  - *Gamified Comprehension* & *SmartBook*: Interactive mini-games and narrated digital reader.
- **Assessment & Tasks (5 Unified Categories)**:
  1. *Form-focused Task*
  2. *Quiz* (with authoritative server-side auto-grading)
  3. *Individual Assignment* (real binary PDF/document upload with ownership validation)
  4. *Group Assignment*
  5. *Achievement Test*
- **MasterFeedback**: Real-time scores and feedback synced from Teacher grading and Eling AI, plus student-to-tutor replies.
- **Meet Eling AI Co-Facilitator**: 6-in-1 workspace (*AI Chat*, *Practice Scenarios*, *Speaking Practice*, *Writing Assistant*, *Learning Support*, *My Conversation*) persisted in MySQL.
- **My Progress**: CEFR gauge, assessment history, study streak analytics, and persistent personal learning goals (`student_goals`).
- **Calendar & Deadlines**: Live class schedules and Admin assessments synced from MySQL.
- **Help & Support**: Searchable Help Center, FAQs, and cross-portal Support Ticket submission with file attachments.

---

### 2. Teacher / Educator Portal (`src/teacher/`)
- **Teacher Dashboard**: Live KPIs for assigned classes, active students, and pending submissions to grade.
- **My Classes (`Kelas Saya`)**: Classes scheduled by Admin with syllabus progress tracking (`PUT /api/teacher/classes/:id/progress`) protected by intra-tenant tutor ownership guards.
- **Teaching Schedule (`Jadwal Mengajar`)**: Weekly timetable synchronized from Admin `Classes & Scheduling`.
- **Active Student Roster (`Daftar Mahasiswa Aktif`)**: Synchronized learner directory per class with progress and average score.
- **Teaching Materials (`Materi Ajar & Modul`)**: Real binary file upload (PDF/Audio/Docs) with magic-byte verification, streaming downloads, and download counters.
- **Grading & Submissions (`Penilaian & Tugas`)**: Download student submissions, assign grades + feedback, and automatically reverse-sync scores to Student `MasterFeedback` and Admin `learners.avg_score`.
- **MasterFeedback Mahasiswa**: Send targeted skill feedback synced to both Student and Admin portals.

---

### 3. Institution Admin Portal (`src/admin/`)
- **Program Management (Dashboard)**: Multi-tenant institution KPIs, program creation (`programs` table), and cohort progress overview.
- **Course & Content (Program → Course → Superadmin Approval Flow)**:
  - Live **Program** dropdown loaded directly from MySQL `programs`.
  - Dynamic **Course Categories** loaded from `GET /api/catalog/categories`.
  - New courses are submitted with status **`Pending Approval`** (or saved as **`Draft`**) — Admin cannot self-publish directly to Students; courses appear in Student LearnSpace only after **Superadmin approval**.
- **Learners Directory**: Paginated directory, manual creation, bulk CSV import, bulk class assignment, and formula-safe CSV export.
- **Tutors Directory**: Academic roster, specializations, teaching hours, and persistent status toggles.
- **Classes & Scheduling**: Class creation (auto-synced to Teacher classes, schedules, and Student calendar) plus persistent **Recurring Class Rules**.
- **Assessment Management**: Uses the 5 unified categories (dynamically extensible via Superadmin) synced to Student Calendar and Superadmin Assessment Library.
- **MasterFeedback & SMF Monitoring**: Review tutor feedback and track *MOELAS, FUSPOEL, OSEL-OSE* metrics with persistent SMF Interventions.
- **Reports & Analytics, Announcements, Settings & Helpdesk**: Exportable CSV reports, campus-wide header notifications, institution profile & admin team invitations, audit logs, and support ticket tracking.

---

### 4. Central Superadmin Portal (`src/superadmin/`)
- **Global Overview**: Multi-institution oversight, live server health metrics (`GET /api/superadmin/health-metrics`), and global activity feed from `audit_logs`.
- **Institutions & User Management**: Multi-tenant onboarding and transactional user synchronization to MySQL `users` with Optimistic Locking (`version` / HTTP `409`).
- **Program Catalogue & Content Management**:
  - Review courses submitted by Institution Admins (`Pending Approval`) and click **Approve & Publish** (or **Reject to Draft**), syncing immediately back to MySQL `courses` so approved courses appear in Student LearnSpace.
  - **Manage Categories** modal (Course Categories) persisted to MySQL (`catalogCategories`).
- **Assessment Library**: Standardized test packages, question pools, rubrics, and **Manage Categories** modal (Assessment Categories) synced dynamically to Admin & Student.
- **Support Helpdesk**: Unified cross-portal ticket queue where marking a ticket `Resolved` syncs back to Student and Admin MySQL tickets.
- **System Settings & Security Logs**: Persistent platform feature flags and categorized security audit trail (*Login History*, *Security Events*, *Access Control*, *Audit Trail*).
- **Command Palette (`Ctrl+K` / `Cmd+K`)**: Instant navigation across all Superadmin views.

---

## Backend API, Security & Database Engine (`server/`)

Built with Express, TypeScript, Zod, and MySQL (`elingways`):
- **Auto-Initialization & Migrations**: Automatically creates database `elingways`, all relational tables, composite multi-tenant indexes, and demo accounts on startup.
- **Security Hardening**:
  - JWT Access Token + Refresh Token rotation & logout revocation (`token_version` invalidation).
  - Forgot Password & Reset Password token workflow (`password_reset_tokens`).
  - Strict Role-Based Access Control (RBAC), multi-tenant `institution_id` isolation, intra-tenant tutor ownership guards, and IDOR protection on file downloads.
  - Zod schema validation and magic-byte binary file signature verification on uploads.
  - Formula-injection sanitization on CSV exports and comprehensive `audit_logs`.
- **Dynamic Catalog Metadata**: `GET /api/catalog/categories` serves Superadmin-managed Course & Assessment categories with safe centralized defaults.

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
│   │   └── api.test.ts               # 38 End-to-End Enterprise API & Security Integration Tests
│   └── .env                          # Backend environment configuration
├── src/
│   ├── config/                       # Shared frontend defaults (catalogDefaults.ts)
│   ├── lib/                          # Unified apiClient with auto JWT & refresh retry
│   ├── student/                      # Student Portal (MVC)
│   ├── teacher/                      # Teacher / Educator Portal (MVC)
│   ├── admin/                        # Institution Admin Portal (MVC)
│   ├── superadmin/                   # Central Superadmin Portal (MVC)
│   ├── components/                   # Shared UI (Header, Sidebar, LoginModal, FloatingBottomNav)
│   ├── types/                        # Global navigation & role interfaces
│   ├── App.tsx                       # Main router & layout shell with lazy loading
│   └── main.tsx
├── public/ & image/                  # Static assets, hero backgrounds, avatars & icons
├── package.json
└── vite.config.ts
```

---

## Getting Started

### Prerequisites
- **Node.js** v18+
- **MySQL 8 / MariaDB** (e.g., XAMPP MySQL on port `3306`)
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

**Terminal 2 — Frontend Vite Dev Server (Port 5173):**
```bash
npm run dev
```
Open in browser: [http://localhost:5173/](http://localhost:5173/)

### 4. Run Automated Integration Tests (38 Tests)
With the backend server running on port `5001`:
```bash
npm run test:api
```
Verifies authentication, token rotation, password reset, RBAC, IDOR, magic-byte file upload, course approval flow (Admin → Superadmin → Student), dynamic catalog categories, two-way portal synchronization, and multi-tenant isolation directly against MySQL.

### 5. Production Build
```bash
npm --prefix server run build
npm run build
```
> Set `VITE_DEMO_MODE=false` in production builds to hide demo login shortcuts and the header role switcher.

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
- **Backend:** Node.js, Express, TypeScript, Zod, JWT, Multer, tsx
- **Database:** MySQL 8 / MariaDB
- **Testing:** Node Test Runner (`tsx --test`) — 38 Integration Tests
- **Architecture:** Modular Multi-Tenant MVC
