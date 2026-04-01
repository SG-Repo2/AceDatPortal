export const STUDENT_PROGRAM_OPTIONS = [
  'DAT Complete',
  'DAT Complete + Application Phase',
  'Application Phase Add-On',
];

const LEGACY_PROGRAM_MAP = {
  'DAT Coaching': 'DAT Complete',
  'DAT Intensive': 'DAT Complete',
  'DAT Biology Intensive': 'DAT Complete',
  'DAT Strategy + Review': 'DAT Complete',
  'DAT Biology': 'DAT Complete',
  'DAT Chemistry': 'DAT Complete',
  'DAT Reading': 'DAT Complete',
  'DAT QR': 'DAT Complete',
  'Application Coaching': 'Application Phase Add-On',
  'Application Support': 'Application Phase Add-On',
};

export function normalizeStudentProgram(program) {
  const value = (program || '').trim();
  if (!value) return 'DAT Complete';
  return LEGACY_PROGRAM_MAP[value] || value;
}
