import { useCallback } from 'react';
import { isAirtableConfigured } from '../lib/airtable/config';
import {
  Applications as ATApplications,
  PersonalStatements as ATPersonalStatements,
  MeetingNotes as ATMeetingNotes,
  SchoolLists as ATSchoolLists,
  Milestones as ATMilestones,
  CoachFlags as ATCoachFlags,
  CycleStages as ATCycleStages,
  DocumentStatus as ATDocumentStatus,
  CoachSessionNotes as ATCoachSessionNotes,
  StudentIntakes as ATStudentIntakes,
  DraftSchoolLists as ATDraftSchoolLists,
  AppTracker as ATAppTracker,
} from '../lib/airtable/tables';

const USE_AIRTABLE = isAirtableConfigured();

// ── Generic CRUD factory ────────────────────────────────────────────
// Each Farwa domain (Applications, Statements, etc.) follows the same
// save / update / delete pattern.  This factory removes ~150 lines of
// near-identical code that used to live inside PortalProvider.
function makeCrud(airtableModule, setState, setError, { idPrefix, timestampFields = ['createdAt'] }) {
  const save = async (studentIdOrData, data) => {
    // Support both call patterns:
    //   save(studentId, { ...data })   — two-arg form
    //   save({ studentId, ...data })   — single-object form
    let entry;
    if (data === undefined && typeof studentIdOrData === 'object') {
      entry = { ...studentIdOrData };
    } else {
      entry = { ...data, studentId: studentIdOrData };
    }
    for (const f of timestampFields) {
      if (!entry[f]) entry[f] = new Date().toISOString();
    }
    if (USE_AIRTABLE) {
      try {
        const created = await airtableModule.create(entry);
        entry.id = created.id || created._id;
        entry._id = created._id;
      } catch (err) {
        console.error(`[AceTheDAT] Airtable create ${idPrefix} failed:`, err);
        setError(`Failed to save: ${err.message || 'Unknown error'}`);
      }
    }
    if (!entry.id) entry.id = `${idPrefix}-${Date.now()}`;
    setState((prev) => [...prev, entry]);
    return entry;
  };

  const update = async (entryId, updates) => {
    let airtableId = null;
    const updatedData = { ...updates };
    if (timestampFields.includes('updatedAt')) {
      updatedData.updatedAt = new Date().toISOString();
    }
    setState((prev) => prev.map((item) => {
      if (item.id !== entryId && item._id !== entryId) return item;
      airtableId = item._id;
      return { ...item, ...updatedData };
    }));
    if (USE_AIRTABLE && airtableId) {
      try { await airtableModule.update(airtableId, updatedData); }
      catch (err) { console.error(`[AceTheDAT] Airtable update ${idPrefix} failed:`, err); }
    }
  };

  const remove = async (entryId) => {
    let airtableId = null;
    setState((prev) => {
      const target = prev.find((item) => item.id === entryId || item._id === entryId);
      airtableId = target?._id;
      return prev.filter((item) => item.id !== entryId && item._id !== entryId);
    });
    if (USE_AIRTABLE && airtableId) {
      try { await airtableModule.delete(airtableId); }
      catch (err) { console.error(`[AceTheDAT] Airtable delete ${idPrefix} failed:`, err); }
    }
  };

  return { save, update, remove };
}

/**
 * Creates all Farwa-domain CRUD callbacks.
 * Called once from PortalProvider with the state setters.
 */
export function createFarwaCrud({
  setApplications, setPersonalStatements, setMeetingNotes, setSchoolLists, setMilestones,
  setCoachFlags, setCycleStages, setDocumentStatus, setCoachSessionNotes,
  setStudentIntakes, setDraftSchoolLists, setAppTracker,
  setError,
}) {
  const appCrud = makeCrud(ATApplications, setApplications, setError, { idPrefix: 'app' });
  const psCrud  = makeCrud(ATPersonalStatements, setPersonalStatements, setError, { idPrefix: 'ps', timestampFields: ['createdAt', 'updatedAt'] });
  const mtgCrud = makeCrud(ATMeetingNotes, setMeetingNotes, setError, { idPrefix: 'mtg' });
  const slCrud  = makeCrud(ATSchoolLists, setSchoolLists, setError, { idPrefix: 'sl' });
  const msCrud  = makeCrud(ATMilestones, setMilestones, setError, { idPrefix: 'ms' });
  const flagCrud = makeCrud(ATCoachFlags, setCoachFlags, setError, { idPrefix: 'flag' });
  const cycleCrud = makeCrud(ATCycleStages, setCycleStages, setError, { idPrefix: 'cyc', timestampFields: [] });
  const docCrud = makeCrud(ATDocumentStatus, setDocumentStatus, setError, { idPrefix: 'doc', timestampFields: [] });
  const sessNoteCrud = makeCrud(ATCoachSessionNotes, setCoachSessionNotes, setError, { idPrefix: 'sn', timestampFields: [] });
  const intakeCrud = makeCrud(ATStudentIntakes, setStudentIntakes, setError, { idPrefix: 'intake', timestampFields: ['createdAt', 'updatedAt'] });
  const draftCrud = makeCrud(ATDraftSchoolLists, setDraftSchoolLists, setError, { idPrefix: 'draft', timestampFields: ['createdAt', 'updatedAt'] });
  const trackerCrud = makeCrud(ATAppTracker, setAppTracker, setError, { idPrefix: 'tracker', timestampFields: ['createdAt'] });

  return {
    saveApplication: appCrud.save,
    updateApplication: appCrud.update,
    deleteApplication: appCrud.remove,

    savePersonalStatement: psCrud.save,
    updatePersonalStatement: psCrud.update,
    deletePersonalStatement: psCrud.remove,

    saveMeetingNote: mtgCrud.save,
    updateMeetingNote: mtgCrud.update,
    deleteMeetingNote: mtgCrud.remove,

    saveSchoolListEntry: slCrud.save,
    updateSchoolListEntry: slCrud.update,
    deleteSchoolListEntry: slCrud.remove,

    saveMilestone: msCrud.save,
    updateMilestone: msCrud.update,
    deleteMilestone: msCrud.remove,

    saveCoachFlag: flagCrud.save,
    updateCoachFlag: flagCrud.update,
    deleteCoachFlag: flagCrud.remove,

    saveCycleStage: cycleCrud.save,
    updateCycleStage: cycleCrud.update,
    deleteCycleStage: cycleCrud.remove,

    saveDocumentStatus: docCrud.save,
    updateDocumentStatus: docCrud.update,
    deleteDocumentStatus: docCrud.remove,

    saveCoachSessionNote: sessNoteCrud.save,
    updateCoachSessionNote: sessNoteCrud.update,
    deleteCoachSessionNote: sessNoteCrud.remove,

    saveStudentIntake: intakeCrud.save,
    updateStudentIntake: intakeCrud.update,
    deleteStudentIntake: intakeCrud.remove,

    saveDraftSchoolList: draftCrud.save,
    updateDraftSchoolList: draftCrud.update,
    deleteDraftSchoolList: draftCrud.remove,

    saveAppTrackerEntry: trackerCrud.save,
    updateAppTrackerEntry: trackerCrud.update,
    deleteAppTrackerEntry: trackerCrud.remove,
  };
}
