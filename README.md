# ELINGWAY — AI-Powered Digital English Village

Learning management app for one institution, with four portals: student, teacher, institution admin, and superadmin. The database schema can store `institution_id`, but day-to-day use is a single-campus demo.

**Status:** local multi-portal shell wired to MySQL APIs. Not production-ready. Login is optional unless `ENFORCE_RBAC=true`, demo passwords are fixed, and the full 40-page product mockup (video village, six Meet Eling studios, SSO, backups, multi-institution ops) is not built. Controls that have no backend say so (empty list or “not installed”) instead of fake success.

Stack: React 19, TypeScript, Vite, Tailwind CSS v4, Express, MySQL. Frontend and API use Model-View-Controller folders.

**Product plan:** see [`docs/PRD.md`](docs/PRD.md) (portals, Fase 1–4, RBAC, SMF, honesty rules).

---

## What works in the local demo

These flows read and write MySQL. Empty data stays empty (0, “Not set”, or an empty state). List KPIs, donuts, and table pagination use live row counts — not inflated mock totals.

### Student (`src/student/`)

- Home, learning program, assessments, MasterFeedback, progress, announcements, and help tickets.
- **LearnSpace** lists published unit content. Inside one content type, the first item is open. Later items stay locked until the previous item is completed. The API rejects a progress update that skips ahead.
- **Calendar** loads the signed-in student’s class sessions, assessment due dates, and academic events. Week and month arrows move the real date.
- **Meet Eling** chat and writing helpers call the AI endpoint when available; otherwise the UI reports failure. Attachment and chat-menu extras that are not built show an honest note.
- Navigation helpers (`navigateTo`) connect cards and sidebars to real portal tabs. Feedback lists and announcements do not merge sample rows into live API data.
- Gamified comprehension stays empty until games are connected. Learning analytics totals and heatmaps follow `timeSpentData` when present.

### Teacher (`src/teacher/`)

- Dashboard, class list, roster, materials, grading, attendance, and feedback.
- **Schedule** is a week grid of stored `teaching_schedules`. Days are columns, hours are rows. Week arrows move the week. Empty weeks stay empty. From a session the teacher can open the meeting link or attendance for that class and date.
- Dashboard KPIs, classes, submissions, and feedback history start empty and fill from the teacher API (no seed list rendered as live).
- Teachers do not get academic-calendar CRUD (terms, holidays, Zoom setup). Those stay on the admin side.

### Institution admin (`src/admin/`)

- Learners, tutors, classes & scheduling, assessments, MasterFeedback, SMF monitoring, announcements, settings, help, course content, and CSV / grade reports.
- Class save writes the teacher schedule and the student calendar. Academic ops and live grade report panels use API data when available.
- **SMF** live scores average stored quiz, exam, submission, and survey rows. An empty average is 0. Follow-ups name the learner, reason, and next action.
- Table footers use shared `TablePagination`: page buttons, per-page size, and “Showing X–Y of Z” come from the filtered list length.
- Stat cards and sidebar donuts recompute from loaded learners, tutors, assessments, feedback, announcements, courses, and SMF live counts.

### Superadmin (`src/superadmin/`)

- Institutions, users, programs catalogue, content management, course approval, assessment library, classes (with teacher assignment), SMF, analytics, helpdesk, settings, and audit logs.
- A course reaches the student LearnSpace only after approval.
- Table controls paginate the real filtered rows (no `virtualTotal` mock). KPI cards and dashboard counts use live list lengths / status breakdowns.

---

## Honesty rules for unfinished UI

- Prefer real write/read paths. If a control has no API, show empty data or a short “not installed” note — never a fake success toast.
- Do not inflate pagination totals or KPI baselines beyond the rows actually loaded.
- Help FAQs / guides may remain static documentation copy; tickets and metrics still come from the API when present.

---

## Not production

Do not deploy this tree as a live campus system until the items below are done.

- Set `ENFORCE_RBAC=true`. Today, `guardRoles` allows the request when there is no user and that flag is off, so the header role switcher can browse APIs without a token. A request that already carries a token is role-checked.
- Replace demo passwords. Seeded accounts use `admin123`, `password123`, `tutor123`, and `student123`. With `NODE_ENV=production` and `ALLOW_DEMO_SEED` unset, startup skips demo users and demo table rows.
- Replace remaining seed-only model files and unfinished product surfaces (full LearnSpace media, six Meet Eling studios, SSO, storage metering, backups, real multi-institution operations).
- Run the API suite against a database you can reset. `server/tests/api.test.ts` talks to a live API and writes rows.

---

## Backend (`server/`)

Express, TypeScript, Zod, and MySQL database `elingways`.

- `server/src/db/initDb.ts` creates the database and tables on startup.
- JWT access and refresh tokens, password reset tokens, Zod validation, upload signature checks, and `audit_logs`.
- Routes: `/api/auth`, `/api/admin`, `/api/teacher`, `/api/student`, `/api/superadmin`, `/api/files`, `/api/catalog`.
- Demo seed runs unless `NODE_ENV=production` and `ALLOW_DEMO_SEED` is not `true`.

---

## Project layout

```text
Elingways_New_Template/
├── docs/
│   └── PRD.md                   # Product requirements / system plan
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── db/                  # initDb.ts
│   │   ├── middlewares/         # auth.ts (guardRoles)
│   │   ├── routes/
│   │   ├── services/
│   │   └── validators/
│   ├── tests/api.test.ts
│   └── .env
├── src/
│   ├── admin/
│   ├── student/
│   ├── superadmin/
│   ├── teacher/
│   ├── App.tsx
│   └── main.tsx
├── package.json
└── vite.config.ts
```

---

## Getting started

### Prerequisites

- Node.js 18+
- MySQL 8 or MariaDB on port 3306
- npm


Leave `ENFORCE_RBAC` unset or `false` for the local role switcher. Set `ENFORCE_RBAC=true` when every request must carry a token. See `.env.docker.example`.

### 2. Install

```bash
npm install
cd server && npm install && cd ..
```

### 3. Run

Terminal 1, API on port 5001:

```bash
npm run server
```

The first start creates `elingways`, the tables, and the demo accounts.

Terminal 2, Vite on port 5173:

```bash
npm run dev
```

Open [http://localhost:5173/](http://localhost:5173/).

Role deep links: `?role=student`, `?role=teacher`, `?role=admin`, `?role=superadmin`. The app logs into the demo account for that role before it renders the portal, so the previous user’s token is not reused.

### 4. API tests

With the API on port 5001:

```bash
npm run test:api
```

The suite hits the running server and MySQL. It is not an isolated unit suite.

### 5. Build

```bash
npm --prefix server run build
npm run build
```

For a build that hides demo login shortcuts and the header role switcher, set `VITE_DEMO_MODE=false`. Also set `ENFORCE_RBAC=true` on the API. Hiding the switcher alone does not lock the routes.

---

## Demo accounts

Local seed only. Do not reuse these passwords on a public host.

| Role | Name | Email | Password |
| :--- | :--- | :--- | :--- |
| Superadmin | Super Administrator | `superadmin@elingway.id` | `admin123` |
| Institution admin | Karin Sari Saputra | `karin@ush.ac.id` | `password123` |
| Teacher | Dr. Maya Lin, M.Hum. | `maya@tutor.ush.ac.id` | `tutor123` |
| Student | Rina Wijaya | `rina@student.ush.ac.id` | `student123` |

The teacher role in the UI is `tutor` in MySQL.

---

## Tech stack

- Frontend: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React
- Backend: Node.js, Express, TypeScript, Zod, JWT, Multer, tsx
- Database: MySQL 8 or MariaDB
- Tests: Node test runner via `npm run test:api`
