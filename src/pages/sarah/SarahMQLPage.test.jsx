import { describe, expect, it } from 'vitest';
import { SarahMQLPage } from './SarahMQLPage';
import { SubjectCoachMQLPage } from '../subject-coach/SubjectCoachMQLPage';

describe('SarahMQLPage', () => {
  it('re-exports the subject coach implementation for route stability', () => {
    expect(SarahMQLPage).toBe(SubjectCoachMQLPage);
  });
});
