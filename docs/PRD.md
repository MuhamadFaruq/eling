# PRD — ELINGWAY Digital English Village LMS

| Field | Value |
| --- | --- |
| Product | ELINGWAY — AI-Powered Digital English Village |
| Document | Product Requirements Document (system plan) |
| Version | 2.1 (aligned with role RACI + Fase 1–4 implementation) |
| Scope | Single-institution demo today; schema supports `institution_id` for later multi-tenant |
| Stack | React 19, TypeScript, Vite, Tailwind CSS v4, Express, MySQL |
| Related | `README.md`, `server/tests/api.test.ts` (Fase 1–4), `server/src/db/initDb.ts` |

This PRD describes the **planned and currently wired** system. Where a surface is not built yet, the product rule is: show empty data or “not installed” — never fake success or invented KPI totals.

---

## 1. Problem & goal

Institutions need one campus LMS that covers:

1. Curriculum structure (programs → courses → units → learning content).
2. Live teaching (classes, schedules, attendance, teacher assignment).
3. Assessment and skill progress (six skills, exam sections, submissions).
4. Feedback loops (tutor MasterFeedback + optional AI draft under teacher ACC).
5. Monitoring (SMF: MOELAS, FUSPOEL, OSEL-OSE) and operational admin/superadmin control.

**Goal:** a local operational shell where Superadmin, institution Admin, Teacher (tutor), and Student work against the same MySQL data through role-scoped APIs.

---

## 2. Users & portals

| Portal | Code root | MySQL role | Primary jobs |
| --- | --- | --- | --- |
| Superadmin | `src/superadmin/` | `superadmin` | Curriculum owner: programs, courses, teachers, content, assessments, approvals, reports |
| Institution admin | `src/admin/` | `admin` | Operational owner: learners, class plotting, schedules, calendar, Zoom, grade downloads |
| Teacher | `src/teacher/` | `tutor` | Teaching owner: roster, groups, grading, feedback, skill view, proposals |
| Student | `src/student/` | `student` | Learner: LearnSpace, exams, submissions, MasterFeedback, progress, calendar |

Deep links: `?role=student|teacher|admin|superadmin`.

**Hard boundary:** Admin **does not** create or mutate the main course structure, learning materials, or assessment bank. Those remain Superadmin authority (enforced when `ENFORCE_RBAC=true`).

---

## 3. Role responsibilities (implementation RACI)

### 3.1 Superadmin (A)

| # | Responsibility | System mapping |
| --- | --- | --- |
| A1 | Create and manage courses (Course) | Course catalogue CRUD / ACC; admin may view only under RBAC |
| A2 | Decide which courses are available per program | Courses linked to SHINE / GLORY / TRIUMPH / EXCLUSIVE |
| A3 | Determine and manage teachers | User management + assign tutors to classes/courses |
| A4 | Create and manage program categories | Exactly four programs: SHINE, GLORY, TRIUMPH, EXCLUSIVE |
| A5 | Assign Program to students | `student_programs` (superadmin assign API) |
| A6 | Create and manage classes | Class management (with teacher assignment under Superadmin when RBAC on) |
| A7 | Manage learning materials | Watch & Explore, Gamified, Smartbook via `learning_contents` |
| A8 | Create and manage questions & assessments | Exam sections + question bank |
| A9 | Determine structure and order of test sections | `assessment_sections` order + navigation mode |
| A10 | Manage skills, units, and learning objectives | Units (`learning_objectives`, `skill_focus`); questions tagged by skill |
| A11 | Approve teacher submissions/proposals | `teacher_proposals` approve / reject |
| A12 | View all assessment results and learning reports | Superadmin analytics + shared report/grade surfaces |

### 3.2 Admin (B)

| # | Responsibility | System mapping |
| --- | --- | --- |
| B1 | Input and manage student data | Learners CRUD |
| B2 | Help teachers plot students into classes | Class roster / enrollment ops |
| B3 | Manage class schedules | Classes & scheduling |
| B4 | Determine the learning calendar | Academic calendar events |
| B5 | Create and manage Zoom schedules | `zoom_schedules` |
| B6 | Download student grade reports | Reports / CSV / live grade report |
| B7 | Support program & learning schedule operations | Ops helper — **no** curriculum structure mutation |

**Admin out of authority:** create/change main course structure, learning materials CMS, or assessment bank (403 under RBAC).

### 3.3 Teacher (C)

| # | Responsibility | System mapping |
| --- | --- | --- |
| C1 | View assigned classes and students | Teacher classes / roster |
| C2 | Determine or manage student groups | `student_groups` per class |
| C3 | Give feedback to students | MasterFeedback / feedback APIs |
| C4 | Correct student submissions | Submission review + grade |
| C5 | Grade assessments | Grade endpoint (objective + open responses) |
| C6 | View student skill progress | Teacher `GET /skill-progress` (six skills) |
| C7 | Send materials / changes / proposals to Superadmin for approval | `teacher_proposals` |

---

## 4. Core management modules

| Module | Owner | Behavior |
| --- | --- | --- |
| **Program Management** | Superadmin | Maintain the four program categories only |
| **Course Management** | Superadmin | Create/configure courses; bind to program; Admin read-only under RBAC |
| **Teacher Management** | Superadmin | Decide teachers for courses/classes |
| **Assign Program** | Superadmin | Set which program a student follows |
| **Class Management** | Superadmin (+ Admin ops) | Create classes from program/course; Admin helps roster & schedule |
| **Schedule Management** | Admin (primary) | Class schedules, academic calendar, Zoom; teacher consumes week grid |

Hierarchy: **Program → Course → Unit → Learning content**.

### 4.1 Four programs (canonical)

| Code | Name | Intent |
| --- | --- | --- |
| `SHINE` | SHINE Program | Foundational fluency |
| `GLORY` | GLORY Program | Intermediate academic communication |
| `TRIUMPH` | TRIUMPH Program | Advanced / test prep |
| `EXCLUSIVE` | EXCLUSIVE Program | Intensive coaching track |

---

## 5. Learning content structure

Three primary content types (`learning_contents.content_type`). All three are shown **by unit** so student navigation stays consistent.

### 5.1 Watch & Explore (`watch_explore`)

- Superadmin inputs video.
- Videos grouped by **program** and **unit**.
- Students can access and watch published videos.
- Completion progress is monitored (`student_unit_content_progress`).

### 5.2 Gamified Learning (`gamified`)

- Materials split by **unit**.
- Each unit has learning material; may use presentation (PPT).
- Quiz may be embedded mid-material (`embedded_quiz_json`).
- Student progress is recorded per unit (optional `quiz_score`).
- **UI note:** Gamified front page uses **unit structure as the main navigation**.

### 5.3 Smartbook (`smartbook`)

- Text content; optional video; optional audio.
- Usable for competence checks / quizzes.
- Organized by unit; multimodal learning models supported (`body_text`, `video_url`, `audio_url`, etc.).

### 5.4 Shared LearnSpace rules

- Superadmin publishes content per program/unit.
- Student LearnSpace lists **Published** unit contents only.
- Progress states: `not-started` / `in-progress` / `completed`.
- Sequential unlock within a content type: API rejects skip-ahead completion.

---

## 6. Skills & learning competence

Six primary skills:

1. **Listening** — understand audio  
2. **Reading** — read and comprehend text  
3. **Speaking** — oral production  
4. **Writing** — written production  
5. **Vocabulary** — lexical mastery  
6. **Grammar** — language form  

**Rules:**

1. Skill focus follows class/unit learning focus (`skill_focus` / program context).
2. Every question **must** have a skill category.
3. Questions may carry difficulty and contribute to skill progress weight.
4. System records student skill development from assessment results.
5. Skills are the basis for measuring ability and achievement (exactly **six** rows on skill-progress APIs).
6. Units and learning contents store **learning objectives** text for curriculum clarity.

---

## 7. Assessment & question types

Five primary assessment / item types:

1. **Multiple Choice**  
2. **Fill in the Blank**  
3. **Individual Assignment** — direct answer and/or file upload  
4. **Group Assignment** — direct answer and/or file upload; tied to student groups  
5. **Assessment Test / Task** — competence evaluation test/task  

### 7.1 Superadmin question management

Superadmin can:

- Create questions and set type  
- Set skill category  
- Set difficulty  
- Set score weight  
- Set correct answers (where objective)  
- Order questions  
- Configure **test sections** (`assessment_sections`)  
- Choose whether a section is **sequential** or **flexible** (event/need-based navigation)  
- Apply quiz ops: time limit, max attempts, passing score, shuffle, review policy  
- Publish lifecycle: `Draft` (hidden from students) → `Published` → `Archived`

### 7.2 Student exam UX

- See answered vs unanswered items  
- Move freely between questions when section mode allows  
- Auto-save temporary answers (`student_exam_drafts`)  
- Review answers before final submit  
- **Number card column** listing all test item numbers for jump/status  

After submit: objective items grade; skill breakdown returns on skill-progress.

---

## 8. Submission & feedback

### 8.1 Submission modes

1. **Direct Answer** — type the answer in the system.  
2. **File Upload** — document, image, audio, or other required file (`/api/files`).  

Supports individual or group assignment (`group_id` / `group_name`).

### 8.2 Human feedback (Teacher)

- Answer correction  
- Comments / messages  
- Result summary  
- Error explanation  
- Improvement recommendations  

### 8.3 AI Feedback (assistive, human-in-the-loop)

AI may:

1. Analyze the student answer  
2. Suggest corrections  
3. Summarize assessment results  
4. Suggest skill improvements  
5. Help the teacher draft feedback  

**Gate:** AI output is stored as `ai_feedback_status = ai_draft` and **must not** appear on the student payload until the teacher reviews/edits and grades (`approved`). Teacher retains final authority.

---

## 9. Delivery phases (Fase 1–4)

These phases are the system plan encoded in DB schema, controllers, and API tests.

### Fase 1 — Programs, units, assignment, proposals, RBAC

- Seed/maintain the four canonical programs.  
- Superadmin CRUD for **units** (title, learning objectives, skill focus).  
- Superadmin **assign program** to students.  
- Teacher **proposals**; Superadmin approve/reject.  
- With RBAC enforced, Admin **cannot** mutate assessment/course structure (403).

**Acceptance (test 39):** four codes; Admin POST assessment → 403; unit create + assign program + proposal approve succeed.

### Fase 2 — Unit learning content CMS & LearnSpace progress

- Publish `watch_explore` / `gamified` / `smartbook` per unit.  
- Student progress + sequential unlock.  

**Acceptance (test 40):** create three types → student sees them → complete gamified with score → progress reflects completed + quiz score.

### Fase 3 — Exam sections, 5 question types, 6 skills, draft & submit

- Section settings + five question types + skill tags.  
- Student draft auto-save + submit + six-skill progress.  

**Acceptance (test 41–43):** section + questions → draft → submit → skill breakdown; Draft hidden until Published.

### Fase 4 — Groups, dual submission, human-in-the-loop AI feedback

- Teacher student groups.  
- Direct answer and/or file upload; individual/group.  
- AI draft never leaked to student before teacher ACC.  

**Acceptance (test 42):** group → group submission → AI draft hidden → grade sets `approved`.

---

## 10. Cross-cutting product modules

### 10.1 Classes & scheduling

- Admin/Superadmin manage classes; **teacher assignment is Superadmin-controlled** when RBAC is enforced.  
- Schedules feed teacher week grid and student calendar.  
- Academic calendar + Zoom/meeting URLs on admin/ops side.

### 10.2 MasterFeedback

- Tutor/admin feedback linked to activities and learners.  
- Student views consume API data only (no mock merge).

### 10.3 SMF (Standardized Monitoring Framework)

| Instrument | Role |
| --- | --- |
| **MOELAS** | Assessment / analytics from stored quiz/exam/submission signals |
| **FUSPOEL** | Feedback usefulness / satisfaction / perception surveys |
| **OSEL-OSE** | Self-regulated learning & engagement surveys |

Empty averages are **0**, not invented percentages.

### 10.4 Announcements, help, reports

- Announcements, help tickets, grade/CSV reports from stored rows; KPIs/pagination use live lengths.

### 10.5 Meet Eling & LearnSpace extras

- Meet Eling chat uses program context when the model is available.  
- Studios beyond current chat/writing, full media village, and live gamified leaderboards are **out of current install** — UI must say so.

---

## 11. RBAC & security requirements

| Requirement | Behavior |
| --- | --- |
| Auth | JWT access + refresh; role claims drive `guardRoles` |
| Local demo | Role switcher may browse without token when `ENFORCE_RBAC` is off |
| Production intent | `ENFORCE_RBAC=true`; mutating routes require correct role |
| Curriculum mutation | Superadmin only (programs/courses/materials/assessments structure) |
| Teacher assignment | Superadmin assigns tutors to classes |
| Admin ops | Learners, schedules, calendar, Zoom, reports — not curriculum bank |
| Demo passwords | Seed-only; replace before public deploy |
| Audit | Sensitive actions write `audit_logs` |
| Uploads | Magic-byte validated via `/api/files` |

---

## 12. API surface (planned modules)

Base: `/api`

| Prefix | Responsibility |
| --- | --- |
| `/auth` | Login, refresh, me, logout, password flows |
| `/admin/*` | Learners, tutors view, classes, schedules, calendar, Zoom, SMF, reports, announcements, settings |
| `/teacher/*` | Dashboard, classes, schedules, submissions/grade, attendance, feedback, proposals, groups, skill-progress, AI draft |
| `/student/*` | LearnSpace, exams/drafts, submissions, skill progress, feedback, calendar, Meet Eling, announcements |
| `/superadmin/*` | Institutions, users, units, student-programs, proposals ACC, learning-contents, exam sections/questions, catalogue, system |
| `/files/*` | Authenticated upload/download |
| `/catalog/categories` | Shared category catalogue |
| `/docs` | Machine-readable capability summary |

---

## 13. Data honesty & unfinished UI

1. **No invented render-time metrics.**  
2. **No fake pagination totals.**  
3. **No silent buttons.** Wire to real navigation/API or show empty / “not installed”.  
4. **No fake success toasts** for features that did not persist.  
5. **Empty means empty.** No mock merge into live API results.

---

## 14. Out of scope (current release)

- Full multi-institution production ops and SSO.  
- Six Meet Eling studios as fully interactive products.  
- Complete video-village media pipeline and live gamified competition.  
- Automated backups UI and storage metering.  
- Replacing all seed/demo content for a public campus.

---

## 15. Success criteria

1. All four portals run against the same MySQL `elingways` database.  
2. Fase 1–4 API tests pass (`npm run test:api`).  
3. Role matrix A/B/C above is honored under RBAC.  
4. Canonical programs remain SHINE / GLORY / TRIUMPH / EXCLUSIVE.  
5. LearnSpace content types remain unit-navigated Watch & Explore / Gamified / Smartbook.  
6. Skill progress is six-dimensional; exam sections respect Draft/Published + quiz settings.  
7. Student exam UX supports draft, review, and full number-card navigation.  
8. AI feedback drafts never reach students before teacher approval.  
9. Admin UI KPIs/pagination reflect real data; unfinished controls stay explicit.

---

## 16. Traceability

| Area | Primary code anchors |
| --- | --- |
| Schema Fase 1–4 | `server/src/db/initDb.ts` |
| Superadmin curriculum/exams/content | `server/src/controllers/superadminController.ts` |
| Student LearnSpace / exams / submissions | `server/src/controllers/studentController.ts` |
| Teacher proposals / groups / AI draft / skill-progress | `server/src/controllers/teacherController.ts` |
| Admin RBAC + calendar/Zoom/reports | `server/src/routes/adminRoutes.ts`, `adminController.ts` |
| Question/skill validators | `server/src/validators/lmsValidators.ts` |
| Acceptance tests | `server/tests/api.test.ts` (cases 39–43+) |
| Portal apps | `src/superadmin/`, `src/admin/`, `src/teacher/`, `src/student/` |

### Coverage vs this implementation plan

| Plan area | PRD section | Status in codebase |
| --- | --- | --- |
| Superadmin A1–A12 | §3.1 | Wired (units, contents, exams, proposals, assign program, reports) |
| Admin B1–B7 + boundary | §3.2, §11 | Wired (learners, schedules, calendar, Zoom, reports; structure mutation blocked) |
| Teacher C1–C7 | §3.3 | Wired (roster, groups, grade, feedback, skill-progress, proposals) |
| Program/Course/Class/Schedule modules | §4 | Wired |
| Watch & Explore / Gamified / Smartbook by unit | §5 | Wired (Fase 2) |
| Six skills + learning objectives | §6 | Wired |
| Five question types + section order/nav | §7 | Wired (Fase 3) |
| Student draft / review / number card | §7.2 | API draft/submit wired; number-card UX on student exam UI |
| Submission direct + file; AI ACC | §8 | Wired (Fase 4) |
