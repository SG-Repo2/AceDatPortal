import { useCallback } from 'react';
import { usePortal } from '../app/providers/PortalProvider';
import { useToast } from '../components/Toast';

/**
 * Wraps PortalProvider CRUD methods with toast notifications.
 * Use this in page components instead of usePortal() when you want
 * automatic success/error feedback.
 */
export function usePortalWithToast() {
  const portal = usePortal();
  const { showToast } = useToast();

  const wrapAsync = useCallback((fn, successMsg, errorMsg) => {
    return async (...args) => {
      try {
        const result = await fn(...args);
        // Handle methods that return { success, error } pattern
        if (result && result.success === false) {
          showToast(result.error || errorMsg, 'error');
          return result;
        }
        if (successMsg) showToast(successMsg, 'success');
        return result;
      } catch (err) {
        showToast(errorMsg || `Operation failed: ${err.message}`, 'error');
        throw err;
      }
    };
  }, [showToast]);

  return {
    ...portal,
    // Student CRUD
    addStudent: wrapAsync(portal.addStudent, 'Student added successfully', 'Failed to add student'),
    updateStudent: wrapAsync(portal.updateStudent, 'Student updated', 'Failed to update student'),

    // Weekly Plans
    saveWeeklyPlan: wrapAsync(portal.saveWeeklyPlan, 'Weekly plan saved', 'Failed to save weekly plan'),
    publishWeeklyPlan: wrapAsync(portal.publishWeeklyPlan, 'Weekly plan published!', 'Failed to publish weekly plan'),

    // Sessions
    saveSession: wrapAsync(portal.saveSession, 'Session logged — hours updated', 'Failed to save session'),
    deleteSession: wrapAsync(portal.deleteSession, 'Session deleted — hours restored', 'Failed to delete session'),

    // MQL
    addMqlError: wrapAsync(portal.addMqlError, 'MQL entry added', 'Failed to add MQL entry'),
    updateMqlError: wrapAsync(portal.updateMqlError, 'MQL entry updated', 'Failed to update MQL entry'),
    deleteMqlError: wrapAsync(portal.deleteMqlError, 'MQL entry deleted', 'Failed to delete MQL entry'),

    // Practice Tests
    savePracticeTest: wrapAsync(portal.savePracticeTest, 'Practice test saved', 'Failed to save practice test'),
    deletePracticeTest: wrapAsync(portal.deletePracticeTest, 'Practice test deleted', 'Failed to delete practice test'),

    // Payments
    saveStudentPayment: wrapAsync(portal.saveStudentPayment, 'Payment recorded', 'Failed to save payment'),
    deleteStudentPayment: wrapAsync(portal.deleteStudentPayment, 'Payment deleted', 'Failed to delete payment'),
    saveTeamPayment: wrapAsync(portal.saveTeamPayment, 'Team payment recorded', 'Failed to save team payment'),
    deleteTeamPayment: wrapAsync(portal.deleteTeamPayment, 'Team payment deleted', 'Failed to delete team payment'),

    // Password
    changePassword: wrapAsync(portal.changePassword, 'Password changed successfully', 'Failed to change password'),
    resetStudentPassword: wrapAsync(portal.resetStudentPassword, 'Student password reset to default', 'Failed to reset password'),

    // Farwa CRUD - Applications
    saveApplication: wrapAsync(portal.saveApplication, 'Application saved', 'Failed to save application'),
    updateApplication: wrapAsync(portal.updateApplication, 'Application updated', 'Failed to update application'),
    deleteApplication: wrapAsync(portal.deleteApplication, 'Application deleted', 'Failed to delete application'),

    // Farwa CRUD - Personal Statements
    savePersonalStatement: wrapAsync(portal.savePersonalStatement, 'Statement saved', 'Failed to save statement'),
    updatePersonalStatement: wrapAsync(portal.updatePersonalStatement, null, 'Failed to save statement'), // null = silent success for auto-save
    deletePersonalStatement: wrapAsync(portal.deletePersonalStatement, 'Statement deleted', 'Failed to delete statement'),

    // Farwa CRUD - Meeting Notes
    saveMeetingNote: wrapAsync(portal.saveMeetingNote, 'Meeting note saved', 'Failed to save meeting note'),
    updateMeetingNote: wrapAsync(portal.updateMeetingNote, 'Meeting note updated', 'Failed to update meeting note'),
    deleteMeetingNote: wrapAsync(portal.deleteMeetingNote, 'Meeting note deleted', 'Failed to delete meeting note'),

    // Farwa CRUD - School Lists
    saveSchoolListEntry: wrapAsync(portal.saveSchoolListEntry, 'School list entry saved', 'Failed to save school list entry'),
    updateSchoolListEntry: wrapAsync(portal.updateSchoolListEntry, 'School list entry updated', 'Failed to update entry'),
    deleteSchoolListEntry: wrapAsync(portal.deleteSchoolListEntry, 'School list entry deleted', 'Failed to delete entry'),

    // Farwa CRUD - Milestones
    saveMilestone: wrapAsync(portal.saveMilestone, 'Milestone saved', 'Failed to save milestone'),
    updateMilestone: wrapAsync(portal.updateMilestone, 'Milestone updated', 'Failed to update milestone'),
    deleteMilestone: wrapAsync(portal.deleteMilestone, 'Milestone deleted', 'Failed to delete milestone'),
  };
}
