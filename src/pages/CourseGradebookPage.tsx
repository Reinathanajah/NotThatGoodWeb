import '../components/reports/reports.css'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'wouter'
import { AppShell } from '../components/layout/AppShell.tsx'
import { CourseGradebookTable } from '../components/reports/CourseGradebookTable.tsx'
import { GradebookSummaryStrip } from '../components/reports/GradebookSummaryStrip.tsx'
import { StatusBanner } from '../components/ui/StatusBanner.tsx'
import { useAuth } from '../context/authContextValue.ts'
import { useDocumentTitle } from '../hooks/useDocumentTitle.ts'
import { resolveCourseCover } from '../lib/courseAssets.ts'
import { fetchCourseGradebook } from '../services/gradesReportsApi.ts'
import type { CourseGradebookDto } from '../types/reports.ts'

export function CourseGradebookPage() {
  const { user } = useAuth()
  const params = useParams<{ id: string }>()
  const courseParam = params.id ?? ''
  const [reloadSeq, setReloadSeq] = useState(0)
  const [state, setState] = useState<{
    key: string
    data: CourseGradebookDto | null
    error: string | null
  }>({ key: '__init__', data: null, error: null })

  const activeKey = `${courseParam}::${reloadSeq}`
  const isLoading = state.key !== activeKey

  useDocumentTitle(state.data ? `${state.data.course.shortName} grades` : 'Course gradebook')

  useEffect(() => {
    if (!courseParam) return
    const controller = new AbortController()
    fetchCourseGradebook(courseParam, controller.signal).then(
      (data) => setState({ key: activeKey, data, error: null }),
      (err: unknown) => {
        if (controller.signal.aborted) return
        setState({
          key: activeKey,
          data: null,
          error: err instanceof Error ? err.message : 'Unable to load course gradebook',
        })
      },
    )
    return () => controller.abort()
  }, [activeKey, courseParam])

  const detail = state.data
  const visibleItems = detail
    ? user?.role === 'student'
      ? detail.items.filter((item) => !item.isHiddenFromStudents)
      : detail.items
    : []
  const cover = detail
    ? resolveCourseCover(detail.course.code, detail.course.title, detail.course.id)
    : null

  return (
    <AppShell>
      {isLoading ? (
        <StatusBanner variant="loading" title="Loading course gradebook" skeletonLines={4} />
      ) : state.error || !detail ? (
        <StatusBanner
          variant="error"
          title="Could not load course gradebook"
          message={state.error ?? 'Gradebook data is unavailable for this course.'}
          actionLabel="Retry"
          onAction={() => setReloadSeq((prev) => prev + 1)}
        />
      ) : (
        <div className="sf-stack">
          <nav aria-label="Gradebook breadcrumb">
            <ol className="cat-breadcrumb-list">
              <li className="cat-breadcrumb-item">
                <Link href="/grades">Grades overview</Link>
                <span aria-hidden="true">/</span>
              </li>
              <li className="cat-breadcrumb-item" aria-current="page">
                <span>{detail.course.shortName}</span>
              </li>
            </ol>
          </nav>

          <header className="gram-page-banner">
            {cover ? (
              <img
                src={cover.src}
                alt={cover.alt}
                width={1280}
                height={853}
                fetchPriority="high"
              />
            ) : null}
            <div className="gram-photo-scrim">
              <div className="dash-controls">
                <div className="sf-stack" style={{ gap: 'var(--space-1)', flex: '1 1 280px' }}>
                  <p className="tabular-nums" style={{ fontWeight: 700 }}>
                    {detail.course.code}
                  </p>
                  <h1 className="sf-heading-display">{detail.course.title}</h1>
                </div>
                <Link href="/grades" className="sf-btn sf-btn--secondary">
                  All grades
                </Link>
              </div>
            </div>
          </header>

          <GradebookSummaryStrip
            ariaLabel="Course total summary"
            metrics={[
              {
                label: 'Course total',
                value: detail.courseTotal.formattedGrade,
                hint: 'Weighted score across visible items',
              },
              {
                label: 'Letter grade',
                value: detail.courseTotal.letterGrade ?? '-',
              },
              {
                label: 'Graded items',
                value: `${detail.courseTotal.gradedItemsCount}/${detail.courseTotal.totalItemsCount}`,
              },
            ]}
          />

          {detail.materials && detail.materials.length > 0 ? (
            <section className="rep-materials-section" aria-labelledby="course-materials-heading">
              <div className="rep-section-rule">
                <h2 id="course-materials-heading" className="sf-heading-section">
                  Course Book &amp; Materials
                </h2>
              </div>
              <ul className="rep-materials-list">
                {detail.materials.map((mat) => {
                  const sizeMb = `${(mat.sizeBytes / (1024 * 1024)).toFixed(2)} MB`
                  return (
                    <li key={mat.fileId} className="rep-material-row">
                      <div className="rep-material-meta">
                        <span className="rep-pdf-tag">PDF</span>
                        <div className="sf-stack" style={{ gap: '2px' }}>
                          <strong className="rep-material-title">{mat.title}</strong>
                          <span className="sf-text-muted">
                            {mat.authorName ? `${mat.authorName} / ` : ''}
                            {mat.originalName} ({sizeMb})
                          </span>
                        </div>
                      </div>
                      <div className="rep-material-actions">
                        <a
                          href={mat.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="sf-btn sf-btn--primary"
                        >
                          Open PDF
                        </a>
                        <a
                          href={`${mat.downloadUrl}?download=1`}
                          className="sf-btn sf-btn--secondary"
                        >
                          Download
                        </a>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </section>
          ) : null}

          {visibleItems.length === 0 ? (
            <StatusBanner
              variant="empty"
              title="No published grade items yet"
              message="Assessments will appear here once configured by the instructor."
            />
          ) : (
            <CourseGradebookTable
              courseTitle={detail.course.title}
              courseId={detail.course.id}
              items={visibleItems}
            />
          )}
        </div>
      )}
    </AppShell>
  )
}
