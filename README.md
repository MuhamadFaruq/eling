# ELINGWAY - AI-powered Digital English Village

Modern Web Application for ELINGWAY (*AI-powered Digital English Village*), built with React 19, TypeScript, Vite, and Tailwind CSS using a structured **MVC (Model-View-Controller)** pattern.

---

## 🌟 Key Features & Dashboards

1. **Learner / Student Dashboard (`src/student/`)**:
   - **Hero Banner**: High-resolution campus backdrop with Alya character and custom motivational quote.
   - **Meet Eling AI Companion**: Interactive AI co-facilitator with *Practice* and *Reflect & Review* quick actions.
   - **My Learning Program**: Grid of enrolled courses (*Academic English Readiness, English for Discussion & Presentation, TOEFL Preparation, Cross-Cultural Communication*).
   - **My Progress**: Donut gauge (65% Overall), completed units, average score, and learning streak.
   - **Upcoming Activities**: Live class sessions, quizzes, and assignments.
   - **Structured Learning Path**: Step-by-step 5-stage progress timeline connected by an active vertical green progress line.

2. **Program Management Dashboard (`src/admin/`)**:
   - Overview metrics for program coordinators and academic admins.
   - Cohort progress monitoring across teachers, students, and staff.
   - Eling AI analytical insights.
   - Real-time submission activity logs.

3. **System Administration Dashboard (`src/superadmin/`)**:
   - Central node oversight for institutions (USH, SMAK PNK).
   - User demographic distribution.
   - Platform audit and system notifications.

4. **Interactive Navigation & Layout**:
   - Seamless, unified navbar and sidebar with no gaps.
   - Hamburger menu toggle with auto-expanding mini-rail on hover.
   - Floating bottom dock navigation (*Home, LearnSpace, Assessment Tasks, MasterFeedback, Meet Eling, My Progress*).
   - Instant role switcher to preview Student, Admin, and Superadmin dashboards.

---

## 📁 Project Architecture (MVC)

```
src/
├── student/                      # Student / Learner Module
│   ├── models/                   # Data types & mock datasets
│   ├── controllers/              # Custom hooks & interaction logic
│   └── views/                    # UI presentation & components
│       ├── StudentDashboardView.tsx
│       ├── LearningProgramView.tsx
│       └── components/
├── admin/                        # Institution Program Coordinator Module
│   ├── models/
│   ├── controllers/
│   └── views/
├── superadmin/                   # System Administrator Module
│   ├── models/
│   ├── controllers/
│   └── views/
├── components/                   # Shared Layout (Header, Sidebar, Dock)
├── types/                        # Global TypeScript interfaces
├── App.tsx                       # Root router & layout wrapper
└── main.tsx
```

---

## 🚀 Getting Started

### Prerequisites
- Node.js (v18 or higher recommended)
- npm or pnpm

### Installation
```bash
npm install
```

### Run Development Server
```bash
npm run dev
```
Open [http://localhost:5173/](http://localhost:5173/) in your browser.

### Build for Production
```bash
npm run build
```
Preview the production build:
```bash
npm run preview
```

---

## 🛠️ Tech Stack
- **Framework:** React 19
- **Language:** TypeScript
- **Bundler:** Vite 8
- **Styling:** Tailwind CSS v4
- **Icons:** Lucide React
- **Architecture:** MVC (Model - View - Controller)
