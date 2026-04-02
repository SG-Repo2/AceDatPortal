import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PortalProvider, usePortal } from './app/providers/PortalProvider';
import { PortalLayout } from './layouts/PortalLayout';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider } from './components/Toast';
import { DashboardSkeleton } from './components/LoadingSkeleton';
import { LoginPage } from './pages/auth/LoginPage';

// ── Lazy-loaded pages (code-split per route) ──────────────────────
const CoachDashboard = lazy(() => import('./pages/coach/CoachDashboard').then((m) => ({ default: m.CoachDashboard })));
const CoachDATResultsPage = lazy(() => import('./pages/coach/CoachDATResultsPage').then((m) => ({ default: m.CoachDATResultsPage })));
const CoachPaymentsPage = lazy(() => import('./pages/coach/CoachPaymentsPage').then((m) => ({ default: m.CoachPaymentsPage })));
const CoachPlanningHub = lazy(() => import('./pages/coach/CoachPlanningHub').then((m) => ({ default: m.CoachPlanningHub })));
const CoachStudentDetailPage = lazy(() => import('./pages/coach/CoachStudentDetailPage').then((m) => ({ default: m.CoachStudentDetailPage })));
const CoachStudents = lazy(() => import('./pages/coach/CoachStudents').then((m) => ({ default: m.CoachStudents })));
const CoachMQLAggregator = lazy(() => import('./pages/coach/CoachMQLAggregator').then((m) => ({ default: m.CoachMQLAggregator })));
const StudentDashboard = lazy(() => import('./pages/student/StudentDashboard').then((m) => ({ default: m.StudentDashboard })));
const StudentMQL = lazy(() => import('./pages/student/StudentMQL').then((m) => ({ default: m.StudentMQL })));
const StudentMQLPage = lazy(() => import('./pages/student/StudentMQLPage').then((m) => ({ default: m.StudentMQLPage })));
const StudentPaymentsPage = lazy(() => import('./pages/student/StudentPaymentsPage').then((m) => ({ default: m.StudentPaymentsPage })));
const StudentSections = lazy(() => import('./pages/student/StudentSections').then((m) => ({ default: m.StudentSections })));
const StudentWeeklyPlan = lazy(() => import('./pages/student/StudentWeeklyPlan').then((m) => ({ default: m.StudentWeeklyPlan })));
const ChangePasswordPage = lazy(() => import('./pages/student/ChangePasswordPage').then((m) => ({ default: m.ChangePasswordPage })));
const StudentStatementEditorPage = lazy(() => import('./pages/student/StudentStatementEditorPage').then((m) => ({ default: m.StudentStatementEditorPage })));
const CoachOnboardStudentPage = lazy(() => import('./pages/coach/CoachOnboardStudentPage').then((m) => ({ default: m.CoachOnboardStudentPage })));

// ── Farwa application coaching pages ──────────────────────────
const FarwaDashboardPage = lazy(() => import('./pages/farwa/FarwaDashboardPage').then((m) => ({ default: m.FarwaDashboardPage })));
const FarwaStudentsPage = lazy(() => import('./pages/farwa/FarwaStudentsPage').then((m) => ({ default: m.FarwaStudentsPage })));
const FarwaApplicationTrackerPage = lazy(() => import('./pages/farwa/FarwaApplicationTrackerPage').then((m) => ({ default: m.FarwaApplicationTrackerPage })));
const FarwaPersonalStatementPage = lazy(() => import('./pages/farwa/FarwaPersonalStatementPage').then((m) => ({ default: m.FarwaPersonalStatementPage })));
const FarwaMeetingNotesPage = lazy(() => import('./pages/farwa/FarwaMeetingNotesPage').then((m) => ({ default: m.FarwaMeetingNotesPage })));
const FarwaSchoolListPage = lazy(() => import('./pages/farwa/FarwaSchoolListPage').then((m) => ({ default: m.FarwaSchoolListPage })));
const FarwaMilestonePage = lazy(() => import('./pages/farwa/FarwaMilestonePage').then((m) => ({ default: m.FarwaMilestonePage })));

function PageLoader() {
  return (
    <div style={{ padding: 40, opacity: 0.5, textAlign: 'center' }}>
      <DashboardSkeleton />
    </div>
  );
}

function RequireAuth({ children }) {
  const { session, loading } = usePortal();

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        background: '#0a1f0f',
        padding: 20,
      }}
      >
        <div style={{ width: '100%', maxWidth: 1200 }}>
          <DashboardSkeleton />
        </div>
      </div>
    );
  }

  if (!session) return <Navigate replace to="/login" />;
  return children;
}

function RequireRole({ role, children }) {
  const { session, loading } = usePortal();
  if (loading) return null;
  if (!session) return <Navigate replace to="/login" />;
  if (session.role !== role) return <Navigate replace to="/" />;
  return children;
}

function RoleRedirect() {
  const { session, loading } = usePortal();
  if (loading) return null;
  if (!session) return <Navigate replace to="/login" />;
  // Use homePath from user record (set in Airtable) — no more hardcoded profileId checks
  if (session.homePath) return <Navigate replace to={session.homePath} />;
  if (session.role === 'coach') return <Navigate replace to="/coach/dashboard" />;
  return <Navigate replace to="/student/dashboard" />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortalProvider>
        <ToastProvider>
          <BrowserRouter>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/" element={<RequireAuth><PortalLayout /></RequireAuth>}>
                  <Route index element={<RoleRedirect />} />

                  <Route path="student/dashboard" element={<RequireRole role="student"><StudentDashboard /></RequireRole>} />
                  <Route path="student/weekly-plan" element={<RequireRole role="student"><StudentWeeklyPlan /></RequireRole>} />
                  <Route path="student/practice-tests" element={<RequireRole role="student"><StudentSections /></RequireRole>} />
                  <Route path="student/mql" element={<RequireRole role="student"><StudentMQLPage /></RequireRole>} />
                  <Route path="student/mql-simple" element={<RequireRole role="student"><StudentMQL /></RequireRole>} />
                  <Route path="student/payments" element={<RequireRole role="student"><StudentPaymentsPage /></RequireRole>} />
                  <Route path="student/personal-statement" element={<RequireRole role="student"><StudentStatementEditorPage /></RequireRole>} />
                  <Route path="student/settings" element={<RequireRole role="student"><ChangePasswordPage /></RequireRole>} />
                  <Route path="student/sections" element={<Navigate replace to="/student/practice-tests" />} />
                  <Route path="student/check-in" element={<Navigate replace to="/student/practice-tests" />} />
                  <Route path="student/missed-questions" element={<Navigate replace to="/student/mql" />} />
                  <Route path="student/progress" element={<Navigate replace to="/student/dashboard" />} />
                  <Route path="student/self-assessment" element={<Navigate replace to="/student/dashboard" />} />

                  <Route path="coach/dashboard" element={<RequireRole role="coach"><CoachDashboard /></RequireRole>} />
                  <Route path="coach/students" element={<RequireRole role="coach"><CoachStudents /></RequireRole>} />
                  <Route path="coach/students/:studentId" element={<RequireRole role="coach"><CoachStudentDetailPage /></RequireRole>} />
                  <Route path="coach/planning-hub" element={<RequireRole role="coach"><CoachPlanningHub /></RequireRole>} />
                  <Route path="coach/dat-results" element={<RequireRole role="coach"><CoachDATResultsPage /></RequireRole>} />
                  <Route path="coach/payments" element={<RequireRole role="coach"><CoachPaymentsPage /></RequireRole>} />
                  <Route path="coach/mql-aggregator" element={<RequireRole role="coach"><CoachMQLAggregator /></RequireRole>} />
                  <Route path="coach/onboard-student" element={<RequireRole role="coach"><CoachOnboardStudentPage /></RequireRole>} />

                  {/* Farwa application coaching routes */}
                  <Route path="coach/farwa/dashboard" element={<RequireRole role="coach"><FarwaDashboardPage /></RequireRole>} />
                  <Route path="coach/farwa/students" element={<RequireRole role="coach"><FarwaStudentsPage /></RequireRole>} />
                  <Route path="coach/farwa/applications" element={<RequireRole role="coach"><FarwaApplicationTrackerPage /></RequireRole>} />
                  <Route path="coach/farwa/personal-statements" element={<RequireRole role="coach"><FarwaPersonalStatementPage /></RequireRole>} />
                  <Route path="coach/farwa/meeting-notes" element={<RequireRole role="coach"><FarwaMeetingNotesPage /></RequireRole>} />
                  <Route path="coach/farwa/school-lists" element={<RequireRole role="coach"><FarwaSchoolListPage /></RequireRole>} />
                  <Route path="coach/farwa/milestones" element={<RequireRole role="coach"><FarwaMilestonePage /></RequireRole>} />

                  <Route path="coach/schedule-builder" element={<Navigate replace to="/coach/planning-hub" />} />
                  <Route path="coach/diagnostic" element={<Navigate replace to="/coach/students" />} />
                  <Route path="coach/session-flow" element={<Navigate replace to="/coach/students" />} />
                </Route>
                <Route path="*" element={<Navigate replace to="/" />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </ToastProvider>
      </PortalProvider>
    </ErrorBoundary>
  );
}
