import { Link } from 'wouter'
import { resolveCourseCover } from '../../lib/courseAssets.ts'
import type { GradesOverviewCourseDto } from '../../types/reports.ts'

export function CourseShelfGrid({ courses }: { courses: GradesOverviewCourseDto[] }) {
  return (
    <div className="gram-shelf-grid">
      {courses.map((course) => {
        const gradesHref = `/courses/${course.moodleCourseId ?? course.courseId}/grades`
        const cover = resolveCourseCover(course.code, course.title, course.courseId)
        return (
          <Link key={course.courseId} href={gradesHref} className="gram-book-card">
            <div className="gram-book-cover">
              <img
                src={cover.src}
                alt={cover.alt}
                width={400}
                height={300}
                loading="lazy"
              />
            </div>
            <div className="gram-book-body">
              <span className="gram-book-code">{course.code}</span>
              <span className="gram-book-title">{course.title}</span>
              {course.termLabel ? (
                <span className="sf-text-muted">{course.termLabel}</span>
              ) : null}
              <div className="gram-book-foot tabular-nums">
                <span className="sf-text-muted">
                  {course.gradedItemsCount}/{course.totalItemsCount} graded
                </span>
                <span className="gram-book-grade">
                  {course.letterGrade
                    ? `${course.formattedGrade} (${course.letterGrade})`
                    : course.formattedGrade}
                </span>
              </div>
            </div>
          </Link>
        )
      })}
    </div>
  )
}
