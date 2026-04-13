/**
 * Student scope helpers for filtering local records/maps by assigned students.
 */
export function isLegacyDemoEmail(email, legacyDemoEmailSuffix = '.demo') {
  return typeof email === 'string' && email.toLowerCase().endsWith(legacyDemoEmailSuffix);
}

export function filterLegacyDemoStudents(students, legacyDemoEmailSuffix = '.demo') {
  return (Array.isArray(students) ? students : []).filter(
    (student) => !isLegacyDemoEmail(student?.email, legacyDemoEmailSuffix),
  );
}

export function getNextStudentId(students) {
  const nextNumber = (Array.isArray(students) ? students : []).reduce((max, student) => {
    const numericId = Number(String(student?.id || '').replace(/\D/g, ''));
    return Number.isFinite(numericId) ? Math.max(max, numericId) : max;
  }, 0) + 1;

  return `S${String(nextNumber).padStart(2, '0')}`;
}

export function filterStudentScopedList(records, validStudentIds) {
  return (Array.isArray(records) ? records : []).filter((record) => validStudentIds.has(record?.studentId));
}

export function filterStudentScopedMap(records, validStudentIds) {
  return Object.entries(records || {}).reduce((collection, [key, value]) => {
    const studentId = value?.studentId || key.split(':')[0] || key;
    if (validStudentIds.has(studentId)) {
      collection[key] = value;
    }
    return collection;
  }, {});
}
