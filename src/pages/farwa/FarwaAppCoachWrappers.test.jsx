import { describe, expect, it } from 'vitest';
import { FarwaAnalyticsPage } from './FarwaAnalyticsPage';
import { FarwaNotificationsPage } from './FarwaNotificationsPage';
import { FarwaStudentsPage } from './FarwaStudentsPage';
import { FarwaTimelinePage } from './FarwaTimelinePage';
import { AppCoachAnalyticsPage } from '../app-coach/AppCoachAnalyticsPage';
import { AppCoachNotificationsPage } from '../app-coach/AppCoachNotificationsPage';
import { AppCoachStudentsPage } from '../app-coach/AppCoachStudentsPage';
import { AppCoachTimelinePage } from '../app-coach/AppCoachTimelinePage';

describe('Farwa app coach wrappers', () => {
  it('keep Farwa route files as thin wrappers around the generic app coach pages', () => {
    expect(FarwaStudentsPage).toBe(AppCoachStudentsPage);
    expect(FarwaAnalyticsPage).toBe(AppCoachAnalyticsPage);
    expect(FarwaNotificationsPage).toBe(AppCoachNotificationsPage);
    expect(FarwaTimelinePage).toBe(AppCoachTimelinePage);
  });
});
