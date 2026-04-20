import { afterEach, describe, expect, it, vi } from 'vitest';
import { WEEKDAY_META } from '../../../data/manualWorkflow';
import { getPlanId } from '../../../features/schedules/utils';
import {
  buildWeeklyPlanHistory,
  getPreferredStudentPlan,
  normalizeWeeklyPlan,
} from './weeklyPlans';

afterEach(() => {
  vi.useRealTimers();
});

describe('normalizeWeeklyPlan', () => {
  it('converts legacy object-shaped days into the normalized plan shape', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-15T12:00:00.000Z'));

    const mondayKey = WEEKDAY_META[0].key;
    const legacyPlan = {
      studentId: 'S01',
      weekStart: '2026-04-13',
      days: {
        [mondayKey]: [{ title: 'Review biology misses', mins: '60' }],
      },
    };

    const normalized = normalizeWeeklyPlan(legacyPlan);

    expect(normalized).toMatchObject({
      id: getPlanId('S01', '2026-04-13'),
      studentId: 'S01',
      weekStart: '2026-04-13',
      weekOf: '2026-04-13',
      status: 'draft',
    });
    expect(normalized.days).toHaveLength(WEEKDAY_META.length);
    expect(normalized.days[0].tasks).toHaveLength(1);
    expect(normalized.days[0].tasks[0]).toMatchObject({
      text: 'Review biology misses',
      minutes: 60,
      mins: 60,
      note: '',
    });
  });
});

describe('buildWeeklyPlanHistory', () => {
  it('sorts each student history by the existing timestamp precedence', () => {
    const olderPublishedPlan = {
      id: 'plan-older',
      studentId: 'S01',
      weekStart: '2026-03-30',
      status: 'published',
      publishedAt: '2026-04-02T12:00:00.000Z',
    };
    const newestSavedPlan = {
      id: 'plan-newest',
      studentId: 'S01',
      weekStart: '2026-04-06',
      status: 'draft',
      savedAt: '2026-04-09T12:00:00.000Z',
    };
    const otherStudentPlan = {
      id: 'plan-other-student',
      studentId: 'S02',
      weekStart: '2026-04-06',
      createdAt: '2026-04-07T12:00:00.000Z',
    };

    const history = buildWeeklyPlanHistory({
      [olderPublishedPlan.id]: olderPublishedPlan,
      [newestSavedPlan.id]: newestSavedPlan,
      [otherStudentPlan.id]: otherStudentPlan,
    });

    expect(history.S01.map((plan) => plan.id)).toEqual(['plan-newest', 'plan-older']);
    expect(history.S02.map((plan) => plan.id)).toEqual(['plan-other-student']);
  });
});

describe('getPreferredStudentPlan', () => {
  it('prefers current week, then latest published, then latest overall plan', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-04-15T12:00:00.000Z'));

    const currentWeekPlan = {
      id: getPlanId('S01', '2026-04-13'),
      studentId: 'S01',
      weekStart: '2026-04-13',
      status: 'draft',
    };
    const latestPublishedPlan = {
      id: getPlanId('S01', '2026-04-06'),
      studentId: 'S01',
      weekStart: '2026-04-06',
      status: 'published',
      publishedAt: '2026-04-10T12:00:00.000Z',
    };
    const latestOverallPlan = {
      id: getPlanId('S01', '2026-04-20'),
      studentId: 'S01',
      weekStart: '2026-04-20',
      status: 'draft',
      savedAt: '2026-04-21T12:00:00.000Z',
    };

    expect(getPreferredStudentPlan({
      [currentWeekPlan.id]: currentWeekPlan,
      [latestPublishedPlan.id]: latestPublishedPlan,
      [latestOverallPlan.id]: latestOverallPlan,
    }, 'S01')).toBe(currentWeekPlan);

    expect(getPreferredStudentPlan({
      [latestPublishedPlan.id]: latestPublishedPlan,
      [latestOverallPlan.id]: latestOverallPlan,
    }, 'S01')).toBe(latestPublishedPlan);

    expect(getPreferredStudentPlan({
      [latestOverallPlan.id]: latestOverallPlan,
    }, 'S01')).toBe(latestOverallPlan);
  });
});
