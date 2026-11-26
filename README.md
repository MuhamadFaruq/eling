# ELINGWAY - AI-powered Digital English Village

Modern Enterprise Web Application for **ELINGWAY** (*AI-powered Digital English Village*), built with **React 19**, **TypeScript**, **Vite 8**, **Tailwind CSS v4**, and **Node.js / Express Backend with MySQL** using a clean, scalable **MVC (Model-View-Controller)** pattern.

---

## 🌟 Key Features & Complete Modules

### 1. 🎓 Learner / Student Module (`src/student/`)
- **Student Dashboard (Home)**:
  - *Hero Banner*: High-resolution campus backdrop with Alya character and motivational quotes.
  - *Meet Eling AI Companion*: Interactive AI co-facilitator with *Practice* and *Reflect & Review* quick actions.
  - *My Progress*: Donut gauge (65% Overall), completed units, average score, and learning streak.
  - *My Learning Program*: Grid of enrolled courses (*Academic English Readiness, English for Discussion & Presentation, TOEFL Preparation, Cross-Cultural Communication*).
  - *Upcoming Activities*: Live class sessions, quizzes, and assignments.
- **My Learning Program**: Detailed course overview, Enrolled Program Card, right-hand progress widget, and step-by-step 5-stage **Structured Learning Path** with vertical active progress line.
- **LearnSpace**:
  - *Watch & Explore*: Video player with speed controls, bookmarks, interactive script, and related video library.
  - *Gamified Comprehension*: Vocabulary, listening, grammar, and reading scenario mini-games.
  - *SmartBook*: Digital reader with audio narration and vocabulary notes.
- **Assessment Tasks**:
  - *Form-focused Tasks*: Targeted grammar, listening, and vocabulary exercises.
  - *Quiz*: Timed interactive quizzes with immediate evaluation.
  - *Individual & Group Assignments*: Task briefs, deadline countdowns, and submission portals.
  - *Achievement Tests*: End-of-unit tests with certification milestones.
- **MasterFeedback**:
  - *Feedback Overview*: Radar charts and score breakdowns.
  - *Feedback by Skill*: Granular analysis for Speaking, Writing, Listening, and Reading.
  - *My Feedback List & Tutor Feedback*: Actionable feedback notes directly from academic tutors and Eling AI.
- **Meet Eling AI Co-Facilitator**:
  - *AI Chat*: Real-time conversational English practice with grammar correction.
  - *Speaking Practice*: Pronunciation exercises and acoustic feedback.
  - *Writing Assistant*: Essay drafting, thesis feedback, and vocabulary enhancement.
  - *Practice Scenarios*: Real-world simulation roleplays (interviews, academic debates).
- **My Progress**:
  - Comprehensive progress overview, CEFR level gauge, skill competency breakdown, assessment score history, study streak analytics, and personalized goals.
- **Calendar & Deadlines**:
  - Monthly, Weekly, and List views for classes and assignment deadlines, plus calendar synchronization.
- **Help & Support**:
  - Searchable Help Center, Tutorials & Guides, FAQs, Live Chat support, and Ticket Submission.

---

### 2. 🏛️ Program Management Dashboard (`src/admin/`)
- **Program Management (Overview)**: Real-time cohort KPIs, enrolled learners count, completion rate, ongoing classes, milestone timeline, and recent activity logs.
- **Course & Content**: Unit materials, question bank, and template library.
- **Learners Directory**: Searchable, paginated learner table with filter by program/status and CSV export.
- **Tutors Directory**: Academic roster, teaching hours, specializations, and student ratings.
- **Classes & Scheduling**: Weekly class calendar grid and room allocations.
- **Assessment Review**: Evaluation pipeline and class average score trackers.
- **MasterFeedback Review**: Student submission grading and tutor feedback input.
- **SMF Monitoring**: Comprehensive framework tracking (*MOELAS, FUSPOEL, OSEL-OSE*).
- **Reports & Analytics**: Top-performing classes, retention graphs, and milestone analytics.
- **Announcements**: Campus-wide broadcast notifications and news.
- **Settings & Help**: Institution profile configuration, branding, and admin helpdesk.

---

### 3. 🌐 Central System Administration (`src/superadmin/`)
- **Superadmin Dashboard**: Multi-institution node oversight (USH, SMAK PNK, etc.), system health, and real-time user demographics.
- **Institutions Management**: Partner institution onboarding, license allocation, and active status control.
- **User Management**: Global RBAC table for Superadmin, Admin, Tutor, and Student accounts.
- **Program & Content Catalogue**: Central repository of accredited learning tracks and global assets.
- **Assessment Library**: Standardized question pools, TOEFL/IELTS simulation banks, and scoring rubrics.
- **System Settings & Security Logs**: Platform configuration, audit trail, security events, and rate limiting controls.
- **Command Palette & Toast Notifications**: Quick search (`Ctrl+K` / `Cmd+K`) and reactive system toasts.

---

### 4. 🧭 Interactive Navigation & Global Layout
- **Unified Header**: Seamless navbar with search palette shortcut, notification center, profile card, and **Instant Role Switcher** (`Student`, `Admin`, `Superadmin`).
- **Collapsible Rail Sidebar**: Responsive sidebar with auto-expanding child menus on active modules, mobile drawer support, and mascot card.
- **Floating Bottom Dock**: Quick-switch navigation dock for Student mode (*Home, LearnSpace, Assessment Tasks, MasterFeedback, Meet Eling, My Progress*).

---

## 🗄️ Backend API & Database Engine (`server/`)

The application includes an enterprise REST API backend built with Express, TypeScript, and MySQL:
- **Database Name**: `elingways` (configurable via `server/.env`)
- **Auto-Initialization**: On startup, the server automatically creates the `elingways` database, relational schemas (`users`, `learners`, `classes`, `courses`, `audit_logs`, etc.), and seeds demo credentials.
- **Authentication**: JWT with Role-Based Access Control (RBAC).
- **Audit Logging**: Automatic trail logging for administrative operations.

---

## 📁 Project Architecture (MVC)

```
Elingways_New_Template/
├── server/                           # Backend API Server (Express + TypeScript + MySQL)
│   ├── src/
│   │   ├── config/                   # Database connection pool (elingways) & env
│   │   ├── controllers/              # Auth & Admin REST controllers
│   │   ├── db/                       # Auto-migration & seed scripts
│   │   ├── middlewares/              # JWT Auth, rate limiter, error handlers
│   │   ├── routes/                   # Modular API routers (/api/auth, /api/admin)
│   │   └── services/                 # Business logic, SQL queries, audit logging
│   └── .env                          # Backend environment configuration
├── src/
│   ├── student/                      # Student Module (MVC)
│   │   ├── models/                   # Datasets & types (LearnSpace, Assessment, Meet Eling, Progress)
│   │   ├── controllers/              # Custom hooks for state & data flow
│   │   └── views/                    # Full views for all student sub-features
│   ├── admin/                        # Admin Module (MVC)
│   │   ├── models/                   # Admin data models
│   │   ├── controllers/              # Admin hooks & state controllers
│   │   ├── services/                 # adminApi client connecting to backend
│   │   └── views/                    # 11 Admin feature views
│   ├── superadmin/                   # Superadmin Module (MVC)
│   │   ├── models/                   # Multi-tenant data structures
│   │   ├── controllers/              # Superadmin context & table controls
│   │   └── views/                    # 10 Superadmin operational views
│   ├── components/                   # Shared UI (Header, Sidebar, FloatingBottomNav)
│   ├── types/                        # Global navigation & role interfaces
│   ├── App.tsx                       # Main router & layout shell with lazy loading
│   └── main.tsx
├── public/ & image/                  # Static assets, hero backgrounds, avatars & icons
├── package.json
└── vite.config.ts
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** (v18 or higher recommended)
- **MySQL** (e.g. XAMPP MySQL or standalone MySQL server on port 3306)
- **npm** or **pnpm**

---

### 1. Database Setup
1. Pastikan service MySQL sudah berjalan (misalnya klik **Start** pada MySQL di XAMPP Control Panel).
2. Periksa kredensial database di [`server/.env`](server/.env) *(sudah terkonfigurasi ke database `elingways`)*:
   ```ini
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=elingways
   ```

---

### 2. Install Dependensi
```bash
# Install dependensi frontend root
npm install

# Install dependensi backend
cd server && npm install && cd ..
```

---

### 3. Menjalankan Aplikasi

Jalankan di 2 terminal terpisah:

**Terminal 1 — Backend API (Port 5001):**
```bash
npm run server
```
> Database `elingways` dan seluruh tabel serta data akun admin demo akan dibuat otomatis saat server pertama kali dijalankan.

**Terminal 2 — Frontend Vite (Port 5173):**
```bash
npm run dev
```
Buka browser di: [http://localhost:5173/](http://localhost:5173/)

---

### 4. Build untuk Production
```bash
npm run build
```
Menghasilkan bundle statis teroptimasi di folder `dist/` dengan *code splitting* dan *lazy loading*.

---

## 🔑 Kredensial Demo Administrator

| Nama | Email | Role | Password |
|---|---|---|---|
| **Karin Sari Saputra** | `karin@ush.ac.id` | Program Manager / Admin | `password123` |
| **Super Administrator** | `superadmin@elingway.id` | Superadmin | `admin123` |

---

## 🛠️ Tech Stack
- **Frontend Framework:** React 19
- **Language:** TypeScript 5
- **Bundler:** Vite 8
- **Styling:** Tailwind CSS v4
- **Icons:** Lucide React
- **Backend Engine:** Node.js, Express, tsx
- **Database:** MySQL 8 / MariaDB (XAMPP Compatible)
- **Architecture:** MVC (Model - View - Controller)
