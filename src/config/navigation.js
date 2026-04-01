import {
  BarChart3,
  CalendarDays,
  ClipboardList,
  CreditCard,
  FileText,
  LayoutDashboard,
  LineChart,
  ListChecks,
  Milestone,
  NotebookText,
  School,
  Settings,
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

// Extended student nav for Farwa's application coaching students (STU001, STU002, STU003)
export const farwaStudentNavigation = [
  { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
  { label: 'Weekly Plan', to: '/student/weekly-plan', icon: CalendarDays },
  { label: 'Practice Tests', to: '/student/practice-tests', icon: LineChart },
  { label: 'Personal Statement', to: '/student/personal-statement', icon: FileText },
  { label: 'MQL', to: '/student/mql', icon: NotebookText },
  { label: 'Payments', to: '/student/payments', icon: CreditCard },
  { label: 'Settings', to: '/student/settings', icon: Settings },
];

export const coachNavigation = [
  { label: 'Dashboard', to: '/coach/dashboard', icon: LayoutDashboard },
  { label: 'Students', to: '/coach/students', icon: Users },
  { label: 'Planning Hub', to: '/coach/planning-hub', icon: CalendarDays },
  { label: 'MQL Aggregator', to: '/coach/mql-aggregator', icon: BarChart3 },
  { label: 'Payments', to: '/coach/payments', icon: CreditCard },
  { label: 'App Coaching', to: '/coach/farwa/dashboard', icon: ClipboardList },
];

export const farwaNavigation = [
  { label: 'Home', to: '/coach/farwa/dashboard', icon: LayoutDashboard },
  { label: 'My Students', to: '/coach/farwa/students', icon: Users },
  { label: 'Applications', to: '/coach/farwa/applications', icon: ClipboardList },
  { label: 'Personal Statements', to: '/coach/farwa/personal-statements', icon: FileText },
  { label: 'Meeting Notes', to: '/coach/farwa/meeting-notes', icon: NotebookText },
  { label: 'School Lists', to: '/coach/farwa/school-lists', icon: School },
  { label: 'Milestones', to: '/coach/farwa/milestones', icon: Milestone },
];
