import {
  Award,
  BarChart3,
  Bell,
  CalendarCheck,
  CalendarDays,
  CheckCircle,
  ClipboardList,
  Clock,
  CreditCard,
  Edit3,
  ExternalLink,
  FileCheck,
  FileText,
  FileUp,
  Flag,
  GraduationCap,
  LayoutDashboard,
  LineChart,
  ListChecks,
  MessageSquare,
  Milestone,
  NotebookText,
  PieChart,
  School,
  Settings,
  Target,
  UserPlus,
  Users,
  BookOpen,
  PenTool,
} from 'lucide-react';

export const studentNavigation = [
  { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
  { label: 'Weekly Plan', to: '/student/weekly-plan', icon: CalendarDays },
  { label: 'Practice Tests', to: '/student/practice-tests', icon: LineChart },
  { label: 'MQL', to: '/student/mql', icon: NotebookText },
  { label: 'Strategy Guides', to: '/student/strategy-guide', icon: BookOpen },
  { label: 'Payments', to: '/student/payments', icon: CreditCard },
  { label: 'Settings', to: '/student/settings', icon: Settings },
];

// Application-only nav for Sarah's students (PAT & QR specialist)
// Same interactive features as Farwa's students
export const sarahStudentNavigation = [
  { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
  { section: 'My Application' },
  { label: 'Milestones', to: '/student/milestones', icon: CheckCircle },
  { label: 'My Documents', to: '/student/documents', icon: FileUp },
  { label: 'Personal Statement', to: '/student/personal-statement', icon: FileText },
  { section: 'Communication' },
  { label: 'Schedule Session', to: '/student/schedule', icon: CalendarCheck },
  { label: 'Messages', to: '/student/messages', icon: MessageSquare },
  { section: 'Account' },
  { label: 'Payments', to: '/student/payments', icon: CreditCard },
  { label: 'Settings', to: '/student/settings', icon: Settings },
];

// Application-only nav for Farwa's students (STU001, STU002, STU003)
// No DAT tools — only application coaching content + interactive features
export const farwaStudentNavigation = [
  { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
  { section: 'My Application' },
  { label: 'Milestones', to: '/student/milestones', icon: CheckCircle },
  { label: 'My Documents', to: '/student/documents', icon: FileUp },
  { label: 'Personal Statement', to: '/student/personal-statement', icon: FileText },
  { section: 'Communication' },
  { label: 'Schedule Session', to: '/student/schedule', icon: CalendarCheck },
  { label: 'Messages', to: '/student/messages', icon: MessageSquare },
  { section: 'Account' },
  { label: 'Payments', to: '/student/payments', icon: CreditCard },
  { label: 'Settings', to: '/student/settings', icon: Settings },
];

export const coachNavigation = [
  { label: 'Dashboard', to: '/coach/dashboard', icon: LayoutDashboard },
  { section: 'Students' },
  { label: 'Students', to: '/coach/students', icon: Users },
  { label: 'Add Student', to: '/coach/onboard-student', icon: UserPlus },
  { section: 'DAT Prep' },
  { label: 'Scheduler', to: '/coach/scheduler', icon: CalendarCheck },
  { label: 'Sessions', to: '/coach/sessions', icon: Clock },
  { label: 'Planning Hub', to: '/coach/planning-hub', icon: CalendarDays },
  { label: 'MQL Aggregator', to: '/coach/mql-aggregator', icon: BarChart3 },
  { label: 'DAT Results', to: '/coach/dat-results', icon: Award },
  { label: 'Payments', to: '/coach/payments', icon: CreditCard },
  { section: 'Post-DAT' },
  { label: 'App Coaching', to: '/coach/farwa/dashboard', icon: ClipboardList },
  { label: 'PAT & QR Coaching', to: '/coach/sarah/dashboard', icon: Target },
  { section: 'Application Strategy' },
  { label: 'School List Builder', to: '/coach/app-strategy/builder', icon: School },
  { label: 'Recommendations', to: '/coach/app-strategy/recommendations', icon: Target },
  { label: 'Application Tracker', to: '/coach/app-strategy/tracker', icon: ClipboardList },
  { section: 'Lead Generation' },
  { label: 'School List Builder', to: 'https://acethedat-portal.netlify.app/school-list-builder', icon: School, external: true },
  { label: 'SLB Leads', to: '/coach/slb-leads', icon: Users },
];

// ── Sarah portal navigation (PAT & QR tutor) ──
// DAT-focused portal aligned with Thomas's dark-theme coach tools
export const sarahNavigation = [
  { label: 'Dashboard', to: '/coach/sarah/dashboard', icon: LayoutDashboard },
  { section: 'Tutoring' },
  { label: 'My Students', to: '/coach/sarah/students', icon: Users },
  { label: 'Session Log', to: '/coach/sarah/sessions', icon: Clock },
  { label: 'MQL — PAT & QR', to: '/coach/sarah/mql', icon: BarChart3 },
  { section: 'Financials' },
  { label: 'Hours & Payments', to: '/coach/sarah/payments', icon: CreditCard },
];

// ── Farwa portal navigation (v3 redesign) ──
// Matches the new Farwa portal design with all sections
export const farwaNavigation = [
  { section: 'Overview' },
  { label: 'Home', to: '/coach/farwa/dashboard', icon: LayoutDashboard },
  { label: 'My Students', to: '/coach/farwa/students', icon: Users },
  { label: 'Analytics', to: '/coach/farwa/analytics', icon: PieChart },
  { label: 'Notifications', to: '/coach/farwa/notifications', icon: Bell },
  { section: 'Session Logs' },
  { label: 'Scheduler', to: '/coach/farwa/scheduler', icon: CalendarCheck },
  { label: 'Sessions', to: '/coach/farwa/sessions', icon: NotebookText },
  { label: 'Action Items', to: '/coach/farwa/action-items', icon: Target },
  { section: 'Application Strategy' },
  { label: 'School List Builder', to: '/coach/app-strategy/builder', icon: School },
  { label: 'Recommendations', to: '/coach/app-strategy/recommendations', icon: Target },
  { label: 'Application Tracker', to: '/coach/app-strategy/tracker', icon: ClipboardList },
  { section: 'Application Tools' },
  { label: 'App Cycle Tracker', to: '/coach/farwa/cycle', icon: CheckCircle },
  { label: 'Timeline & Deadlines', to: '/coach/farwa/timeline', icon: CalendarDays },
  { label: 'Document Status', to: '/coach/farwa/docs', icon: FileCheck },
  { label: 'Document Reviews', to: '/coach/farwa/doc-review', icon: Edit3 },
  { label: 'Student Progress', to: '/coach/farwa/progress', icon: ListChecks },
  { label: 'Interview Prep', to: '/coach/farwa/interview-prep', icon: GraduationCap },
  { section: 'Writing Tools' },
  { label: 'Essay Workspace', to: '/coach/farwa/essays', icon: FileText },
  { label: 'PS Checker', to: '/coach/farwa/ps-checker', icon: PenTool },
  { label: 'Session Guide', to: '/coach/farwa/guide', icon: BookOpen },
  { section: 'Financials' },
  { label: 'Payments Received', to: '/coach/farwa/payments', icon: CreditCard },
  { section: 'Admin' },
  { label: 'Flag to Thomas', to: '/coach/farwa/flags', icon: Flag },
  { label: 'Student Portal Preview', to: '/coach/farwa/student-portal', icon: LayoutDashboard },
];
