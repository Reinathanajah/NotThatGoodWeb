import './app.css'
import { lazy, Suspense } from 'react'
import { Route, Switch, useLocation } from 'wouter'
import { ProtectedRoute } from './components/auth/ProtectedRoute.tsx'
import { ErrorBoundary } from './components/ui/ErrorBoundary.tsx'
import { StatusBanner } from './components/ui/StatusBanner.tsx'
import { AuthProvider } from './context/AuthProvider.tsx'
import { I18nProvider } from './context/I18nProvider.tsx'
import { useDocumentTitle } from './hooks/useDocumentTitle.ts'

const LoginPage = lazy(() =>
  import('./pages/LoginPage.tsx').then((m) => ({ default: m.LoginPage })),
)
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage.tsx').then((m) => ({ default: m.DashboardPage })),
)
const UserProfilePage = lazy(() =>
  import('./pages/UserProfilePage.tsx').then((m) => ({ default: m.UserProfilePage })),
)
const GradesOverviewPage = lazy(() =>
  import('./pages/GradesOverviewPage.tsx').then((m) => ({ default: m.GradesOverviewPage })),
)
const CourseGradebookPage = lazy(() =>
  import('./pages/CourseGradebookPage.tsx').then((m) => ({ default: m.CourseGradebookPage })),
)
const AnalyticsReportsPage = lazy(() =>
  import('./pages/AnalyticsReportsPage.tsx').then((m) => ({ default: m.AnalyticsReportsPage })),
)

function RouteFallback() {
  return (
    <main id="main-content" tabIndex={-1} className="sf-container" style={{ paddingBlock: '3rem' }}>
      <StatusBanner variant="loading" title="Loading page" skeletonLines={3} />
    </main>
  )
}

function NotFoundView() {
  useDocumentTitle('Page not found')
  const [, setLocation] = useLocation()
  return (
    <main id="main-content" tabIndex={-1} className="sf-container" style={{ paddingBlock: '3rem' }}>
      <StatusBanner
        variant="empty"
        title="Page not found"
        message="The requested address is not part of this workspace."
        actionLabel="Return home"
        onAction={() => setLocation('/')}
      />
    </main>
  )
}

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <I18nProvider>
          <Suspense fallback={<RouteFallback />}>
            <Switch>
              <Route path="/login" component={LoginPage} />
              <Route path="/"><ProtectedRoute><DashboardPage /></ProtectedRoute></Route>
              <Route path="/my"><ProtectedRoute><DashboardPage /></ProtectedRoute></Route>
              <Route path="/my/"><ProtectedRoute><DashboardPage /></ProtectedRoute></Route>
              <Route path="/user/profile"><ProtectedRoute><UserProfilePage /></ProtectedRoute></Route>
              <Route path="/grades"><ProtectedRoute><GradesOverviewPage /></ProtectedRoute></Route>
              <Route path="/courses/:id/grades"><ProtectedRoute><CourseGradebookPage /></ProtectedRoute></Route>
              <Route path="/course/:id/grades"><ProtectedRoute><CourseGradebookPage /></ProtectedRoute></Route>
              <Route path="/reports/analytics"><ProtectedRoute><AnalyticsReportsPage /></ProtectedRoute></Route>
              <Route path="/reports/analytics/:key"><ProtectedRoute><AnalyticsReportsPage /></ProtectedRoute></Route>
              <Route path="/reports/learner-script"><ProtectedRoute><AnalyticsReportsPage /></ProtectedRoute></Route>
              <Route path="/reports/learner-script/:key"><ProtectedRoute><AnalyticsReportsPage /></ProtectedRoute></Route>
              <Route component={NotFoundView} />
            </Switch>
          </Suspense>
        </I18nProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}

export default App
