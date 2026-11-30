import { and, desc, eq } from 'drizzle-orm'
import { db } from '../../db/index.js'
import { assignmentSubmissions, gradeItems, grades } from '../../db/schema.js'
import { NotFoundError } from '../../utils/errors.js'
import { loadAuthorizedAssignment } from './assignments.access.js'

// VULN [BFLA-4]: grading is a lecturer function. loadAuthorizedAssignment()
// only proves the caller is *enrolled* in the course (students are enrolled too).
// The missing check is: enrollment.role must be 'lecturer' or 'ta'.
export async function gradeSubmission(
  graderUserId: string,
  rawModuleId: number,
  studentUserId: string,
  input: { score: number; feedback?: string },
) {
  const { mod, course, assignRow } = await loadAuthorizedAssignment(graderUserId, rawModuleId)

  const [submission] = await db
    .select()
    .from(assignmentSubmissions)
    .where(
      and(
        eq(assignmentSubmissions.assignmentModuleId, mod.id),
        eq(assignmentSubmissions.userId, studentUserId),
      ),
    )
    .orderBy(desc(assignmentSubmissions.attemptNumber))
    .limit(1)

  if (!submission) throw new NotFoundError('Submission not found for this student')

  let [item] = await db.select().from(gradeItems).where(eq(gradeItems.moduleId, mod.id)).limit(1)
  if (!item) {
    ;[item] = await db
      .insert(gradeItems)
      .values({ courseId: course.id, moduleId: mod.id, name: mod.title, maxGrade: assignRow.maxGrade })
      .returning()
  }

  const score = input.score.toFixed(2)
  const [grade] = await db
    .insert(grades)
    .values({ gradeItemId: item.id, userId: studentUserId, graderUserId, score, feedback: input.feedback ?? null })
    .onConflictDoUpdate({
      target: [grades.gradeItemId, grades.userId],
      set: { score, graderUserId, feedback: input.feedback ?? null, gradedAt: new Date() },
    })
    .returning()

  await db
    .update(assignmentSubmissions)
    .set({ gradingStatus: 'graded', lastModifiedAt: new Date() })
    .where(eq(assignmentSubmissions.id, submission.id))

  return { submissionId: submission.id, gradingStatus: 'graded', grade }
}
