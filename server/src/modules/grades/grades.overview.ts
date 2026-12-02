import { and, asc, eq, inArray } from 'drizzle-orm'
import { db } from '../../db/index.js'
import {
  academicTerms,
  courses,
  enrollments,
  gradeItems,
  grades,
} from '../../db/schema.js'
import {
  computeWeightedCourseGrade,
  formatGrade,
  getLetterGrade,
} from './grades.formatters.js'

export interface CourseFinalGradeSummary {
  finalGrade: number | null
  finalGradeStr: string | null
  visibleItems: Array<{ score: string | null; maxGrade: string; weight: string }>
}

/** Resolve course final grades using only non-hidden grade items whenever items exist. */
export async function resolveVisibleCoursesFinalGrades(
  userId: string,
  enrolledCourses: Array<{ courseId: number; cachedFinalGrade: string | null }>,
): Promise<Map<number, CourseFinalGradeSummary>> {
  const courseIds = enrolledCourses.map((c) => c.courseId)
  const itemsByCourse = new Map<
    number,
    Array<{ score: string | null; maxGrade: string; weight: string }>
  >()
  const coursesWithItems = new Set<number>()

  if (courseIds.length > 0) {
    const itemRows = await db
      .select({
        courseId: gradeItems.courseId,
        maxGrade: gradeItems.maxGrade,
        weight: gradeItems.weight,
        isHidden: gradeItems.isHiddenFromStudents,
        score: grades.score,
      })
      .from(gradeItems)
      .leftJoin(
        grades,
        and(eq(grades.gradeItemId, gradeItems.id), eq(grades.userId, userId)),
      )
      .where(inArray(gradeItems.courseId, courseIds))

    for (const item of itemRows) {
      coursesWithItems.add(item.courseId)
      if (item.isHidden) continue
      const list = itemsByCourse.get(item.courseId) ?? []
      list.push({ score: item.score, maxGrade: item.maxGrade, weight: item.weight })
      itemsByCourse.set(item.courseId, list)
    }
  }

  const result = new Map<number, CourseFinalGradeSummary>()
  for (const course of enrolledCourses) {
    const visibleItems = itemsByCourse.get(course.courseId) ?? []
    const liveWeighted = computeWeightedCourseGrade(visibleItems)
    const finalGradeStr = coursesWithItems.has(course.courseId)
      ? liveWeighted
      : (course.cachedFinalGrade ?? null)
    const finalGrade = finalGradeStr !== null ? Number(finalGradeStr) : null
    result.set(course.courseId, { finalGrade, finalGradeStr, visibleItems })
  }
  return result
}

export async function getGradesOverview(
  userId: string,
  options: { search?: string } = {},
) {
  const enrolledCourses = await db
    .select({
      courseId: courses.id,
      moodleCourseId: courses.moodleCourseId,
      code: courses.code,
      title: courses.title,
      shortName: courses.shortName,
      cachedFinalGrade: enrollments.cachedFinalGrade,
      termLabel: academicTerms.label,
    })
    .from(enrollments)
    .innerJoin(courses, eq(enrollments.courseId, courses.id))
    .leftJoin(academicTerms, eq(courses.termId, academicTerms.id))
    .where(and(eq(enrollments.userId, userId), eq(courses.visible, true)))
    .orderBy(asc(courses.title))

  const resolvedMap = await resolveVisibleCoursesFinalGrades(userId, enrolledCourses)

  const searchTerm = options.search?.toLowerCase()
  const mappedCourses = enrolledCourses
    .filter(
      (c) =>
        !searchTerm ||
        c.title.toLowerCase().includes(searchTerm) ||
        c.code.toLowerCase().includes(searchTerm),
    )
    .map((course) => {
      const resolved = resolvedMap.get(course.courseId) ?? {
        finalGrade: null,
        finalGradeStr: null,
        visibleItems: [],
      }

      return {
        courseId: course.courseId,
        moodleCourseId: course.moodleCourseId,
        code: course.code,
        title: course.title,
        shortName: course.shortName,
        termLabel: course.termLabel,
        finalGrade: resolved.finalGrade,
        formattedGrade: formatGrade(resolved.finalGradeStr),
        letterGrade: getLetterGrade(resolved.finalGrade),
        gradedItemsCount: resolved.visibleItems.filter((item) => item.score !== null).length,
        totalItemsCount: resolved.visibleItems.length,
      }
    })

  return {
    title: 'Courses I am taking',
    courses: mappedCourses,
    summary: {
      totalCourses: mappedCourses.length,
      gradedCourses: mappedCourses.filter((c) => c.finalGrade !== null).length,
    },
  }
}
