import '../components/reports/reports.css'
import { useEffect, useState } from 'react'
import { useSearch } from 'wouter'
import { AppShell } from '../components/layout/AppShell.tsx'
import { CourseShelfGrid } from '../components/reports/CourseShelfGrid.tsx'
import { GradebookSummaryStrip } from '../components/reports/GradebookSummaryStrip.tsx'
import { GradesOverviewTable } from '../components/reports/GradesOverviewTable.tsx'
import { StatusBanner } from '../components/ui/StatusBanner.tsx'
import { useDocumentTitle } from '../hooks/useDocumentTitle.ts'
import { fetchGradesOverview } from '../services/gradesReportsApi.ts'
import type { GradesOverviewDto } from '../types/reports.ts'

export function GradesOverviewPage() {
  useDocumentTitle('Grades overview')
  const searchStr = useSearch()
  const urlQuery = new URLSearchParams(searchStr).get('q') ?? ''
  const [trackedUrlQuery, setTrackedUrlQuery] = useState(urlQuery)
  const [searchInput, setSearchInput] = useState(urlQuery)
  const [debouncedSearch, setDebouncedSearch] = useState(urlQuery.trim())
  const [viewMode, setViewMode] = useState<'shelf' | 'table'>('shelf')
  const [reloadSeq, setReloadSeq] = useState(0)
  const [state, setState] = useState<{
    key: string
    data: GradesOverviewDto | null
    error: string | null
  }>({ key: '__init__', data: null, error: null })

  if (trackedUrlQuery !== urlQuery) {
    setTrackedUrlQuery(urlQuery)
    setSearchInput(urlQuery)
    setDebouncedSearch(urlQuery.trim())
  }

  const activeKey = `${debouncedSearch}::${reloadSeq}`
  const isLoading = state.key !== activeKey

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 200)
    return () => window.clearTimeout(timer)
  }, [searchInput])

  useEffect(() => {
    const controller = new AbortController()
    fetchGradesOverview(debouncedSearch, controller.signal).then(
      (data) => setState({ key: activeKey, data, error: null }),
      (err: unknown) => {
        if (controller.signal.aborted) return
        setState({
          key: activeKey,
          data: null,
          error: err instanceof Error ? err.message : 'Unable to load grades overview',
        })
      },
    )
    return () => controller.abort()
  }, [activeKey, debouncedSearch])

  const courses = state.data?.courses ?? []

  return (
    <AppShell>
      <header className="gram-page-banner">
        <img
          src="/assets/photos/course-textbooks.jpg"
          alt="Academic books arranged on a library shelf"
          width={1280}
          height={853}
          fetchPriority="high"
        />
        <div className="gram-photo-scrim">
          <h1 className="sf-heading-display">{state.data?.title ?? 'Courses I am taking'}</h1>
          <p>
            Final course grades and assessed progress across your active enrollments.
          </p>
        </div>
      </header>

      <div className="dash-controls">
        <div className="dash-search-wrap" style={{ flex: '1 1 260px', maxWidth: '420px' }}>
          <label htmlFor="grades-course-search" className="sr-only">
            Filter grades by course code or title
          </label>
          <input
            id="grades-course-search"
            type="search"
            className="dash-search-input"
            placeholder="Filter courses by code or name..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>

        <div className="sf-row" style={{ gap: 'var(--space-2)' }}>
          {searchInput ? (
            <button
              type="button"
              className="sf-btn sf-btn--ghost"
              onClick={() => {
                setSearchInput('')
                setDebouncedSearch('')
              }}
            >
              Clear filter
            </button>
          ) : null}
          <button
            type="button"
            className={`sf-btn ${viewMode === 'shelf' ? 'sf-btn--primary' : 'sf-btn--secondary'}`}
            aria-pressed={viewMode === 'shelf'}
            onClick={() => setViewMode('shelf')}
          >
            Shelf view
          </button>
          <button
            type="button"
            className={`sf-btn ${viewMode === 'table' ? 'sf-btn--primary' : 'sf-btn--secondary'}`}
            aria-pressed={viewMode === 'table'}
            onClick={() => setViewMode('table')}
          >
            Table view
          </button>
        </div>
      </div>

      {state.data ? (
        <GradebookSummaryStrip
          ariaLabel="Overall grade summary"
          metrics={[
            { label: 'Enrolled courses', value: String(state.data.summary.totalCourses) },
            { label: 'Courses with published grades', value: String(state.data.summary.gradedCourses) },
            { label: 'Courses shown', value: String(courses.length) },
          ]}
        />
      ) : null}

      {isLoading ? (
        <StatusBanner variant="loading" title="Loading course grades" skeletonLines={4} />
      ) : state.error ? (
        <StatusBanner
          variant="error"
          title="Could not load grades overview"
          message={state.error}
          actionLabel="Retry"
          onAction={() => setReloadSeq((n) => n + 1)}
        />
      ) : courses.length === 0 ? (
        <StatusBanner
          variant="empty"
          title="No matching courses"
          message="No enrolled courses match your current search filter."
        />
      ) : viewMode === 'shelf' ? (
        <CourseShelfGrid courses={courses} />
      ) : (
        <GradesOverviewTable courses={courses} />
      )}
    </AppShell>
  )
}
