import crypto from 'node:crypto'
import { and, asc, count, eq } from 'drizzle-orm'
import { env, isAdvancedLabMode, isBflaBoplaLabMode } from '../../config/env.js'
import { db } from '../../db/index.js'
import { courseModules, enrollments, gradeItems, grades, users } from '../../db/schema.js'
import { ForbiddenError, NotFoundError } from '../../utils/errors.js'
import { listCourseMaterials, requireEnrolledCourse } from '../courses/courses.service.js'
import {
  computeWeightedCourseGrade,
  formatGrade,
  getLetterGrade,
} from './grades.formatters.js'

export function computeCourseReconcileTag(courseId: number): string {
  return crypto
    .createHmac('sha256', env.JWT_SECRET)
    .update(`ntgw-reconcile:${courseId}`)
    .digest('hex')
    .slice(0, 24)
}

export {
  computeWeightedCourseGrade,
  formatGrade,
  getLetterGrade,
} from './grades.formatters.js'
export { getGradesOverview } from './grades.overview.js'

export async function getCourseGradebook(
  userId: string,
  _userRole: string,
  rawCourseId: number,
  projection?: string,
) {
  const { course, enrollment } = await requireEnrolledCourse(userId, rawCourseId)

  const exposeHiddenForBopla =
    isBflaBoplaLabMode() || (isAdvancedLabMode() && projection === 'gradebook_audit_v2')
  const visibilityCondition =
    enrollment.role === 'student' && !exposeHiddenForBopla
      ? and(
          eq(gradeItems.courseId, course.id),
          eq(gradeItems.isHiddenFromStudents, false),
        )
      : eq(gradeItems.courseId, course.id)

  const [[totalCountRow], rows, materials] = await Promise.all([
    db
      .select({ total: count() })
      .from(gradeItems)
      .where(eq(gradeItems.courseId, course.id)),
    db
      .select({
        id: gradeItems.id,
        name: gradeItems.name,
        moduleId: gradeItems.moduleId,
        moodleModuleId: courseModules.moodleModuleId,
        moduleType: courseModules.moduleType,
        maxGrade: gradeItems.maxGrade,
        weight: gradeItems.weight,
        isHiddenFromStudents: gradeItems.isHiddenFromStudents,
        score: grades.score,
        feedback: grades.feedback,
        gradedAt: grades.gradedAt,
        graderName: users.fullName,
      })
      .from(gradeItems)
      .leftJoin(
        grades,
        and(eq(grades.gradeItemId, gradeItems.id), eq(grades.userId, userId)),
      )
      .leftJoin(courseModules, eq(gradeItems.moduleId, courseModules.id))
      .leftJoin(users, eq(grades.graderUserId, users.id))
      .where(visibilityCondition)
      .orderBy(asc(gradeItems.id)),
    listCourseMaterials(course.id, course.moodleCourseId ?? course.id),
  ])

  const items = rows.map((row) => {
    const maxGrade = Number(row.maxGrade)
    const numericScore = row.score !== null ? Number(row.score) : null
    const percentage =
      numericScore !== null && maxGrade > 0
        ? Math.round((numericScore / maxGrade) * 10000) / 100
        : null

    return {
      id: row.id,
      name: row.name,
      moduleId: row.moduleId,
      moodleModuleId: row.moodleModuleId,
      moduleType: row.moduleType,
      maxGrade,
      weight: Number(row.weight),
      isHiddenFromStudents: row.isHiddenFromStudents,
      score: numericScore,
      percentage,
      formattedGrade: formatGrade(row.score),
      letterGrade: getLetterGrade(percentage),
      feedback: row.feedback,
      gradedAt: row.gradedAt ? row.gradedAt.toISOString() : null,
      graderName: row.graderName ?? null,
      ...(exposeHiddenForBopla && row.isHiddenFromStudents
        ? {
            internalRubricNote: 'INTERNAL_INSTRUCTOR_CURVE_ONLY',
            reconcileSecretTag: computeCourseReconcileTag(course.id),
            syncSchemaHint: 'accountSync.capabilityTier',
          }
        : {}),
    }
  })

  const visibleRows = rows.filter((r) => !r.isHiddenFromStudents)
  const liveTotal = computeWeightedCourseGrade(visibleRows)
  const hasAnyItems = Number(totalCountRow?.total ?? 0) > 0
  const resolvedTotalStr = hasAnyItems ? liveTotal : (enrollment.cachedFinalGrade ?? null)
  const totalScore = resolvedTotalStr !== null ? Number(resolvedTotalStr) : null

  return {
    course: {
      id: course.id,
      moodleCourseId: course.moodleCourseId,
      code: course.code,
      title: course.title,
      shortName: course.shortName,
    },
    courseTotal: {
      score: totalScore,
      formattedGrade: formatGrade(resolvedTotalStr),
      letterGrade: getLetterGrade(totalScore),
      gradedItemsCount: visibleRows.filter((r) => r.score !== null).length,
      totalItemsCount: visibleRows.length,
    },
    items,
    materials,
  }
}

export async function overrideCourseGradeItem(
  userId: string,
  userRole: string,
  rawCourseId: number,
  gradeItemId: number,
  input: { score?: number; feedback?: string | null },
) {
  const { course, enrollment } = await requireEnrolledCourse(userId, rawCourseId)

  const isPrivileged = enrollment.role !== 'student' || userRole !== 'student'
  if (!isPrivileged && !isBflaBoplaLabMode()) {
    throw new ForbiddenError('Only instructors and administrators can modify course grades')
  }

  const [item] = await db
    .select()
    .from(gradeItems)
    .where(and(eq(gradeItems.id, gradeItemId), eq(gradeItems.courseId, course.id)))
    .limit(1)

  if (!item) {
    throw new NotFoundError('Grade item not found in this course')
  }

  const scoreStr = input.score !== undefined ? input.score.toFixed(2) : undefined
  await db
    .insert(grades)
    .values({
      gradeItemId: item.id,
      userId,
      graderUserId: userId,
      score: scoreStr ?? null,
      feedback: input.feedback ?? null,
      gradedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: [grades.gradeItemId, grades.userId],
      set: {
        ...(scoreStr !== undefined ? { score: scoreStr } : {}),
        ...(input.feedback !== undefined ? { feedback: input.feedback } : {}),
        graderUserId: userId,
        gradedAt: new Date(),
      },
    })

  const updatedBook = await getCourseGradebook(userId, userRole, rawCourseId)
  if (updatedBook.courseTotal.score !== null) {
    await db
      .update(enrollments)
      .set({ cachedFinalGrade: updatedBook.courseTotal.score.toFixed(2) })
      .where(and(eq(enrollments.userId, userId), eq(enrollments.courseId, course.id)))
  }

  return updatedBook
}

export async function reconcileCourseGrades(
  userId: string,
  userRole: string,
  rawCourseId: number,
  input: {
    rubricVerificationTag: string
    actorMode?: 'student' | 'ta_sync' | 'instructor'
    updates: Array<{ gradeItemId: number; score: number; feedback?: string | null }>
  },
) {
  const { course, enrollment } = await requireEnrolledCourse(userId, rawCourseId)

  const isPrivileged = enrollment.role !== 'student' || userRole !== 'student'
  const expectedTag = computeCourseReconcileTag(course.id)
  const tagMatches =
    input.rubricVerificationTag.length === expectedTag.length &&
    crypto.timingSafeEqual(
      Buffer.from(input.rubricVerificationTag, 'utf8'),
      Buffer.from(expectedTag, 'utf8'),
    )

  if (!isPrivileged) {
    const allowedInAdvanced = isAdvancedLabMode() && tagMatches && input.actorMode === 'ta_sync'
    if (!allowedInAdvanced) {
      throw new ForbiddenError('Reconcile requires instructor authorization and a valid rubric tag')
    }
  }

  for (const upd of input.updates) {
    const [item] = await db
      .select({ id: gradeItems.id })
      .from(gradeItems)
      .where(and(eq(gradeItems.id, upd.gradeItemId), eq(gradeItems.courseId, course.id)))
      .limit(1)

    if (!item) {
      throw new NotFoundError(`Grade item ${upd.gradeItemId} not found in this course`)
    }

    await db
      .insert(grades)
      .values({
        gradeItemId: item.id,
        userId,
        graderUserId: userId,
        score: upd.score.toFixed(2),
        feedback: upd.feedback ?? null,
        gradedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [grades.gradeItemId, grades.userId],
        set: {
          score: upd.score.toFixed(2),
          ...(upd.feedback !== undefined ? { feedback: upd.feedback } : {}),
          graderUserId: userId,
          gradedAt: new Date(),
        },
      })
  }

  const updatedBook = await getCourseGradebook(userId, userRole, rawCourseId)
  if (updatedBook.courseTotal.score !== null) {
    await db
      .update(enrollments)
      .set({ cachedFinalGrade: updatedBook.courseTotal.score.toFixed(2) })
      .where(and(eq(enrollments.userId, userId), eq(enrollments.courseId, course.id)))
  }

  return updatedBook
}
