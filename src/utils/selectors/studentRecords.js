/**
 * Shared selector helpers for grouping student-linked records.
 */
export function buildStudentRecordMap(records, sorter) {
  const byStudentId = new Map();

  (Array.isArray(records) ? records : []).forEach((record) => {
    const studentId = record?.studentId;
    if (!studentId) return;
    const existing = byStudentId.get(studentId);
    if (existing) {
      existing.push(record);
      return;
    }
    byStudentId.set(studentId, [record]);
  });

  if (typeof sorter === 'function') {
    byStudentId.forEach((items) => items.sort(sorter));
  }

  return byStudentId;
}

export function normalizeStringList(values) {
  return [...new Set(
    (Array.isArray(values) ? values : [values])
      .map((value) => String(value || '').trim().toLowerCase())
      .filter(Boolean),
  )];
}

export function getMqlStatsFromEntries(entries = []) {
  return entries.reduce((collection, entry) => {
    collection[entry.section] = (collection[entry.section] || 0) + 1;
    return collection;
  }, {});
}
