import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PortalProvider, usePortal } from './app/providers/PortalProvider';
import { PortalLayout } from './layouts/PortalLayout';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DemoModeBanner } from './components/DemoModeBanner';
import { ToastProvider } from './components/Toast';
import { DashboardSkeleton } from './components/LoadingSkeleton';
import { LoginPage } from './pages/auth/LoginPage';
import { ThemeProvider } from './app/providers/ThemeProvider';

// ── Lazy-loaded pages (code-split per route) ──────────────────────
const CoachDashboard = lazy(() => import('./pages/coach/CoachDashboardPage').then((m) => ({ default: m.CoachDashboardPage })));
const CoachDATResultsPage = lazy(() => import('./pages/coach/CoachDATResultsPage').then((m) => ({ default: m.CoachDATResultsPage })));
const CoachPaymentsPage = lazy(() => import('./pages/coach/CoachPaymentsPage').then((m) => ({ default: m.CoachPaymentsPage })));
const CoachPlanningHub = lazy(() => import('./pages/coach/CoachPlanningHub').then((m) => ({ default: m.CoachPlanningHub })));
const CoachStudentDetailPage = lazy(() => import('./pages/coach/CoachStudentDetailPage').then((m) => ({ default: m.CoachStudentDetailPage })));
const CoachStudents = lazy(() => import('./pages/coach/CoachStudents').then((m) => ({ default: m.CoachStudents })));
const CoachMQLAggregator = lazy(() => import('./pages/coach/CoachMQLAggregator').then((m) => ({ default: m.CoachMQLAggregator })));
const StudentDashboard = lazy(() => import('./pages/student/StudentDashboardPage').then((m) => ({ default: m.StudentDashboardPage })));
const StudentMQLPage = lazy(() => import('./pages/student/StudentMQLPage').then((m) => ({ default: m.StudentMQLPage })));
const StudentPaymentsPage = lazy(() => import('./pages/student/StudentPaymentsPage').then((m) => ({ default: m.StudentPaymentsPage })));
const StudentSections = lazy(() => import('./pages/student/StudentSections').then((m) => ({ default: m.StudentSections })));
const StudentWeeklyPlan = lazy(() => import('./pages/student/StudentWeeklyPlanPage').then((m) => ({ default: m.StudentWeeklyPlanPage })));
const ChangePasswordPage = lazy(() => import('./pages/student/ChangePasswordPage').then((m) => ({ default: m.ChangePasswordPage })));
const StudentStatementEditorPage = lazy(() => import('./pages/student/StudentStatementEditorPage').then((m) => ({ default: m.StudentStatementEditorPage })));
const CoachOnboardStudentPage = lazy(() => import('./pages/coach/CoachOnboardStudentPage').then((m) => ({ default: m.CoachOnboardStudentPage })));
const CoachSessionsPage = lazy(() => import('./pages/coach/CoachSessionsPage').then((m) => ({ default: m.CoachSessionsPage })));
const StudentStrategyGuidePage = lazy(() => import('./pages/student/StudentStrategyGuidePage').then((m) => ({ default: m.StudentStrategyGuidePage })));
const StudentFlashcardsPage = lazy(() => import('./pages/student/StudentFlashcardsPage').then((m) => ({ default: m.StudentFlashcardsPage })));

// ── Farwa application coaching pages (v3 rebuild) ────────────
const AppCoachDashboardPage = lazy(() => import('./pages/app-coach/AppCoachDashboardPage').then((m) => ({ default: m.AppCoachDashboardPage })));
const AppCoachStudentsPage = lazy(() => import('./pages/app-coach/AppCoachStudentsPage').then((m) => ({ default: m.AppCoachStudentsPage })));
const AppCoachTimelinePage = lazy(() => import('./pages/app-coach/AppCoachTimelinePage').then((m) => ({ default: m.AppCoachTimelinePage })));
const AppCoachAnalyticsPage = lazy(() => import('./pages/app-coach/AppCoachAnalyticsPage').then((m) => ({ default: m.AppCoachAnalyticsPage })));
const AppCoachNotificationsPage = lazy(() => import('./pages/app-coach/AppCoachNotificationsPage').then((m) => ({ default: m.AppCoachNotificationsPage })));
const FarwaDashboardPage = lazy(() => import('./pages/farwa/FarwaDashboardPage').then((m) => ({ default: m.FarwaDashboardPage })));
const FarwaStudentsPage = lazy(() => import('./pages/farwa/FarwaStudentsPage').then((m) => ({ default: m.FarwaStudentsPage })));
const FarwaSessionsPage = lazy(() => import('./pages/farwa/FarwaSessionsPage').then((m) => ({ default: m.FarwaSessionsPage })));
const FarwaMeetingNotesPage = lazy(() => import('./pages/farwa/FarwaMeetingNotesPage').then((m) => ({ default: m.FarwaMeetingNotesPage })));
const FarwaHoursPage = lazy(() => import('./pages/farwa/FarwaHoursPage').then((m) => ({ default: m.FarwaHoursPage })));
const FarwaCyclePage = lazy(() => import('./pages/farwa/FarwaCyclePage').then((m) => ({ default: m.FarwaCyclePage })));
const FarwaDocsPage = lazy(() => import('./pages/farwa/FarwaDocsPage').then((m) => ({ default: m.FarwaDocsPage })));
const FarwaProgressPage = lazy(() => import('./pages/farwa/FarwaProgressPage').then((m) => ({ default: m.FarwaProgressPage })));
const FarwaPaymentsPage = lazy(() => import('./pages/farwa/FarwaPaymentsPage').then((m) => ({ default: m.FarwaPaymentsPage })));
const FarwaPSCheckerPage = lazy(() => import('./pages/farwa/FarwaPSCheckerPage').then((m) => ({ default: m.FarwaPSCheckerPage })));
const FarwaSessionNotesPage = lazy(() => import('./pages/farwa/FarwaSessionNotesPage').then((m) => ({ default: m.FarwaSessionNotesPage })));
const FarwaSessionGuidePage = lazy(() => import('./pages/farwa/FarwaSessionGuidePage').then((m) => ({ default: m.FarwaSessionGuidePage })));
const FarwaFlagsPage = lazy(() => import('./pages/farwa/FarwaFlagsPage').then((m) => ({ default: m.FarwaFlagsPage })));
const FarwaSchoolListPage = lazy(() => import('./pages/farwa/FarwaSchoolListPage').then((m) => ({ default: m.FarwaSchoolListPage })));
const FarwaEssayWorkspacePage = lazy(() => import('./pages/farwa/FarwaEssayWorkspacePage').then((m) => ({ default: m.FarwaEssayWorkspacePage })));
const FarwaStudentPortalPage = lazy(() => import('./pages/farwa/FarwaStudentPortalPage').then((m) => ({ default: m.FarwaStudentPortalPage })));
const FarwaTimelinePage = lazy(() => import('./pages/farwa/FarwaTimelinePage').then((m) => ({ default: m.FarwaTimelinePage })));
const FarwaActionItemsPage = lazy(() => import('./pages/farwa/FarwaActionItemsPage').then((m) => ({ default: m.FarwaActionItemsPage })));
const FarwaDocReviewPage = lazy(() => import('./pages/farwa/FarwaDocReviewPage').then((m) => ({ default: m.FarwaDocReviewPage })));
const FarwaAnalyticsPage = lazy(() => import('./pages/farwa/FarwaAnalyticsPage').then((m) => ({ default: m.FarwaAnalyticsPage })));
const FarwaInterviewPrepPage = lazy(() => import('./pages/farwa/FarwaInterviewPrepPage').then((m) => ({ default: m.FarwaInterviewPrepPage })));
const FarwaNotificationsPage = lazy(() => import('./pages/farwa/FarwaNotificationsPage').then((m) => ({ default: m.FarwaNotificationsPage })));

// ── Sarah PAT & QR coaching pages (rebuilt — DAT-focused, dark theme) ──
const SubjectCoachDashboardPage = lazy(() => import('./pages/subject-coach/SubjectCoachDashboardPage').then((m) => ({ default: m.SubjectCoachDashboardPage })));
const SubjectCoachStudentsPage = lazy(() => import('./pages/subject-coach/SubjectCoachStudentsPage').then((m) => ({ default: m.SubjectCoachStudentsPage })));
const SubjectCoachSessionLogPage = lazy(() => import('./pages/subject-coach/SubjectCoachSessionLogPage').then((m) => ({ default: m.SubjectCoachSessionLogPage })));
const SubjectCoachMQLPage = lazy(() => import('./pages/subject-coach/SubjectCoachMQLPage').then((m) => ({ default: m.SubjectCoachMQLPage })));
const SubjectCoachPaymentsPage = lazy(() => import('./pages/subject-coach/SubjectCoachPaymentsPage').then((m) => ({ default: m.SubjectCoachPaymentsPage })));
const SarahDashboardPage = lazy(() => import('./pages/sarah/SarahDashboardPage').then((m) => ({ default: m.SarahDashboardPage })));
const SarahStudentsPage = lazy(() => import('./pages/sarah/SarahStudentsPage').then((m) => ({ default: m.SarahStudentsPage })));
const SarahSessionLogPage = lazy(() => import('./pages/sarah/SarahSessionLogPage').then((m) => ({ default: m.SarahSessionLogPage })));
const SarahMQLPage = lazy(() => import('./pages/sarah/SarahMQLPage').then((m) => ({ default: m.SarahMQLPage })));
const SarahPaymentsPage = lazy(() => import('./pages/sarah/SarahPaymentsPage').then((m) => ({ default: m.SarahPaymentsPage })));

// Application Strategy pages (shared between Thomas + Farwa)
const AppStrategyBuilderPage = lazy(() => import('./pages/coach/AppStrategyBuilderPage').then((m) => ({ default: m.AppStrategyBuilderPage })));
const AppStrategyRecommendationsPage = lazy(() => import('./pages/coach/AppStrategyRecommendationsPage').then((m) => ({ default: m.AppStrategyRecommendationsPage })));
const AppStrategyTrackerPage = lazy(() => import('./pages/coach/AppStrategyTrackerPage').then((m) => ({ default: m.AppStrategyTrackerPage })));

// School List Builder — public lead magnet + coach leads dashboard
const SchoolListBuilderPage = lazy(() => import('./pages/public/SchoolListBuilderPage').then((m) => ({ default: m.SchoolListBuilderPage })));
const SLBLeadsDashboard = lazy(() => import('./pages/coach/SLBLeadsDashboard').then((m) => ({ default: m.SLBLeadsDashboard })));

// Scheduler pages
const CoachSchedulerPage = lazy(() => import('./pages/coach/CoachSchedulerPage').then((m) => ({ default: m.CoachSchedulerPage })));
const FarwaSchedulerPage = lazy(() => import('./pages/farwa/FarwaSchedulerPage').then((m) => ({ default: m.FarwaSchedulerPage })));

// Student interactive pages
const StudentSchedulePage = lazy(() => import('./pages/student/StudentSchedulePage').then((m) => ({ default: m.StudentSchedulePage })));
const NotFoundPage = lazy(() => import('./pages/shared/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));
const StudentMilestonesPage = lazy(() => import('./pages/student/StudentMilestonesPage').then((m) => ({ default: m.StudentMilestonesPage })));
const StudentMessagesPage = lazy(() => import('./pages/student/StudentMessagesPage').then((m) => ({ default: m.StudentMessagesPage })));
const StudentDocumentsPage = lazy(() => import('./pages/student/StudentDocumentsPage').then((m) => ({ default: m.StudentDocumentsPage })));

function PageLoader() {
  return (
    <div style={{ padding: 40 }}>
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
          <DemoModeBanner />
          <BrowserRouter>
            <ThemeProvider>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                {/* Public School List Builder — no auth required (lead magnet) */}
                <Route path="/school-list-builder" element={<SchoolListBuilderPage />} />
                <Route path="/" element={<RequireAuth><PortalLayout /></RequireAuth>}>
                  <Route index element={<RoleRedirect />} />

                  <Route path="student/dashboard" element={<RequireRole role="student"><StudentDashboard /></RequireRole>} />
                  <Route path="student/weekly-plan" element={<RequireRole role="student"><StudentWeeklyPlan /></RequireRole>} />
                  <Route path="student/practice-tests" element={<RequireRole role="student"><StudentSections /></RequireRole>} />
                  <Route path="student/mql" element={<RequireRole role="student"><StudentMQLPage /></RequireRole>} />
                  <Route path="student/payments" element={<RequireRole role="student"><StudentPaymentsPage /></RequireRole>} />
                  <Route path="student/personal-statement" element={<RequireRole role="student"><StudentStatementEditorPage /></RequireRole>} />
                  <Route path="student/strategy-guide" element={<RequireRole role="student"><StudentStrategyGuidePage /></RequireRole>} />
                  <Route path="student/flashcards" element={<RequireRole role="student"><StudentFlashcardsPage /></RequireRole>} />
                  <Route path="student/milestones" element={<RequireRole role="student"><StudentMilestonesPage /></RequireRole>} />
                  <Route path="student/documents" element={<RequireRole role="student"><StudentDocumentsPage /></RequireRole>} />
                  <Route path="student/schedule" element={<RequireRole role="student"><StudentSchedulePage /></RequireRole>} />
                  <Route path="student/messages" element={<RequireRole role="student"><StudentMessagesPage /></RequireRole>} />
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
                  <Route path="coach/sessions" element={<RequireRole role="coach"><CoachSessionsPage /></RequireRole>} />
                  <Route path="coach/onboard-student" element={<RequireRole role="coach"><CoachOnboardStudentPage /></RequireRole>} />
                  <Route path="coach/scheduler" element={<RequireRole role="coach"><CoachSchedulerPage /></RequireRole>} />

                  {/* Generic application coaching routes */}
                  <Route path="coach/app/dashboard" element={<RequireRole role="coach"><AppCoachDashboardPage /></RequireRole>} />
                  <Route path="coach/app/students" element={<RequireRole role="coach"><AppCoachStudentsPage /></RequireRole>} />
                  <Route path="coach/app/sessions" element={<RequireRole role="coach"><FarwaSessionsPage /></RequireRole>} />
                  <Route path="coach/app/meeting-notes" element={<Navigate replace to="/coach/app/sessions" />} />
                  <Route path="coach/app/session-notes" element={<RequireRole role="coach"><FarwaSessionNotesPage /></RequireRole>} />
                  <Route path="coach/app/hours" element={<Navigate replace to="/coach/app/sessions" />} />
                  <Route path="coach/app/cycle" element={<RequireRole role="coach"><FarwaCyclePage /></RequireRole>} />
                  <Route path="coach/app/docs" element={<RequireRole role="coach"><FarwaDocsPage /></RequireRole>} />
                  <Route path="coach/app/progress" element={<RequireRole role="coach"><FarwaProgressPage /></RequireRole>} />
                  <Route path="coach/app/payments" element={<RequireRole role="coach"><FarwaPaymentsPage /></RequireRole>} />
                  <Route path="coach/app/ps-checker" element={<RequireRole role="coach"><FarwaPSCheckerPage /></RequireRole>} />
                  <Route path="coach/app/guide" element={<RequireRole role="coach"><FarwaSessionGuidePage /></RequireRole>} />
                  <Route path="coach/app/flags" element={<RequireRole role="coach"><FarwaFlagsPage /></RequireRole>} />
                  <Route path="coach/app/school-list" element={<RequireRole role="coach"><FarwaSchoolListPage /></RequireRole>} />
                  <Route path="coach/app/essays" element={<RequireRole role="coach"><FarwaEssayWorkspacePage /></RequireRole>} />
                  <Route path="coach/app/student-portal" element={<RequireRole role="coach"><FarwaStudentPortalPage /></RequireRole>} />
                  <Route path="coach/app/timeline" element={<RequireRole role="coach"><AppCoachTimelinePage /></RequireRole>} />
                  <Route path="coach/app/action-items" element={<RequireRole role="coach"><FarwaActionItemsPage /></RequireRole>} />
                  <Route path="coach/app/doc-review" element={<RequireRole role="coach"><FarwaDocReviewPage /></RequireRole>} />
                  <Route path="coach/app/analytics" element={<RequireRole role="coach"><AppCoachAnalyticsPage /></RequireRole>} />
                  <Route path="coach/app/interview-prep" element={<RequireRole role="coach"><FarwaInterviewPrepPage /></RequireRole>} />
                  <Route path="coach/app/notifications" element={<RequireRole role="coach"><AppCoachNotificationsPage /></RequireRole>} />
                  <Route path="coach/app/scheduler" element={<RequireRole role="coach"><FarwaSchedulerPage /></RequireRole>} />

                  {/* Farwa application coaching routes (v3) */}
                  <Route path="coach/farwa/dashboard" element={<RequireRole role="coach"><FarwaDashboardPage /></RequireRole>} />
                  <Route path="coach/farwa/students" element={<RequireRole role="coach"><FarwaStudentsPage /></RequireRole>} />
                  <Route path="coach/farwa/sessions" element={<RequireRole role="coach"><FarwaSessionsPage /></RequireRole>} />
                  {/* Legacy session routes → redirect to unified Sessions page */}
                  <Route path="coach/farwa/meeting-notes" element={<Navigate replace to="/coach/farwa/sessions" />} />
                  <Route path="coach/farwa/session-notes" element={<Navigate replace to="/coach/farwa/sessions" />} />
                  <Route path="coach/farwa/hours" element={<Navigate replace to="/coach/farwa/sessions" />} />
                  <Route path="coach/farwa/cycle" element={<RequireRole role="coach"><FarwaCyclePage /></RequireRole>} />
                  <Route path="coach/farwa/docs" element={<RequireRole role="coach"><FarwaDocsPage /></RequireRole>} />
                  <Route path="coach/farwa/progress" element={<RequireRole role="coach"><FarwaProgressPage /></RequireRole>} />
                  <Route path="coach/farwa/payments" element={<RequireRole role="coach"><FarwaPaymentsPage /></RequireRole>} />
                  <Route path="coach/farwa/ps-checker" element={<RequireRole role="coach"><FarwaPSCheckerPage /></RequireRole>} />
                  <Route path="coach/farwa/session-notes" element={<RequireRole role="coach"><FarwaSessionNotesPage /></RequireRole>} />
                  <Route path="coach/farwa/guide" element={<RequireRole role="coach"><FarwaSessionGuidePage /></RequireRole>} />
                  <Route path="coach/farwa/flags" element={<RequireRole role="coach"><FarwaFlagsPage /></RequireRole>} />
                  <Route path="coach/farwa/school-list" element={<RequireRole role="coach"><FarwaSchoolListPage /></RequireRole>} />
                  <Route path="coach/farwa/essays" element={<RequireRole role="coach"><FarwaEssayWorkspacePage /></RequireRole>} />
                  <Route path="coach/farwa/student-portal" element={<RequireRole role="coach"><FarwaStudentPortalPage /></RequireRole>} />
                  <Route path="coach/farwa/timeline" element={<RequireRole role="coach"><FarwaTimelinePage /></RequireRole>} />
                  <Route path="coach/farwa/action-items" element={<RequireRole role="coach"><FarwaActionItemsPage /></RequireRole>} />
                  <Route path="coach/farwa/doc-review" element={<RequireRole role="coach"><FarwaDocReviewPage /></RequireRole>} />
                  <Route path="coach/farwa/analytics" element={<RequireRole role="coach"><FarwaAnalyticsPage /></RequireRole>} />
                  <Route path="coach/farwa/interview-prep" element={<RequireRole role="coach"><FarwaInterviewPrepPage /></RequireRole>} />
                  <Route path="coach/farwa/notifications" element={<RequireRole role="coach"><FarwaNotificationsPage /></RequireRole>} />
                  <Route path="coach/farwa/scheduler" element={<RequireRole role="coach"><FarwaSchedulerPage /></RequireRole>} />

                  {/* Generic subject coaching routes */}
                  <Route path="coach/subject/dashboard" element={<RequireRole role="coach"><SubjectCoachDashboardPage /></RequireRole>} />
                  <Route path="coach/subject/students" element={<RequireRole role="coach"><SubjectCoachStudentsPage /></RequireRole>} />
                  <Route path="coach/subject/sessions" element={<RequireRole role="coach"><SubjectCoachSessionLogPage /></RequireRole>} />
                  <Route path="coach/subject/mql" element={<RequireRole role="coach"><SubjectCoachMQLPage /></RequireRole>} />
                  <Route path="coach/subject/payments" element={<RequireRole role="coach"><SubjectCoachPaymentsPage /></RequireRole>} />

                  {/* Sarah PAT & QR coaching routes (DAT-focused, dark theme) */}
                  <Route path="coach/sarah/dashboard" element={<RequireRole role="coach"><SarahDashboardPage /></RequireRole>} />
                  <Route path="coach/sarah/students" element={<RequireRole role="coach"><SarahStudentsPage /></RequireRole>} />
                  <Route path="coach/sarah/sessions" element={<RequireRole role="coach"><SarahSessionLogPage /></RequireRole>} />
                  <Route path="coach/sarah/mql" element={<RequireRole role="coach"><SarahMQLPage /></RequireRole>} />
                  <Route path="coach/sarah/payments" element={<RequireRole role="coach"><SarahPaymentsPage /></RequireRole>} />

                  {/* Application Strategy routes (Thomas + Farwa, same access) */}
                  <Route path="coach/app-strategy/builder" element={<RequireRole role="coach"><AppStrategyBuilderPage /></RequireRole>} />
                  <Route path="coach/app-strategy/recommendations" element={<RequireRole role="coach"><AppStrategyRecommendationsPage /></RequireRole>} />
                  <Route path="coach/app-strategy/tracker" element={<RequireRole role="coach"><AppStrategyTrackerPage /></RequireRole>} />
                  {/* School List Builder — coach leads dashboard */}
                  <Route path="coach/slb-leads" element={<RequireRole role="coach"><SLBLeadsDashboard /></RequireRole>} />
                  {/* Legacy Farwa routes → redirect to new v3 equivalents */}
                  <Route path="coach/farwa/applications" element={<Navigate replace to="/coach/farwa/cycle" />} />
                  <Route path="coach/farwa/personal-statements" element={<Navigate replace to="/coach/farwa/ps-checker" />} />
                  <Route path="coach/farwa/school-lists" element={<Navigate replace to="/coach/farwa/students" />} />
                  <Route path="coach/farwa/milestones" element={<Navigate replace to="/coach/farwa/progress" />} />

                  <Route path="coach/schedule-builder" element={<Navigate replace to="/coach/planning-hub" />} />
                  <Route path="coach/diagnostic" element={<Navigate replace to="/coach/students" />} />
                  <Route path="coach/session-flow" element={<Navigate replace to="/coach/students" />} />
                </Route>
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
            </ThemeProvider>
          </BrowserRouter>
        </ToastProvider>
      </PortalProvider>
    </ErrorBoundary>
  );
}
