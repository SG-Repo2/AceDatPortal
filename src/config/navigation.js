import {
  Award,
  BarChart3,
  CalendarDays,
  CheckCircle,
  ClipboardList,
  Clock,
  CreditCard,
  ExternalLink,
  FileCheck,
  FileText,
  Flag,
  LayoutDashboard,
  LineChart,
  ListChecks,
  MessageSquare,
  Milestone,
  NotebookText,
  School,
  Settings,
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

// Application-only nav for Farwa's students (STU001, STU002, STU003)
// No DAT tools — only application coaching content
export const farwaStudentNavigation = [
  { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
  { label: 'Personal Statement', to: '/student/personal-statement', icon: FileText },
  { label: 'Payments', to: '/student/payments', icon: CreditCard },
  { label: 'Settings', to: '/student/settings', icon: Settings },
];

export const coachNavigation = [
  { label: 'Dashboard', to: '/coach/dashboard', icon: LayoutDashboard },
  { section: 'Students' },
  { label: 'Students', to: '/coach/students', icon: Users },
  { label: 'Add Student', to: '/coach/onboard-student', icon: UserPlus },
  { section: 'DAT Prep' },
  { label: 'Sessions', to: '/coach/sessions', icon: Clock },
  { label: 'Planning Hub', to: '/coach/planning-hub', icon: CalendarDays },
  { label: 'MQL Aggregator', to: '/coach/mql-aggregator', icon: BarChart3 },
  { label: 'DAT Results', to: '/coach/dat-results', icon: Award },
  { label: 'Payments', to: '/coach/payments', icon: CreditCard },
  { section: 'Post-DAT' },
  { label: 'App Coaching', to: '/coach/farwa/dashboard', icon: ClipboardList },
  { label: 'School List Builder', to: '/school-list.html', icon: School, external: true },
];

// ── Farwa portal navigation (v3 redesign) ──
// Matches the new Farwa portal design with all sections
export const farwaNavigation = [
  { section: 'Overview' },
  { label: 'Home', to: '/coach/farwa/dashboard', icon: LayoutDashboard },
  { label: 'My Students', to: '/coach/farwa/students', icon: Users },
  { section: 'Session Logs' },
  { label: 'Meeting Notes', to: '/coach/farwa/meeting-notes', icon: NotebookText },
  { label: 'Hours by Student', to: '/coach/farwa/hours', icon: Clock },
  { section: 'App Tools' },
  { label: 'App Cycle Tracker', to: '/coach/farwa/cycle', icon: CheckCircle },
  { label: 'Document Status', to: '/coach/farwa/docs', icon: FileCheck },
  { label: 'Student Progress', to: '/coach/farwa/progress', icon: ListChecks },
  { section: 'Financials' },
  { label: 'Payments Received', to: '/coach/farwa/payments', icon: CreditCard },
  { section: 'Tools' },
  { label: 'PS Checker', to: '/coach/farwa/ps-checker', icon: PenTool },
  { label: 'Session Notes', to: '/coach/farwa/session-notes', icon: MessageSquare },
  { label: 'Session Guide', to: '/coach/farwa/guide', icon: BookOpen },
  { section: 'Admin' },
  { label: 'Flag to Thomas', to: '/coach/farwa/flags', icon: Flag },
];
