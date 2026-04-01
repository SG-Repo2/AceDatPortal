import {
  Award,
  BarChart3,
  CalendarDays,
  ClipboardList,
  CreditCard,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LineChart,
  ListChecks,
  Milestone,
  NotebookText,
  School,
  Settings,
  UserPlus,
  Users,
} from 'lucide-react';

export const studentNavigation = [
  { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
  { label: 'Weekly Plan', to: '/student/weekly-plan', icon: CalendarDays },
  { label: 'Practice Tests', to: '/student/practice-tests', icon: LineChart },
  { label: 'MQL', to: '/student/mql', icon: NotebookText },
  { label: 'Payments', to: '/student/payments', icon: CreditCard },
  { label: 'Settings', to: '/student/settings', icon: Settings },
];

// Application-only nav for Farwa's students (STU001, STU002, STU003)
// No DAT tools — only application coaching content
// To give a student access to the School List Builder, uncomment the line below
export const farwaStudentNavigation = [
  { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
  { label: 'Personal Statement', to: '/student/personal-statement', icon: FileText },
  // { label: 'School List Builder', to: '/school-list.html', icon: School, external: true },
  { label: 'Payments', to: '/student/payments', icon: CreditCard },
  { label: 'Settings', to: '/student/settings', icon: Settings },
];

export const coachNavigation = [
  { label: 'Dashboard', to: '/coach/dashboard', icon: LayoutDashboard },
  { section: 'Students' },
  { label: 'Students', to: '/coach/students', icon: Users },
  { label: 'Add Student', to: '/coach/onboard-student', icon: UserPlus },
  { section: 'DAT Prep' },
  { label: 'Planning Hub', to: '/coach/planning-hub', icon: CalendarDays },
  { label: 'MQL Aggregator', to: '/coach/mql-aggregator', icon: BarChart3 },
  { label: 'DAT Results', to: '/coach/dat-results', icon: Award },
  { label: 'Payments', to: '/coach/payments', icon: CreditCard },
  { section: 'Post-DAT' },
  { label: 'App Coaching', to: '/coach/farwa/dashboard', icon: ClipboardList },
  { label: 'School List Builder', to: '/school-list.html', icon: School, external: true },
];

export const farwaNavigation = [
  { label: 'Home', to: '/coach/farwa/dashboard', icon: LayoutDashboard },
  { label: 'My Students', to: '/coach/farwa/students', icon: Users },
  { label: 'Applications', to: '/coach/farwa/applications', icon: ClipboardList },
  { label: 'Personal Statements', to: '/coach/farwa/personal-statements', icon: FileText },
  { label: 'Meeting Notes', to: '/coach/farwa/meeting-notes', icon: NotebookText },
  { label: 'School Lists', to: '/coach/farwa/school-lists', icon: School },
  { label: 'Milestones', to: '/coach/farwa/milestones', icon: Milestone },
  { label: 'School List Builder', to: '/school-list.html', icon: School, external: true },
];
