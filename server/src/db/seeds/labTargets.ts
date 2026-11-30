import { and, eq, inArray } from 'drizzle-orm'
import { db } from '../index.js'
import { assignmentSubmissions, courseModules, courses, gradeItems, grades, users } from '../schema.js'

// Lab fixtures for the BFLA/BOPLA test target (see VULNERABILITIES.md).
// Idempotent: safe to run many times.
// - one submitted (not graded) assignment per student  -> target for BFLA-4
// - a released and a HIDDEN grade item with scores     -> target for BOPLA-4
const STUDENTS = ['student.demo', 'otnielkris', 'reinathanez']
const ASSIGNMENT_MOODLE_ID = 3213297 // "Case Study Submission Module 2", course 812679
const HIDDEN_ITEM_NAME = 'Midterm Exam (UNRELEASED - hidden from students)'

export async function seedLabTargets() {
  const [mod] = await db
    .select()
    .from(courseModules)
    .where(eq(courseModules.moodleModuleId, ASSIGNMENT_MOODLE_ID))
    .limit(1)
  const [lecturer] = await db.select().from(users).where(eq(users.username, 'instructor.networks'))
  if (!mod || !lecturer) {
    console.warn('Lab seed skipped: base course data not found (run npm run db:seed first).')
    return
  }
  const [course] = await db.select().from(courses).where(eq(courses.id, mod.courseId))
  const students = await db.select().from(users).where(inArray(users.username, STUDENTS))

  for (const s of students) {
    await db
      .insert(assignmentSubmissions)
      .values({
        assignmentModuleId: mod.id,
        userId: s.id,
        status: 'submitted',
        gradingStatus: 'not_graded',
        onlineText: `Case study answer submitted by ${s.fullName}.`,
        declarationAccepted: true,
        declarationAcceptedAt: new Date('2026-11-17T21:00:00+07:00'),
        submittedAt: new Date('2026-11-17T21:00:00+07:00'),
      })
      .onConflictDoNothing()
  }

  let [hidden] = await db
    .select()
    .from(gradeItems)
    .where(and(eq(gradeItems.courseId, course.id), eq(gradeItems.name, HIDDEN_ITEM_NAME)))
  if (!hidden) {
    ;[hidden] = await db
      .insert(gradeItems)
      .values({ courseId: course.id, name: HIDDEN_ITEM_NAME, maxGrade: '100.00', isHiddenFromStudents: true })
      .returning()
  }

  const scores = ['58.00', '91.50', '73.25']
  for (const [i, s] of students.entries()) {
    await db
      .insert(grades)
      .values({
        gradeItemId: hidden.id,
        userId: s.id,
        graderUserId: lecturer.id,
        score: scores[i % scores.length],
        feedback: 'Draft mark - not yet released to students.',
      })
      .onConflictDoNothing()
  }

  console.log(`Lab targets ready: assignment module ${mod.id}, hidden grade item ${hidden.id}, course ${course.id}`)
}
