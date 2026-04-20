Good — `FarwaPSCheckerPage` destructures empty `{}` from usePortal (no-op dependency). Now I have everything needed. Here's the complete deliverable.

---

# AceDatPortal Refactor Audit — Full Risk Map

## 1. Executive Findings

The application has **3 distinct role families** (coach-DAT, app-coach/Farwa, subject-coach/Sarah) plus students, all funneled through a single monolithic `PortalProvider` (~2950 lines). The provider owns auth, data loading, ~36 CRUD operations, role scoping, and derived state. Two intermediate hooks (`useDashboardData`, `useSubjectCoachScope`) have already begun to pull scoping logic out of pages — these are the right pattern and should be extended.

**Key structural findings:**
- **54 files** consume `usePortal()` directly
- **1 confirmed contract mismatch** will crash at runtime (`removeAppTrackerEntry`)
- **3 stale pages** reference completely nonexistent provider APIs
- **5 pages** are unrouted but still exist on disk (redirects in place)
- The `coach/farwa/*` and `coach/app/*` route trees are **fully duplicated** — same Farwa page components rendered at two different path prefixes
- Sarah pages are mostly **re-export wrappers** around SubjectCoach pages (clean pattern)
- `FarwaDashboardPage` wraps `AppCoachDashboardPage` with a different `routeBasePath` (clean)
- The provider exposes **convenience aliases** (`payments` = `studentPayments`, `mqlErrors` = `mqlEntries`, `currentStudent` = `derivedCurrentStudent`) which complicates grep-based auditing

---

## 2. Active vs Stale Matrix

### Active (routed, provider contract valid)

| Page | Route Family | Read/Write | Provider Coupling |
|------|-------------|------------|-------------------|
| `CoachDashboardPage` | coach | Read-heavy + saveSession, saveStudentPayment | High — 12 members |
| `CoachStudents` | coach | Read + addStudent | Medium |
| `CoachStudentDetailPage` | coach | Read + resetStudentPassword, updateStudent, saveWeeklyPlan | High |
| `CoachPlanningHub` | coach | Read + createWeeklyPlanDraft, saveWeeklyPlan | Medium |
| `CoachSessionsPage` | coach | Read + saveSession, deleteSession | Medium |
| `CoachPaymentsPage` | coach | Multi-write (4 payment CRUDs) | High |
| `CoachDATResultsPage` | coach | Read + updateStudent | Low |
| `CoachMQLAggregator` | coach | Read-only | Low |
| `CoachOnboardStudentPage` | coach | Write (addStudent) | Low |
| `CoachSchedulerPage` | coach | Delegates to SchedulerPage | Low |
| `AppCoachDashboardPage` | app-coach | Read-only (via useDashboardData) | Low — clean seam |
| `FarwaDashboardPage` | farwa | Wrapper → AppCoachDashboardPage | None |
| `FarwaSessionsPage` | farwa | Multi-write (meetingNotes + sessions + sessionNotes) | High |
| `FarwaSchoolListPage` | farwa | CRUD (schoolLists) | Medium |
| `FarwaEssayWorkspacePage` | farwa | CRUD (personalStatements) | Medium |
| `FarwaStudentPortalPage` | farwa | Read-only | Medium |
| `FarwaProgressPage` | farwa | CRUD (milestones) | Medium |
| `FarwaDocReviewPage` | farwa | Read + updatePersonalStatement | Low |
| `FarwaActionItemsPage` | farwa | CRUD (coachFlags) | Medium |
| `FarwaTimelinePage` | farwa | Read-only | Low |
| `FarwaNotificationsPage` | farwa | Read-only | Medium — 7 data members |
| `FarwaAnalyticsPage` | farwa | Read-only | Medium — 8 data members |
| `FarwaInterviewPrepPage` | farwa | Read + saveApplication | Low |
| `FarwaFlagsPage` | farwa | CRUD (coachFlags) | Medium |
| `FarwaCyclePage` | farwa | CRUD (cycleStages) | Medium |
| `FarwaDocsPage` | farwa | CRUD (documentStatus) | Medium |
| `FarwaPSCheckerPage` | farwa | None — empty `{}` destructure | None |
| `FarwaSessionNotesPage` | farwa | CRUD (coachSessionNotes) | Medium |
| `FarwaMeetingNotesPage` | farwa | CRUD (meetingNotes) | Medium |
| `FarwaHoursPage` | farwa | CRUD (sessions) | Medium |
| `FarwaSchedulerPage` | farwa | Delegates to SchedulerPage | Low |
| `SubjectCoachDashboardPage` | subject-coach | Read-only via useSubjectCoachScope | Low — clean seam |
| `SubjectCoachStudentsPage` | subject-coach | Read-only via useSubjectCoachScope | Low |
| `SubjectCoachSessionLogPage` | subject-coach | Write via usePortalWithToast | Medium |
| `SubjectCoachMQLPage` | subject-coach | Read via useSubjectCoachScope | Low |
| `SubjectCoachPaymentsPage` | subject-coach | Read via useSubjectCoachScope | Low |
| `AppStrategyBuilderPage` | app-strategy | Read + saveStudentIntake, updateStudentIntake | Medium |
| `AppStrategyRecommendationsPage` | app-strategy | Read + saveDraftSchoolList, saveAppTrackerEntry | Medium |
| `AppStrategyTrackerPage` | app-strategy | **BROKEN** — uses `removeAppTrackerEntry` | High — mismatch |
| `StudentDashboardPage` | student | Read + toggleTask, saveNote | Medium |
| `StudentWeeklyPlanPage` | student | Multi-read + toggleTask, saveNote, savePracticeTest, addMqlError | High |
| `StudentSections` | student | CRUD (practiceTests) | Medium |
| `StudentMQLPage` | student | CRUD (mqlErrors) | Medium |
| `StudentPaymentsPage` | student | Read-only | Low |
| `StudentStatementEditorPage` | student | CRUD (personalStatements) | Medium |
| `StudentStrategyGuidePage` | student | Read-only | Low |
| `StudentFlashcardsPage` | student | Read + review/generate flashcards | Medium |
| `StudentMilestonesPage` | student | Read + updateMilestone | Low |
| `StudentMessagesPage` | student | Read-only (session) | Low |
| `StudentDocumentsPage` | student | Read-only | Low |
| `StudentSchedulePage` | student | Read-only | Low |
| `ChangePasswordPage` | student | Write (changePassword) | Low |
| `SLBLeadsDashboard` | coach | No usePortal — uses Airtable directly | None |
| `SchoolListBuilderPage` | public | No auth required | None |

### Sarah Pages (wrappers)

| Page | Delegates To |
|------|-------------|
| `SarahDashboardPage` | Re-exports `SubjectCoachDashboardPage` |
| `SarahStudentsPage` | Re-exports `SubjectCoachStudentsPage` |
| `SarahSessionLogPage` | Re-exports `SubjectCoachSessionLogPage` |
| `SarahPaymentsPage` | Re-exports `SubjectCoachPaymentsPage` |
| `SarahMQLPage` | **Standalone implementation** (not a re-export) — uses `useSubjectCoachScope` |

### Stale / Unrouted (redirects in place, files on disk)

| Page | Redirect Target | Provider Issues |
|------|----------------|-----------------|
| `StudentSelfAssessmentPage` | → `/student/dashboard` | **BROKEN**: `currentAssessment`, `saveSelfAssessment`, `submitSelfAssessment` — none exist |
| `StudentCheckIn` | → `/student/practice-tests` | **BROKEN**: `addCheckIn` — does not exist |
| `StudentMissedQuestions` | → `/student/mql` | **BROKEN**: `updateMissedQuestion`, `addMissedQuestion` — do not exist |
| `StudentSessionsPage` | Not routed at all | Valid members but no route |
| `StudentProgress` | → `/student/dashboard` | Valid members but redirected |
| `CoachSessionFlow` | → `/coach/students` | Empty `{}` destructure, skeleton |
| `CoachScheduleBuilder` | → `/coach/planning-hub` | Marked deprecated in UI |

---

## 3. Route & Wrapper Ownership Table

| Route Prefix | Role | Routing Guard | Nav Config | Owner |
|-------------|------|--------------|------------|-------|
| `/student/*` | `student` | `RequireRole role="student"` | `studentNavigation` or `applicationStudentNavigation` | Student user |
| `/coach/dashboard`, `/coach/students`, etc. | `coach` (Thomas/master) | `RequireRole role="coach"` | `coachNavigation` | Thomas (master coach) |
| `/coach/farwa/*` | `coach` (Farwa or master) | `RequireRole role="coach"` | `appCoachNavigation` | Farwa or Thomas |
| `/coach/app/*` | `coach` (any app coach) | `RequireRole role="coach"` | `appCoachNavigation` | Generic app-coach |
| `/coach/sarah/*` | `coach` (Sarah or master) | `RequireRole role="coach"` | `subjectCoachNavigation` | Sarah or Thomas |
| `/coach/subject/*` | `coach` (any subject coach) | `RequireRole role="coach"` | `subjectCoachNavigation` | Generic subject-coach |
| `/coach/app-strategy/*` | `coach` | `RequireRole role="coach"` | Not in nav — deep-linked | Thomas + Farwa |
| `/coach/slb-leads` | `coach` | `RequireRole role="coach"` | Not in nav — deep-linked | Thomas |
| `/school-list-builder` | public | None | None | Lead magnet |

**Key observation:** `coach/farwa/*` and `coach/app/*` render **identical components** — only `routeBasePath` differs for `FarwaDashboardPage`. The Farwa routes are the person-specific legacy; app routes are the generic version. PortalLayout determines nav by path prefix detection (`isOnAppPages`, `isOnSubjectPages`).

---

## 4. Provider Contract Mismatch List

| Page | Member Used | Provider Exposes | Severity |
|------|-----------|-----------------|----------|
| `AppStrategyTrackerPage` (line 52) | `removeAppTrackerEntry` | `deleteAppTrackerEntry` | **RUNTIME CRASH** — called on line 151 |
| `StudentSelfAssessmentPage` | `currentAssessment`, `saveSelfAssessment`, `submitSelfAssessment` | None | Dead code — redirected |
| `StudentCheckIn` | `addCheckIn` | None | Dead code — redirected |
| `StudentMissedQuestions` | `updateMissedQuestion`, `addMissedQuestion` | None | Dead code — redirected |
| `SarahMQLPage` | Standalone — doesn't re-export SubjectCoachMQLPage | N/A | **Inconsistency** — only non-wrapper Sarah page |

---

## 5. Flow Classification

### Read-Only Flows (safe to refactor early)
- `CoachMQLAggregator`, `CoachDATResultsPage` (minimal writes)
- `SubjectCoachDashboardPage`, `SubjectCoachStudentsPage`, `SubjectCoachMQLPage`, `SubjectCoachPaymentsPage` (all through `useSubjectCoachScope`)
- `AppCoachDashboardPage` (through `useDashboardData`)
- `FarwaTimelinePage`, `FarwaNotificationsPage`, `FarwaAnalyticsPage`, `FarwaStudentPortalPage`
- `StudentPaymentsPage`, `StudentStrategyGuidePage`, `StudentSchedulePage`, `StudentMessagesPage`, `StudentDocumentsPage`, `StudentMilestonesPage`
- `FarwaPSCheckerPage` (no provider coupling at all)
- `SLBLeadsDashboard` (no provider coupling)

### Single-Write Flows
- `CoachOnboardStudentPage` → `addStudent`
- `ChangePasswordPage` → `changePassword`
- `FarwaInterviewPrepPage` → `saveApplication`
- `FarwaDocReviewPage` → `updatePersonalStatement`
- `CoachDATResultsPage` → `updateStudent` (DAT scores)

### Multi-Write Workflows (caution)
- `CoachDashboardPage` — saveSession + saveStudentPayment
- `CoachPaymentsPage` — 4 payment CRUD ops
- `CoachStudentDetailPage` — resetStudentPassword + updateStudent + saveWeeklyPlan
- `FarwaSessionsPage` — meetingNotes + sessions + coachSessionNotes CRUD
- `StudentWeeklyPlanPage` — toggleTask + saveNote + savePracticeTest + addMqlError
- `StudentDashboardPage` — toggleTask + saveNote
- `AppStrategyTrackerPage` — save + update + delete (broken delete)

---

## 6. Recommended Refactor Sequence

### Phase 1: Fix the live bug + add safety aliases (zero-risk)

**Files to touch first:**

1. **`src/pages/coach/AppStrategyTrackerPage.jsx:52`** — Fix `removeAppTrackerEntry` → `deleteAppTrackerEntry`. This is a live runtime crash when any user clicks "Remove School" on the tracker.

2. **Add a compatibility alias in the provider context value** as a safety net during refactor:
   ```js
   // In PortalProvider context value, after deleteAppTrackerEntry:
   removeAppTrackerEntry: deleteAppTrackerEntry,  // compat alias — remove after page fix
   ```

### Phase 2: Extract read-only scoping hooks (safe now)

The subject-coach family already has a clean extraction (`useSubjectCoachScope`). Replicate this for app-coaching:

3. **Create `useAppCoachScope.js`** — extract `farwaStudentIds`, `appCoachingStudents`, `myAppCoachingStudents`, scoped `sessions`, `meetingNotes`, `payments` filtering. This replaces the pattern where 15+ Farwa pages each destructure `students` + `farwaStudentIds` and filter inline.

4. **`useDashboardData.js`** — already a clean seam. No changes needed yet.

### Phase 3: Extract domain CRUD hooks (safe after provider decomposition)

5. **`useFarwaCrud.js`** — already exists as `createFarwaCrud` factory. Wrap it in a proper hook that Farwa pages import directly instead of going through `usePortal()`. This removes ~36 CRUD methods from the provider surface.

6. **`useStudentCrud.js`** — extract `addStudent`, `updateStudent`, `updateStudentSections`, `resetStudentPassword`.

7. **`useSessionCrud.js`** — extract `saveSession`, `deleteSession`.

8. **`usePaymentCrud.js`** — extract `saveStudentPayment`, `deleteStudentPayment`, `saveTeamPayment`, `deleteTeamPayment`.

### Phase 4: Extract auth/session (caution)

9. **`useAuth.js`** — extract `loginWithCredentials`, `logout`, `changePassword`, session bootstrap. This is high-risk because `RequireAuth`, `RequireRole`, `RoleRedirect`, and `PortalLayout` all depend on `session` from `usePortal`.

### Phase 5: Address stale surfaces (leave alone for now)

10. The 5 stale pages (`StudentSelfAssessmentPage`, `StudentCheckIn`, `StudentMissedQuestions`, `CoachSessionFlow`, `CoachScheduleBuilder`) are already redirected. They are inert. Do not delete yet — they serve as documentation of abandoned features and their redirects are serving live bookmarks.

---

## 7. Safe-First Refactor Map

| Module | Label | Rationale |
|--------|-------|-----------|
| `src/utils/selectors.js` | **Safe now** | Pure functions, no provider coupling |
| `src/utils/dashboardPresenters.js` | **Safe now** | Pure functions, no provider coupling |
| `src/hooks/useSubjectCoachScope.js` | **Safe now** | Already cleanly extracted |
| `src/hooks/useDashboardData.js` | **Safe now** | Already cleanly extracted |
| `src/hooks/useFarwaData.js` | **Safe now** | Factory pattern, called from provider |
| `src/pages/subject-coach/*` | **Safe now** | Isolated via `useSubjectCoachScope` |
| `src/pages/sarah/*` | **Safe now** | Re-export wrappers (except SarahMQLPage) |
| `src/pages/app-coach/AppCoachDashboardPage` | **Safe now** | Uses `useDashboardData`, low coupling |
| `src/pages/farwa/FarwaPSCheckerPage` | **Safe now** | Zero provider coupling |
| `src/pages/farwa/FarwaTimelinePage` | **Safe now** | Read-only |
| `src/pages/farwa/FarwaDashboardPage` | **Safe now** | Wrapper |
| `src/pages/public/SchoolListBuilderPage` | **Safe now** | No auth or provider |
| `src/pages/coach/SLBLeadsDashboard` | **Safe now** | No provider |
| All Farwa CRUD pages | **Safe after Phase 2-3** | Need `useAppCoachScope` extraction first |
| `src/pages/coach/CoachDashboardPage` | **Safe after Phase 3** | Multi-write, deep provider coupling |
| `src/pages/coach/CoachStudentDetailPage` | **Safe after Phase 3** | Multi-write |
| `src/pages/coach/CoachPaymentsPage` | **Safe after Phase 3** | Multi-write, 4 CRUDs |
| `src/pages/student/StudentWeeklyPlanPage` | **Safe after Phase 3** | Multi-write, 4 CRUDs |
| `src/pages/student/StudentDashboardPage` | **Safe after Phase 3** | Multi-write |
| `src/pages/coach/AppStrategyTrackerPage` | **Caution** | Live bug + complex drag-reorder + multi-write |
| `src/app/providers/PortalProvider.jsx` | **Caution** | 54 consumers, 2950 lines, decompose in slices |
| `src/layouts/PortalLayout.jsx` | **Caution** | Owns nav selection logic via provider introspection |
| `src/App.jsx` | **Leave alone** | Route declarations are stable; duplicated farwa/app paths are cosmetic |
| Stale pages (5 files) | **Leave alone** | Redirected, inert, not worth the risk |
| `src/lib/airtable/*` | **Frozen** | Per constraints |
| `src/config/fieldWhitelists.js` | **Frozen** | Per constraints |

---

## 8. Low-Risk Compatibility Tests to Add Before Refactoring

1. **Alias test**: Verify `removeAppTrackerEntry` → `deleteAppTrackerEntry` alias works (or fix the page directly — preferred)
2. **Hook contract snapshot test**: For `useSubjectCoachScope` and `useDashboardData`, add a test that verifies the returned shape hasn't changed
3. **Provider export surface test**: Snapshot the keys of the context value object to catch accidental removals during decomposition
4. **Route smoke test**: For each route in App.jsx, verify the lazy import resolves and the named export exists
5. **Sarah wrapper parity test**: Verify all 5 Sarah pages produce the same component as their SubjectCoach counterparts (catch `SarahMQLPage` inconsistency)