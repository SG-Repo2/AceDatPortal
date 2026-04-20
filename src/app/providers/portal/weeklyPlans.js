import { getPlanId } from '../../../features/schedules/utils';
import { WEEKDAY_META } from '../../../data/manualWorkflow';
import { getStartOfWeek, toISODate } from '../../../utils/date';

function getTodayLabel() {
  return new Date().toLocaleDateString('en-US', { weekday: 'long' });
}

export function formatWeekLabel(weekStart) {
  if (!weekStart) return 'This Week';
  const start = new Date(`${weekStart}T00:00:00`);
  if (Number.isNaN(start.valueOf())) return 'This Week';
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const startLabel = start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const endLabel = end.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  return `${startLabel} - ${endLabel}`;
}

export function getPlanTimestamp(plan) {
  return new Date(
    plan?.publishedAt
      || plan?.savedAt
      || plan?.createdAt
      || plan?.weekStart
      || plan?.weekOf
      || 0,
  ).getTime();
}

export function getPlanWeekStart(plan) {
  return plan?.weekStart || plan?.weekOf || toISODate(getStartOfWeek());
}

export function createEmptyPlanTask(dayKey, taskIndex = 0) {
  return {
    id: `${dayKey.toLowerCase()}-${Date.now()}-${taskIndex}`,
    text: '',
    minutes: 45,
    mins: 45,
    note: '',
  };
}

export function normalizePlanTask(task, dayKey, taskIndex) {
  const minutes = Number(task?.minutes ?? task?.mins ?? 45) || 45;
  return {
    ...task,
    id: task?.id || `${dayKey.toLowerCase()}-${taskIndex}`,
    text: task?.text || task?.title || task?.topic || '',
    minutes,
    mins: minutes,
    note: task?.note || '',
  };
}

export function normalizePlanDay(day, index) {
  const meta = WEEKDAY_META[index];
  const dayKey = day?.id || meta.key;
  const label = day?.label || meta.label;

  return {
    ...meta,
    ...day,
    id: dayKey,
    label,
    short: day?.short || meta.short,
    isToday: label === getTodayLabel(),
    tasks: (day?.tasks || []).map((task, taskIndex) => normalizePlanTask(task, dayKey, taskIndex)),
  };
}

export function createEmptyWeeklyPlan(studentId, weekStart = toISODate(getStartOfWeek())) {
  return {
    id: getPlanId(studentId, weekStart),
    studentId,
    weekStart,
    weekOf: weekStart,
    weekLabel: formatWeekLabel(weekStart),
    status: 'draft',
    days: WEEKDAY_META.map((day, index) => normalizePlanDay(day, index)),
  };
}

export function normalizeWeeklyPlan(plan) {
  if (!plan) return null;

  const weekStart = getPlanWeekStart(plan);
  const basePlan = createEmptyWeeklyPlan(plan.studentId, weekStart);

  if (Array.isArray(plan.days)) {
    return {
      ...basePlan,
      ...plan,
      id: getPlanId(plan.studentId, weekStart),
      weekStart,
      weekOf: plan.weekOf || weekStart,
      weekLabel: plan.weekLabel || formatWeekLabel(weekStart),
      status: plan.status || 'draft',
      days: WEEKDAY_META.map((meta, index) => normalizePlanDay(plan.days[index] || meta, index)),
    };
  }

  if (plan.days && typeof plan.days === 'object') {
    return {
      ...basePlan,
      ...plan,
      id: getPlanId(plan.studentId, weekStart),
      weekStart,
      weekOf: plan.weekOf || weekStart,
      weekLabel: plan.weekLabel || formatWeekLabel(weekStart),
      status: plan.status || 'draft',
      days: WEEKDAY_META.map((meta, index) => normalizePlanDay({
        ...meta,
        tasks: plan.days[meta.key] || [],
      }, index)),
    };
  }

  return basePlan;
}

export function normalizeStoredWeeklyPlans(plans, validStudentIds) {
  return Object.entries(plans || {}).reduce((collection, [, plan]) => {
    const studentId = plan?.studentId;
    if (!studentId || (validStudentIds && !validStudentIds.has(studentId))) return collection;
    const normalizedPlan = normalizeWeeklyPlan(plan);
    if (!normalizedPlan) return collection;
    collection[normalizedPlan.id] = normalizedPlan;
    return collection;
  }, {});
}

export function buildWeeklyPlanHistory(plans) {
  const history = {};

  Object.values(plans || {}).forEach((plan) => {
    if (!plan?.studentId) return;
    if (!history[plan.studentId]) {
      history[plan.studentId] = [];
    }
    history[plan.studentId].push(plan);
  });

  Object.keys(history).forEach((studentId) => {
    history[studentId].sort((left, right) => getPlanTimestamp(right) - getPlanTimestamp(left));
  });

  return history;
}

export function getCurrentWeeklyPlanRecord(weeklyPlans, studentId, weekStart = toISODate(getStartOfWeek())) {
  if (!weeklyPlans || !studentId) return null;
  return weeklyPlans[getPlanId(studentId, weekStart)] || null;
}

export function getLatestWeeklyPlanRecord(weeklyPlans, studentId) {
  return Object.values(weeklyPlans || {})
    .filter((plan) => plan?.studentId === studentId)
    .sort((left, right) => getPlanTimestamp(right) - getPlanTimestamp(left))[0] || null;
}

export function getLatestPublishedPlanRecord(weeklyPlans, studentId) {
  return Object.values(weeklyPlans || {})
    .filter((plan) => plan?.studentId === studentId && plan?.status === 'published')
    .sort((left, right) => getPlanTimestamp(right) - getPlanTimestamp(left))[0] || null;
}

export function getPreferredStudentPlan(weeklyPlans, studentId) {
  return (
    getCurrentWeeklyPlanRecord(weeklyPlans, studentId)
    || getLatestPublishedPlanRecord(weeklyPlans, studentId)
    || getLatestWeeklyPlanRecord(weeklyPlans, studentId)
    || null
  );
}
