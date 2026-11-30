# SilverFour LMS — BFLA & BOPLA Security Testing Report

> **Branch:** `vulnerable-bfla-bopla` (baseline secure version remains on `main`)  
> **Scope:** Educational API authorization test target built by the project team for testing **OWASP API5:2023 — Broken Function Level Authorization (BFLA)** and **OWASP API3:2023 — Broken Object Property Level Authorization (BOPLA)**.  
> **Warning:** Run this branch strictly in an isolated local environment (`localhost`). Do not deploy `vulnerable-bfla-bopla` to public hosting.

---

## 1. Architectural Overview & Why `main` Needed Changes

On the `main` branch, SilverFour LMS only exposed student self-service routes, validated request payloads strictly with Zod (stripping unknown fields), projected explicit database columns on user queries, filtered hidden grade items for students, and sanitized quiz questions before sending them to clients.

To support meaningful authorization testing on `vulnerable-bfla-bopla`, we introduced **8 intentional authorization defects** (4 BFLA + 4 BOPLA) across existing and newly added LMS features, plus deterministic seed fixtures and an automated verification script (`npm run test:lab`).

### Test Accounts (Seeded in PostgreSQL)
| Username | Password | Global Role (`users.role`) | Course `812679` Role (`enrollments.role`) |
|---|---|---|---|
| `student.demo` | `Password123!` | `student` | `student` |
| `reinathanez` | `reinathan123` | `student` | `student` |
| `otnielkris` | `otniel123` | `student` | `student` |
| `instructor.networks` | `Password123!` | `lecturer` | `lecturer` |
| `admin.silverfour` | `Password123!` | `admin` | *(not enrolled)* |

---

## 2. Broken Function-Level Authorization (BFLA — OWASP API5:2023)

BFLA occurs when an API authenticates the caller (`requireAuth`) but fails to verify whether the caller's role is permitted to invoke an administrative or instructor-level function.

### Summary of BFLA Cases
| ID | Endpoint | Intended Role | Actual Check Implemented | Impact |
|---|---|---|---|---|
| **BFLA-1** | `GET /api/v1/admin/users` | `admin` | `requireAuth` only | Any authenticated student can list the entire user directory (emails, roles, student IDs, active flags). |
| **BFLA-2** | `PATCH /api/v1/admin/users/:id/role` | `admin` | `requireAuth` only | Any authenticated student can modify user roles, including promoting an account to `admin` or `lecturer`. |
| **BFLA-3** | `DELETE /api/v1/admin/users/:id` | `admin` | `requireAuth` only | Any authenticated student can deactivate accounts (`isActive = false`) and revoke active sessions. |
| **BFLA-4** | `PUT /api/v1/assignments/:moduleId/submissions/:userId/grade` | `lecturer` / `ta` (course enrollment) | Course enrollment check only (`student` passes) | Enrolled students can call the instructor grading function to set scores and feedback on submissions. |

### Root Cause & Code Changes (BFLA)

#### 2.1 Administrative User Management (`BFLA-1`, `BFLA-2`, `BFLA-3`)
- **Files added/changed:**
  - `server/src/modules/admin/admin.service.ts` *(new)*
  - `server/src/modules/admin/admin.routes.ts` *(new)*
  - `server/src/app.ts` *(mounted `/api/v1/admin`)*
- **Why it is vulnerable:**  
  `server/src/middleware/auth.ts` populates `req.auth = { userId, role, sessionId, tokenJti }`, but `adminRouter` only applies `adminRouter.use(requireAuth)` without checking `req.auth.role === 'admin'`. Express treats authentication ("who you are") as sufficient to reach the route handlers, omitting function-level role enforcement ("what functions you may call").
- **Expected secure fix:**  
  Add a `requireRole('admin')` middleware on `adminRouter` that throws `ForbiddenError` (`403`) whenever `req.auth?.role !== 'admin'`.

#### 2.2 Instructor Assignment Grading (`BFLA-4`)
- **Files added/changed:**
  - `server/src/modules/assignments/assignments.grading.ts` *(new)*
  - `server/src/modules/assignments/assignments.routes.ts` *(added `PUT /:moduleId/submissions/:userId/grade`)*
  - `server/src/modules/assignments/assignments.schemas.ts` *(added `gradeSubmissionParamsSchema`, `gradeSubmissionBodySchema`)*
- **Why it is vulnerable:**  
  `gradeSubmission()` calls `loadAuthorizedAssignment(graderUserId, rawModuleId)`, which internally calls `requireEnrolledCourse()`. That helper verifies that the caller has a row in `enrollments` for the course, **not** what `enrollment.role` is. Because students have `enrollment.role = 'student'` in the same course (`812679`, module `3213297` / internal ID `7`), a student passes the check and executes instructor grading logic.
- **Expected secure fix:**  
  Check `if (!['lecturer', 'ta'].includes(enrollment.role) && callerGlobalRole !== 'admin') throw new ForbiddenError('Only course instructors may grade submissions')`.

---

## 3. Broken Object Property-Level Authorization (BOPLA — OWASP API3:2023)

BOPLA combines two property-level flaws:
1. **Mass Assignment** — allowing a caller to write object properties they are not authorized to modify.
2. **Excessive Data Exposure** — returning object properties (or sub-items gated by a visibility property) that the caller is not authorized to read.

### Summary of BOPLA Cases
| ID | Endpoint | Flaw Category | Unauthorized Properties Exposed / Writable |
|---|---|---|---|
| **BOPLA-1** | `PATCH /api/v1/users/me/profile` | Mass Assignment (write) | `role`, `privateFilesQuotaBytes`, `isActive`, `studentIdNumber`, `email` |
| **BOPLA-2** | `GET /api/v1/users/:id` | Excessive Data Exposure (read) | `passwordHash`, `email` (ignoring `emailVisibility`), `privateFilesQuotaBytes`, `isActive`, `studentIdNumber` |
| **BOPLA-3** | `GET /api/v1/quizzes/:moduleId` | Excessive Data Exposure (read) | `questions[].correctIndex` (quiz answer key returned prior to submission) |
| **BOPLA-4** | `GET /api/v1/courses/:id/grades` | Property Visibility Bypass (read) | Gradebook rows with `isHiddenFromStudents = true` (unreleased exam scores & draft feedback) |

### Root Cause & Code Changes (BOPLA)

#### 3.1 Profile Mass Assignment (`BOPLA-1`)
- **Files changed:**
  - `server/src/modules/users/users.schemas.ts`
  - `server/src/modules/users/users.service.ts`
- **What changed & why it is vulnerable:**  
  1. In `users.schemas.ts`, `.passthrough()` was added to `updateProfileSchema`. On `main`, Zod stripped any JSON keys outside the 6 editable profile fields (`fullName`, `emailVisibility`, `country`, `city`, `timezone`, `preferredLang`). With `.passthrough()`, extra keys survive validation inside `req.body`.
  2. In `users.service.ts`, the explicit 6-field allowlist in `updateUserProfile()` was replaced with a loop over `getTableColumns(users)` that copies every matching key (except `id`) into `.set(updates)`. A student updating their own profile (`userId` is legitimately theirs) can now write privileged columns like `"role": "admin"` or `"privateFilesQuotaBytes": 9999999999`.
- **Expected secure fix:**  
  Remove `.passthrough()` (or use `.strict()`) in `updateProfileSchema` and explicitly map only user-editable fields in `updateUserProfile()`.

#### 3.2 Full User Row Serialization (`BOPLA-2`)
- **Files changed:**
  - `server/src/modules/users/users.routes.ts` *(added `GET /:id`)*
  - `server/src/modules/users/users.controller.ts` *(added `handleGetPublicProfile`)*
  - `server/src/modules/users/users.service.ts` *(added `getPublicProfileById`)*
- **What changed & why it is vulnerable:**  
  Compare `findUserBaseProfile()` in `users.repository.ts` (which selects safe columns explicitly) with `getPublicProfileById()`, which executes `db.select().from(users).where(eq(users.id, targetUserId))` and serializes the raw database entity directly into JSON. This leaks `passwordHash` (bcrypt hash), private emails regardless of `emailVisibility`, storage quota settings, and account status.
- **Expected secure fix:**  
  Project a public DTO (`id`, `username`, `fullName`, `role`, and `email` conditionally based on `emailVisibility`) and never return `passwordHash`.

#### 3.3 Unsanitized Quiz Answer Key (`BOPLA-3`)
- **Files changed:**
  - `server/src/modules/quizzes/quizzes.service.ts`
- **What changed & why it is vulnerable:**  
  When starting an attempt (`quizzes.attempts.ts`), questions are passed through `sanitizeQuestions(quizRow.questionsJson)` to strip `correctIndex`. However, `getQuizDetail()` (`GET /api/v1/quizzes/:moduleId`) was modified to include `questions: quizRow.questionsJson` directly in its response without calling `sanitizeQuestions()`. Any enrolled student inspecting the network response for `/api/v1/quizzes/5` or `/api/v1/quizzes/15` receives `correctIndex` for every question.
- **Expected secure fix:**  
  Omit `questions` from the pre-attempt summary endpoint, or pass them through `sanitizeQuestions()` until an attempt is graded.

#### 3.4 Unenforced `isHiddenFromStudents` Property on Grade Items (`BOPLA-4`)
- **Files changed:**
  - `server/src/modules/grades/grades.service.ts`
- **What changed & why it is vulnerable:**  
  On `main`, `getCourseGradebook()` filtered out rows where `gradeItems.isHiddenFromStudents` was `true` whenever `userRole === 'student'`. On `vulnerable-bfla-bopla`, `visibilityCondition` was simplified to `eq(gradeItems.courseId, course.id)` for all roles. Students querying `GET /api/v1/courses/812679/grades` receive the unreleased `"Midterm Exam (UNRELEASED - hidden from students)"` grade item, its draft score, and draft lecturer feedback.
- **Expected secure fix:**  
  Restore the role-aware property filter (`and(eq(gradeItems.courseId, course.id), eq(gradeItems.isHiddenFromStudents, false))`) when `userRole === 'student'` and `enrollment.role === 'student'`.

---

## 4. Seeded Lab Fixtures & Verification Suite

To make every case immediately testable without manual setup:

- `server/src/db/seeds/labTargets.ts` & `server/src/db/seedLab.ts` (`npm run db:seed:lab`, also called by `npm run db:seed`):
  - Seeds ungraded student submissions on assignment module `3213297` (`moduleId = 7`, course `812679`) for `student.demo`, `otnielkris`, and `reinathanez` (used by **BFLA-4**).
  - Seeds a hidden grade item (`isHiddenFromStudents = true`) with draft marks and feedback in course `812679` (used by **BOPLA-4**).
- `server/src/tests/lab.authz.smoke.ts` (`npm run test:lab`):
  - Logs in as `student.demo` (`role = 'student'`), verifies all 8 BFLA/BOPLA cases against a live Express + PostgreSQL instance, and resets modified database rows afterward so manual testing always starts from a clean state.

### Quick Verification Commands

```powershell
# 1. Seed lab fixtures (safe to run multiple times)
npm run db:seed:lab

# 2. Run automated verification of all 8 BFLA & BOPLA cases
npm run test:lab

# 3. Compare everything changed vs the secure main branch
git diff main
```
