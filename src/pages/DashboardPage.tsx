import { useEffect, useState } from 'react'
import { Link } from 'wouter'
import { AppShell } from '../components/layout/AppShell.tsx'
import { CourseShelfGrid } from '../components/reports/CourseShelfGrid.tsx'
import { StatusBanner } from '../components/ui/StatusBanner.tsx'
import { useAuth } from '../context/authContextValue.ts'
import { useDocumentTitle } from '../hooks/useDocumentTitle.ts'
import { fetchGradesOverview } from '../services/gradesReportsApi.ts'
import type { GradesOverviewDto } from '../types/reports.ts'

export function DashboardPage() {
  useDocumentTitle('Home')
  const { user } = useAuth()
  const canManage = user?.role !== 'student'
  const [reloadSeq, setReloadSeq] = useState(0)
  const [state, setState] = useState<{
    key: number
    data: GradesOverviewDto | null
    error: string | null
  }>({ key: -1, data: null, error: null })

  const loading = state.key !== reloadSeq

  useEffect(() => {
    const controller = new AbortController()
    fetchGradesOverview(undefined, controller.signal).then(
      (data) => setState({ key: reloadSeq, data, error: null }),
      (err: unknown) => {
        if (controller.signal.aborted) return
        setState({
          key: reloadSeq,
          data: null,
          error: err instanceof Error ? err.message : 'Unable to load enrolled courses',
        })
      },
    )
    return () => controller.abort()
  }, [reloadSeq])

  const courses = state.data?.courses ?? []

  return (
    <AppShell>
      <section className="gram-hero-grid" aria-label="Workspace highlights">
        <article className="gram-hero-main">
          <img
            src="/assets/photos/hero-reading.jpg"
            alt="University library reading room and study tables"
            width={1280}
            height={853}
            fetchPriority="high"
          />
          <div className="gram-photo-scrim">
            <h1 className="sf-heading-display">{user?.fullName ?? 'Member'}</h1>
            <p>
              {user?.username} ({user?.role ?? 'student'})
            </p>
            <div>
              <Link href="/grades" className="sf-btn sf-btn--primary">
                Open gradebooks
              </Link>
            </div>
          </div>
        </article>

        <div className="gram-hero-side">
          <Link href="/user/profile" className="gram-side-tile">
            <img
              src="/assets/photos/tile-profile.jpg"
              alt="Notebook, laptop, and coffee cup on a study desk"
              width={1280}
              height={853}
            />
            <div className="gram-photo-scrim">
              <h2 className="sf-heading-section" style={{ fontSize: 'var(--text-lg)' }}>
                Account &amp; Profile
              </h2>
              <p>Edit profile details and language preferences.</p>
            </div>
          </Link>

          <Link
            href={canManage ? '/reports/analytics/manage' : '/reports/analytics/student-progress'}
            className="gram-side-tile"
          >
            <img
              src="/assets/photos/tile-analytics.jpg"
              alt="Workstation displaying operational scheduling analytics"
              width={1280}
              height={853}
            />
            <div className="gram-photo-scrim">
              <h2 className="sf-heading-section" style={{ fontSize: 'var(--text-lg)' }}>
                {canManage ? 'Analytics & Catalog' : 'Learning Analytics'}
              </h2>
              <p>
                {canManage
                  ? 'Inspect course progress metrics and instructor report catalog.'
                  : 'Review progress trends and quiz topic accuracy across courses.'}
              </p>
            </div>
          </Link>
        </div>
      </section>

      <section className="sf-stack" aria-labelledby="courses-shelf-heading">
        <div className="gram-shelf-head">
          <h2 id="courses-shelf-heading" className="sf-heading-section">
            Enrolled Courses
          </h2>
          <Link href="/grades" className="sf-btn sf-btn--ghost">
            View full catalog
          </Link>
        </div>

        {loading ? (
          <StatusBanner variant="loading" title="Loading enrolled courses" skeletonLines={4} />
        ) : state.error ? (
          <StatusBanner
            variant="error"
            title="Could not load enrolled courses"
            message={state.error}
            actionLabel="Retry"
            onAction={() => setReloadSeq((n) => n + 1)}
          />
        ) : courses.length === 0 ? (
          <StatusBanner
            variant="empty"
            title="No enrolled courses"
            message="Courses enrolled under your account will appear on this shelf."
          />
        ) : (
          <CourseShelfGrid courses={courses} />
        )}
      </section>
    </AppShell>
  )
}
