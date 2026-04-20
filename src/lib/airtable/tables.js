// ── Table-specific helpers (field mapping + domain CRUD) ────────────
// Each table gets a thin wrapper that maps between the portal's internal
// field names and Airtable column names. This keeps every other file in
// the codebase unaware of Airtable naming conventions.

import { AIRTABLE_CONFIG } from './config';
import {
  listRecords,
  createRecords,
  updateRecords,
  deleteRecords,
  findRecord,
} from './client';
import { escapeFormulaValue } from './escapeFormula';

function readStringListField(value) {
  if (Array.isArray(value)) {
    return [...new Set(value.map((entry) => String(entry).trim()).filter(Boolean))];
  }

  if (value == null || value === '') return [];

  return [...new Set(String(value).split(/[\n,;|]/g).map((entry) => entry.trim()).filter(Boolean))];
}

// ════════════════════════════════════════════════════════════════════
// STUDENTS
// ════════════════════════════════════════════════════════════════════

function studentFromAirtable(r) {
  return {
    _id: r._id,
    id: r['Portal ID'] || '',
    name: r['Full Name'] || '',
    email: (r['Email'] || '').toLowerCase(),
    phone: r['Phone'] || '',
    coach: r['Coach'] || 'Thomas',
    testDate: r['Test Date'] || '',
    program: r['Package Type'] || 'DAT Coaching',
    phase: r['Phase'] || 'Foundation',
    totalPackageHours: Number(r['Total Package Hours']) || 0,
    packagePrice: Number(r['Package Price'] ?? r['Package Cost']) || 0,
    usedHours: Number(r['Used Hours']) || 0,
    remainingHours: Number(r['Remaining Hours']) || 0,
    status: r['Status'] || 'Active',
    amountPaid: Number(r['Amount Paid']) || 0,
    remainingBalance: Number(r['Balance Due']) || 0,
    // Baseline fields — intentionally undefined when absent so hydration
    // can detect "not set" vs "explicitly 0".
    usageBaselineHours: r['Usage Baseline Hours'] != null ? Number(r['Usage Baseline Hours']) : undefined,
    paymentBaselinePaid: r['Payment Baseline Paid'] != null ? Number(r['Payment Baseline Paid']) : undefined,
    nextPaymentDate: r['Next Payment Due'] || '',
    installmentCount: Number(r['Installment Count']) || 0,
    installmentAmount: Number(r['Installment Amount']) || 0,
    nextInstallmentDate: r['Next Installment Date'] || '',
    weeklyCommitmentHours: Number(r['Weekly Commitment Hours']) || 15,
    coachNote: r['Notes'] || '',
    color: r['Color'] || '#C9A84C',
    // Official DAT scores (200-600 scale, null = not yet taken)
    datScores: {
      AA:    r['DAT AA']    != null ? Number(r['DAT AA'])    : null,
      TS:    r['DAT TS']    != null ? Number(r['DAT TS'])    : null,
      Bio:   r['DAT Bio']   != null ? Number(r['DAT Bio'])   : null,
      GChem: r['DAT GChem'] != null ? Number(r['DAT GChem']) : null,
      OChem: r['DAT OChem'] != null ? Number(r['DAT OChem']) : null,
      PAT:   r['DAT PAT']   != null ? Number(r['DAT PAT'])   : null,
      QR:    r['DAT QR']    != null ? Number(r['DAT QR'])    : null,
      RC:    r['DAT RC']    != null ? Number(r['DAT RC'])    : null,
    },
    datDate: r['DAT Date'] || '',
  };
}

function studentToAirtable(s) {
  const fields = {};
  if (s.id !== undefined) fields['Portal ID'] = s.id;
  if (s.name !== undefined) fields['Full Name'] = s.name;
  if (s.email !== undefined) fields['Email'] = s.email;
  if (s.phone !== undefined) fields['Phone'] = s.phone;
  if (s.coach !== undefined) fields['Coach'] = s.coach;
  if (s.testDate !== undefined) fields['Test Date'] = s.testDate || null;
  if (s.program !== undefined) fields['Package Type'] = s.program;
  if (s.phase !== undefined) fields['Phase'] = s.phase;
  if (s.totalPackageHours !== undefined) fields['Total Package Hours'] = Number(s.totalPackageHours) || 0;
  if (s.packagePrice !== undefined) {
    fields['Package Price'] = Number(s.packagePrice) || 0;
    fields['Package Cost'] = Number(s.packagePrice) || 0;  // Airtable legacy column name
  }
  if (s.usedHours !== undefined) fields['Used Hours'] = Number(s.usedHours) || 0;
  if (s.remainingHours !== undefined) fields['Remaining Hours'] = Number(s.remainingHours) || 0;
  if (s.status !== undefined) fields['Status'] = s.status;
  if (s.amountPaid !== undefined) fields['Amount Paid'] = Number(s.amountPaid) || 0;
  if (s.remainingBalance !== undefined) fields['Balance Due'] = Number(s.remainingBalance) || 0;
  if (s.usageBaselineHours !== undefined) fields['Usage Baseline Hours'] = Number(s.usageBaselineHours) || 0;
  if (s.paymentBaselinePaid !== undefined) fields['Payment Baseline Paid'] = Number(s.paymentBaselinePaid) || 0;
  if (s.nextPaymentDate !== undefined) fields['Next Payment Due'] = s.nextPaymentDate || null;
  if (s.installmentCount !== undefined) fields['Installment Count'] = Number(s.installmentCount) || 0;
  if (s.installmentAmount !== undefined) fields['Installment Amount'] = Number(s.installmentAmount) || 0;
  if (s.nextInstallmentDate !== undefined) fields['Next Installment Date'] = s.nextInstallmentDate || null;
  if (s.weeklyCommitmentHours !== undefined) fields['Weekly Commitment Hours'] = Number(s.weeklyCommitmentHours) || 15;
  if (s.coachNote !== undefined) fields['Notes'] = s.coachNote;
  if (s.color !== undefined) fields['Color'] = s.color;
  // Official DAT scores
  if (s.datScores) {
    if (s.datScores.AA    != null) fields['DAT AA']    = Number(s.datScores.AA);
    if (s.datScores.TS    != null) fields['DAT TS']    = Number(s.datScores.TS);
    if (s.datScores.Bio   != null) fields['DAT Bio']   = Number(s.datScores.Bio);
    if (s.datScores.GChem != null) fields['DAT GChem'] = Number(s.datScores.GChem);
    if (s.datScores.OChem != null) fields['DAT OChem'] = Number(s.datScores.OChem);
    if (s.datScores.PAT   != null) fields['DAT PAT']   = Number(s.datScores.PAT);
    if (s.datScores.QR    != null) fields['DAT QR']    = Number(s.datScores.QR);
    if (s.datScores.RC    != null) fields['DAT RC']    = Number(s.datScores.RC);
  }
  if (s.datDate !== undefined) fields['DAT Date'] = s.datDate || null;
  return fields;
}

export const Students = {
  table: () => AIRTABLE_CONFIG.tables.students,

  async list() {
    const records = await listRecords(this.table(), {
      sort: [{ field: 'Full Name', direction: 'asc' }],
    });
    return records.map(studentFromAirtable);
  },

  async getByPortalId(portalId) {
    const r = await findRecord(this.table(), `{Portal ID} = '${escapeFormulaValue(portalId)}'`);
    return r ? studentFromAirtable(r) : null;
  },

  async create(data) {
    const r = await createRecords(this.table(), studentToAirtable(data));
    return studentFromAirtable(r);
  },

  async update(airtableId, data) {
    const r = await updateRecords(this.table(), { _id: airtableId, ...studentToAirtable(data) });
    return studentFromAirtable(r);
  },

  async delete(airtableId) {
    await deleteRecords(this.table(), airtableId);
  },
};

// ════════════════════════════════════════════════════════════════════
// SESSIONS
// ════════════════════════════════════════════════════════════════════

function sessionFromAirtable(r) {
  return {
    _id: r._id,
    id: r['Session ID'] || r._id,
    studentId: r['Student Portal ID'] || '',
    studentName: r['Student Name'] || '',
    coach: r['Coach'] || 'Thomas',
    date: r['Date'] || '',
    hours: Number(r['Duration (hrs)']) || 0,
    duration: Number(r['Duration (hrs)']) || 0,
    topicSummary: r['Topic'] || '',
    sessionType: r['Type'] || 'Tutoring',
    homework: r['Homework'] || '',
    note: r['Notes'] || '',
    nextSteps: r['Next Steps'] || '',
    status: r['Status'] || 'Completed',
    zoomLink: r['Zoom Link'] || '',
    startTime: r['Start Time'] || '',
    calendarEventId: r['Calendar Event ID'] || '',
  };
}

function sessionToAirtable(s) {
  const fields = {};
  if (s.id !== undefined) fields['Session ID'] = s.id;
  if (s.studentId !== undefined) fields['Student Portal ID'] = s.studentId;
  if (s.studentName !== undefined) fields['Student Name'] = s.studentName;
  if (s.coach !== undefined) fields['Coach'] = s.coach;
  if (s.date !== undefined) fields['Date'] = s.date;
  if (s.hours !== undefined) fields['Duration (hrs)'] = Number(s.hours) || 0;
  if (s.duration !== undefined && s.hours === undefined) fields['Duration (hrs)'] = Number(s.duration) || 0;
  if (s.topicSummary !== undefined) fields['Topic'] = s.topicSummary;
  if (s.sessionType !== undefined) fields['Type'] = s.sessionType;
  if (s.homework !== undefined) fields['Homework'] = s.homework;
  if (s.note !== undefined) fields['Notes'] = s.note;
  if (s.nextSteps !== undefined) fields['Next Steps'] = s.nextSteps;
  if (s.status !== undefined) fields['Status'] = s.status;
  if (s.zoomLink !== undefined) fields['Zoom Link'] = s.zoomLink;
  if (s.startTime !== undefined) fields['Start Time'] = s.startTime;
  if (s.calendarEventId !== undefined) fields['Calendar Event ID'] = s.calendarEventId;
  return fields;
}

export const Sessions = {
  table: () => AIRTABLE_CONFIG.tables.sessions,

  async list() {
    const records = await listRecords(this.table(), {
      sort: [{ field: 'Date', direction: 'desc' }],
    });
    return records.map(sessionFromAirtable);
  },

  async listForStudent(portalId) {
    const records = await listRecords(this.table(), {
      filterByFormula: `{Student Portal ID} = '${escapeFormulaValue(portalId)}'`,
      sort: [{ field: 'Date', direction: 'desc' }],
    });
    return records.map(sessionFromAirtable);
  },

  async create(data) {
    const r = await createRecords(this.table(), sessionToAirtable(data));
    return sessionFromAirtable(r);
  },

  async update(airtableId, data) {
    const r = await updateRecords(this.table(), { _id: airtableId, ...sessionToAirtable(data) });
    return sessionFromAirtable(r);
  },

  async delete(airtableId) {
    await deleteRecords(this.table(), airtableId);
  },
};

// ════════════════════════════════════════════════════════════════════
// PAYMENTS
// ════════════════════════════════════════════════════════════════════

function paymentFromAirtable(r) {
  return {
    _id: r._id,
    id: r._id,
    studentId: r['Student Portal ID'] || '',
    date: r['Date'] || '',
    amount: Number(r['Amount']) || 0,
    method: r['Method'] || 'Manual',
    kind: r['Kind'] || 'Payment',
    note: r['Note'] || '',
    // Team payout fields
    payee: r['Payee'] || '',
    isTeamPayout: r['Is Team Payout'] || false,
  };
}

function paymentToAirtable(p) {
  const fields = {};
  if (p.studentId !== undefined) fields['Student Portal ID'] = p.studentId;
  if (p.date !== undefined) fields['Date'] = p.date;
  if (p.amount !== undefined) fields['Amount'] = Number(p.amount) || 0;
  if (p.method !== undefined) fields['Method'] = p.method;
  if (p.kind !== undefined) fields['Kind'] = p.kind;
  if (p.note !== undefined) fields['Note'] = p.note;
  if (p.payee !== undefined) fields['Payee'] = p.payee;
  if (p.isTeamPayout !== undefined) fields['Is Team Payout'] = p.isTeamPayout;
  return fields;
}

export const Payments = {
  table: () => AIRTABLE_CONFIG.tables.payments,

  async listStudentPayments() {
    const records = await listRecords(this.table(), {
      filterByFormula: `NOT({Is Team Payout})`,
      sort: [{ field: 'Date', direction: 'desc' }],
    });
    return records.map(paymentFromAirtable);
  },

  async listTeamPayments() {
    const records = await listRecords(this.table(), {
      filterByFormula: `{Is Team Payout} = TRUE()`,
      sort: [{ field: 'Date', direction: 'desc' }],
    });
    return records.map(paymentFromAirtable);
  },

  async listForStudent(portalId) {
    const records = await listRecords(this.table(), {
      filterByFormula: `AND({Student Portal ID} = '${escapeFormulaValue(portalId)}', NOT({Is Team Payout}))`,
      sort: [{ field: 'Date', direction: 'desc' }],
    });
    return records.map(paymentFromAirtable);
  },

  async create(data) {
    const r = await createRecords(this.table(), paymentToAirtable(data));
    return paymentFromAirtable(r);
  },

  async update(airtableId, data) {
    const r = await updateRecords(this.table(), { _id: airtableId, ...paymentToAirtable(data) });
    return paymentFromAirtable(r);
  },

  async delete(airtableId) {
    await deleteRecords(this.table(), airtableId);
  },
};

// ════════════════════════════════════════════════════════════════════
// MQL ENTRIES
// ════════════════════════════════════════════════════════════════════

function mqlFromAirtable(r) {
  return {
    _id: r._id,
    id: r._id,
    studentId: r['Student Portal ID'] || '',
    date: r['Date'] || '',
    createdAt: r['Created At'] || r['Date'] || new Date().toISOString(),
    section: r['Section'] || '',
    errorType: r['Error Type'] || '',
    questionReference: r['Question Source'] || '',
    explanation: r['Explanation'] || '',
    description: r['Explanation'] || '',
    correctReasoning: r['Correct Reasoning'] || '',
    correction: r['Correct Reasoning'] || '',
    actionItem: r['Action Item'] || '',
    resolved: r['Resolved'] || false,
    myAnswer: r['My Answer'] || '',
    correctAnswer: r['Correct Answer'] || '',
    concept: r['Concept'] || '',
    patternFlag: r['Pattern Flag'] || '',
    confidence: r['Confidence'] || 0,
  };
}

function mqlToAirtable(m) {
  const fields = {};
  if (m.studentId !== undefined) fields['Student Portal ID'] = m.studentId;
  if (m.date !== undefined) fields['Date'] = m.date;
  if (m.createdAt !== undefined) fields['Created At'] = m.createdAt;
  if (m.section !== undefined) fields['Section'] = m.section;
  if (m.errorType !== undefined) fields['Error Type'] = m.errorType;
  if (m.questionReference !== undefined) fields['Question Source'] = m.questionReference;
  if (m.explanation !== undefined) fields['Explanation'] = m.explanation;
  if (m.correctReasoning !== undefined) fields['Correct Reasoning'] = m.correctReasoning;
  if (m.actionItem !== undefined) fields['Action Item'] = m.actionItem;
  if (m.resolved !== undefined) fields['Resolved'] = m.resolved;
  if (m.myAnswer !== undefined) fields['My Answer'] = m.myAnswer;
  if (m.correctAnswer !== undefined) fields['Correct Answer'] = m.correctAnswer;
  if (m.concept !== undefined) fields['Concept'] = m.concept;
  if (m.patternFlag !== undefined) fields['Pattern Flag'] = m.patternFlag;
  if (m.confidence !== undefined) fields['Confidence'] = m.confidence;
  return fields;
}

export const MQLEntries = {
  table: () => AIRTABLE_CONFIG.tables.mqlEntries,

  async list() {
    const records = await listRecords(this.table(), {
      sort: [{ field: 'Date', direction: 'desc' }],
    });
    return records.map(mqlFromAirtable);
  },

  async listForStudent(portalId) {
    const records = await listRecords(this.table(), {
      filterByFormula: `{Student Portal ID} = '${escapeFormulaValue(portalId)}'`,
      sort: [{ field: 'Date', direction: 'desc' }],
    });
    return records.map(mqlFromAirtable);
  },

  async create(data) {
    const r = await createRecords(this.table(), mqlToAirtable(data));
    return mqlFromAirtable(r);
  },

  async update(airtableId, data) {
    const r = await updateRecords(this.table(), { _id: airtableId, ...mqlToAirtable(data) });
    return mqlFromAirtable(r);
  },

  async delete(airtableId) {
    await deleteRecords(this.table(), airtableId);
  },
};

// ════════════════════════════════════════════════════════════════════
// WEEKLY PLANS  (stored as JSON blob per student-week)
// ════════════════════════════════════════════════════════════════════

function planFromAirtable(r) {
  let days = [];
  try {
    days = JSON.parse(r['Days JSON'] || '[]');
  } catch {
    days = [];
  }

  return {
    _id: r._id,
    id: r['Plan ID'] || r._id,
    studentId: r['Student Portal ID'] || '',
    weekStart: r['Week Start'] || '',
    weekOf: r['Week Start'] || '',
    status: r['Status'] || 'draft',
    publishedAt: r['Published At'] || '',
    savedAt: r['Saved At'] || '',
    days,
  };
}

function planToAirtable(p) {
  const fields = {};
  if (p.id !== undefined) fields['Plan ID'] = p.id;
  if (p.studentId !== undefined) fields['Student Portal ID'] = p.studentId;
  if (p.weekStart !== undefined) fields['Week Start'] = p.weekStart;
  if (p.status !== undefined) fields['Status'] = p.status;
  if (p.publishedAt !== undefined) fields['Published At'] = p.publishedAt;
  if (p.savedAt !== undefined) fields['Saved At'] = p.savedAt || new Date().toISOString();
  if (p.days !== undefined) fields['Days JSON'] = JSON.stringify(p.days);
  return fields;
}

export const WeeklyPlans = {
  table: () => AIRTABLE_CONFIG.tables.weeklyPlans,

  async list() {
    const records = await listRecords(this.table(), {
      sort: [{ field: 'Week Start', direction: 'desc' }],
    });
    return records.map(planFromAirtable);
  },

  async listForStudent(portalId) {
    const records = await listRecords(this.table(), {
      filterByFormula: `{Student Portal ID} = '${escapeFormulaValue(portalId)}'`,
      sort: [{ field: 'Week Start', direction: 'desc' }],
    });
    return records.map(planFromAirtable);
  },

  async findByPlanId(planId) {
    const r = await findRecord(this.table(), `{Plan ID} = '${escapeFormulaValue(planId)}'`);
    return r ? planFromAirtable(r) : null;
  },

  async create(data) {
    const r = await createRecords(this.table(), planToAirtable(data));
    return planFromAirtable(r);
  },

  async update(airtableId, data) {
    const r = await updateRecords(this.table(), { _id: airtableId, ...planToAirtable(data) });
    return planFromAirtable(r);
  },

  async upsert(data) {
    // Try to find existing plan by Plan ID
    const existing = await this.findByPlanId(data.id);
    if (existing) {
      return this.update(existing._id, data);
    }
    return this.create(data);
  },

  async delete(airtableId) {
    await deleteRecords(this.table(), airtableId);
  },
};

// ════════════════════════════════════════════════════════════════════
// PRACTICE TESTS
// ════════════════════════════════════════════════════════════════════

function practiceTestFromAirtable(r) {
  return {
    _id: r._id,
    id: r._id,
    studentId: r['Student Portal ID'] || '',
    testNumber: Number(r['Test Number']) || 1,
    date: r['Date'] || '',
    takenOn: r['Date'] || '',
    sections: {
      Bio: r['Bio'] != null ? Number(r['Bio']) : null,
      GChem: r['GChem'] != null ? Number(r['GChem']) : null,
      OChem: r['OChem'] != null ? Number(r['OChem']) : null,
      PAT: r['PAT'] != null ? Number(r['PAT']) : null,
      QR: r['QR'] != null ? Number(r['QR']) : null,
      RC: r['RC'] != null ? Number(r['RC']) : null,
    },
    notes: r['Notes'] || '',
    createdAt: r['Created At'] || '',
  };
}

function practiceTestToAirtable(pt) {
  const fields = {};
  if (pt.studentId !== undefined) fields['Student Portal ID'] = pt.studentId;
  if (pt.testNumber !== undefined) fields['Test Number'] = Number(pt.testNumber) || 1;
  if (pt.date !== undefined || pt.takenOn !== undefined) fields['Date'] = pt.date || pt.takenOn || null;
  if (pt.sections) {
    if (pt.sections.Bio != null) fields['Bio'] = Number(pt.sections.Bio);
    if (pt.sections.GChem != null) fields['GChem'] = Number(pt.sections.GChem);
    if (pt.sections.OChem != null) fields['OChem'] = Number(pt.sections.OChem);
    if (pt.sections.PAT != null) fields['PAT'] = Number(pt.sections.PAT);
    if (pt.sections.QR != null) fields['QR'] = Number(pt.sections.QR);
    if (pt.sections.RC != null) fields['RC'] = Number(pt.sections.RC);
  }
  if (pt.notes !== undefined) fields['Notes'] = pt.notes;
  if (pt.createdAt !== undefined) fields['Created At'] = pt.createdAt;
  return fields;
}

export const PracticeTests = {
  table: () => AIRTABLE_CONFIG.tables.practiceTests,

  async list() {
    const records = await listRecords(this.table(), {
      sort: [{ field: 'Test Number', direction: 'asc' }],
    });
    return records.map(practiceTestFromAirtable);
  },

  async listForStudent(portalId) {
    const records = await listRecords(this.table(), {
      filterByFormula: `{Student Portal ID} = '${escapeFormulaValue(portalId)}'`,
      sort: [{ field: 'Test Number', direction: 'asc' }],
    });
    return records.map(practiceTestFromAirtable);
  },

  async create(data) {
    const r = await createRecords(this.table(), practiceTestToAirtable(data));
    return practiceTestFromAirtable(r);
  },

  async update(airtableId, data) {
    const r = await updateRecords(this.table(), { _id: airtableId, ...practiceTestToAirtable(data) });
    return practiceTestFromAirtable(r);
  },

  async delete(airtableId) {
    await deleteRecords(this.table(), airtableId);
  },
};

// ════════════════════════════════════════════════════════════════════
// TASK COMPLETION
// ════════════════════════════════════════════════════════════════════

function taskCompletionFromAirtable(r) {
  return {
    _id: r._id,
    key: r['Key'] || '',
    studentId: r['Student Portal ID'] || '',
    taskId: r['Task ID'] || '',
    completed: r['Completed'] || false,
  };
}

function taskCompletionToAirtable(tc) {
  const fields = {};
  if (tc.key !== undefined) fields['Key'] = tc.key;
  if (tc.studentId !== undefined) fields['Student Portal ID'] = tc.studentId;
  if (tc.taskId !== undefined) fields['Task ID'] = tc.taskId;
  if (tc.completed !== undefined) fields['Completed'] = tc.completed;
  return fields;
}

export const TaskCompletion = {
  table: () => AIRTABLE_CONFIG.tables.taskCompletion,

  async list() {
    const records = await listRecords(this.table());
    return records.map(taskCompletionFromAirtable);
  },

  async listForStudent(portalId) {
    const records = await listRecords(this.table(), {
      filterByFormula: `{Student Portal ID} = '${escapeFormulaValue(portalId)}'`,
    });
    return records.map(taskCompletionFromAirtable);
  },

  async findByKey(key) {
    const r = await findRecord(this.table(), `{Key} = '${escapeFormulaValue(key)}'`);
    return r ? taskCompletionFromAirtable(r) : null;
  },

  async create(data) {
    const r = await createRecords(this.table(), taskCompletionToAirtable(data));
    return taskCompletionFromAirtable(r);
  },

  async update(airtableId, data) {
    const r = await updateRecords(this.table(), { _id: airtableId, ...taskCompletionToAirtable(data) });
    return taskCompletionFromAirtable(r);
  },

  async upsert(key, data) {
    const existing = await this.findByKey(key);
    if (existing) {
      return this.update(existing._id, data);
    }
    return this.create({ ...data, key });
  },

  async delete(airtableId) {
    await deleteRecords(this.table(), airtableId);
  },
};

// ════════════════════════════════════════════════════════════════════
// STUDENT NOTES
// ════════════════════════════════════════════════════════════════════

function studentNoteFromAirtable(r) {
  return {
    _id: r._id,
    key: r['Key'] || '',
    studentId: r['Student Portal ID'] || '',
    dayId: r['Day ID'] || '',
    text: r['Note Text'] || '',
  };
}

function studentNoteToAirtable(n) {
  const fields = {};
  if (n.key !== undefined) fields['Key'] = n.key;
  if (n.studentId !== undefined) fields['Student Portal ID'] = n.studentId;
  if (n.dayId !== undefined) fields['Day ID'] = n.dayId;
  if (n.text !== undefined) fields['Note Text'] = n.text;
  return fields;
}

export const StudentNotes = {
  table: () => AIRTABLE_CONFIG.tables.studentNotes,

  async list() {
    const records = await listRecords(this.table());
    return records.map(studentNoteFromAirtable);
  },

  async listForStudent(portalId) {
    const records = await listRecords(this.table(), {
      filterByFormula: `{Student Portal ID} = '${escapeFormulaValue(portalId)}'`,
    });
    return records.map(studentNoteFromAirtable);
  },

  async findByKey(key) {
    const r = await findRecord(this.table(), `{Key} = '${escapeFormulaValue(key)}'`);
    return r ? studentNoteFromAirtable(r) : null;
  },

  async create(data) {
    const r = await createRecords(this.table(), studentNoteToAirtable(data));
    return studentNoteFromAirtable(r);
  },

  async update(airtableId, data) {
    const r = await updateRecords(this.table(), { _id: airtableId, ...studentNoteToAirtable(data) });
    return studentNoteFromAirtable(r);
  },

  async upsert(key, data) {
    const existing = await this.findByKey(key);
    if (existing) {
      return this.update(existing._id, data);
    }
    return this.create({ ...data, key });
  },

  async delete(airtableId) {
    await deleteRecords(this.table(), airtableId);
  },
};

// ════════════════════════════════════════════════════════════════════
// USERS (login credentials — stored in Airtable for simplicity)
// ════════════════════════════════════════════════════════════════════

function userFromAirtable(r) {
  return {
    _id: r._id,
    email: (r['Email'] || '').toLowerCase(),
    password: r['Password'] || '',
    profileId: r['Profile ID'] || '',
    role: r['Role'] || 'student',
    name: r['Name'] || '',
    studentId: r['Student Portal ID'] || null,
    homePath: r['Home Path'] || (r['Role'] === 'student' ? '/student/dashboard' : ''),
    coachRoles: readStringListField(r['Coach Roles']),
    coachSpecialties: readStringListField(r['Coach Specialties']),
    coachFeatureFlags: readStringListField(r['Coach Feature Flags']),
    coachScope: r['Coach Scope'] || '',
    coachSlug: r['Coach Slug'] || '',
  };
}

function userToAirtable(u) {
  const fields = {};
  if (u.email !== undefined) fields['Email'] = u.email;
  if (u.password !== undefined) fields['Password'] = u.password;
  if (u.profileId !== undefined) fields['Profile ID'] = u.profileId;
  if (u.role !== undefined) fields['Role'] = u.role;
  if (u.name !== undefined) fields['Name'] = u.name;
  if (u.studentId !== undefined) fields['Student Portal ID'] = u.studentId || '';
  if (u.homePath !== undefined) fields['Home Path'] = u.homePath;
  if (u.coachRoles !== undefined) fields['Coach Roles'] = readStringListField(u.coachRoles);
  if (u.coachSpecialties !== undefined) fields['Coach Specialties'] = readStringListField(u.coachSpecialties);
  if (u.coachFeatureFlags !== undefined) fields['Coach Feature Flags'] = readStringListField(u.coachFeatureFlags);
  if (u.coachScope !== undefined) fields['Coach Scope'] = u.coachScope || '';
  if (u.coachSlug !== undefined) fields['Coach Slug'] = u.coachSlug || '';
  return fields;
}

export const Users = {
  table: () => AIRTABLE_CONFIG.tables.users,

  async list() {
    const records = await listRecords(this.table(), {
      sort: [{ field: 'Name', direction: 'asc' }],
    });
    return records.map(userFromAirtable);
  },

  async findByEmail(email) {
    const r = await findRecord(this.table(), `LOWER({Email}) = '${escapeFormulaValue(email.toLowerCase())}'`);
    return r ? userFromAirtable(r) : null;
  },

  async create(data) {
    const r = await createRecords(this.table(), userToAirtable(data));
    return userFromAirtable(r);
  },

  async update(airtableId, data) {
    const r = await updateRecords(this.table(), { _id: airtableId, ...userToAirtable(data) });
    return userFromAirtable(r);
  },
};

// ════════════════════════════════════════════════════════════════════
// APPLICATIONS (Dental school applications)
// ════════════════════════════════════════════════════════════════════

function applicationFromAirtable(r) {
  return {
    _id: r._id,
    id: r['Application ID'] || r._id,
    studentId: r['Student Portal ID'] || '',
    schoolName: r['School Name'] || '',
    status: r['Status'] || 'drafting',
    deadline: r['Deadline'] || '',
    submittedDate: r['Submitted Date'] || '',
    notes: r['Notes'] || '',
    priority: Number(r['Priority']) || 0,
    createdAt: r['Created At'] || new Date().toISOString(),
  };
}

function applicationToAirtable(a) {
  const fields = {};
  if (a.id !== undefined) fields['Application ID'] = a.id;
  if (a.studentId !== undefined) fields['Student Portal ID'] = a.studentId;
  if (a.schoolName !== undefined) fields['School Name'] = a.schoolName;
  if (a.status !== undefined) fields['Status'] = a.status;
  if (a.deadline !== undefined) fields['Deadline'] = a.deadline || null;
  if (a.submittedDate !== undefined) fields['Submitted Date'] = a.submittedDate || null;
  if (a.notes !== undefined) fields['Notes'] = a.notes;
  if (a.priority !== undefined) fields['Priority'] = Number(a.priority) || 0;
  if (a.createdAt !== undefined) fields['Created At'] = a.createdAt;
  return fields;
}

export const Applications = {
  table: () => AIRTABLE_CONFIG.tables.applications,

  async list() {
    const records = await listRecords(this.table(), {
      sort: [{ field: 'Created At', direction: 'desc' }],
    });
    return records.map(applicationFromAirtable);
  },

  async listForStudent(portalId) {
    const records = await listRecords(this.table(), {
      filterByFormula: `{Student Portal ID} = '${escapeFormulaValue(portalId)}'`,
      sort: [{ field: 'Created At', direction: 'desc' }],
    });
    return records.map(applicationFromAirtable);
  },

  async create(data) {
    const r = await createRecords(this.table(), applicationToAirtable(data));
    return applicationFromAirtable(r);
  },

  async update(airtableId, data) {
    const r = await updateRecords(this.table(), { _id: airtableId, ...applicationToAirtable(data) });
    return applicationFromAirtable(r);
  },

  async delete(airtableId) {
    await deleteRecords(this.table(), airtableId);
  },
};

// ════════════════════════════════════════════════════════════════════
// PERSONAL STATEMENTS (Draft revisions per student)
// ════════════════════════════════════════════════════════════════════

function personalStatementFromAirtable(r) {
  return {
    _id: r._id,
    id: r['Statement ID'] || r._id,
    studentId: r['Student Portal ID'] || '',
    version: Number(r['Version']) || 1,
    status: r['Status'] || 'draft',
    content: r['Content'] || '',
    feedback: r['Feedback'] || '',
    updatedAt: r['Updated At'] || new Date().toISOString(),
    createdAt: r['Created At'] || new Date().toISOString(),
    type: r['Type'] || 'ps',
    activityName: r['Activity Name'] || '',
    activityType: r['Activity Type'] || '',
    charCount: Number(r['Char Count']) || 0,
    slot: Number(r['Slot']) || 0,
    isMostMeaningful: r['Most Meaningful'] === true || r['Most Meaningful'] === 'true',
    docType: r['Doc Type'] || '',
    revision: Number(r['Revision']) || 1,
  };
}

function personalStatementToAirtable(ps) {
  const fields = {};
  if (ps.id !== undefined) fields['Statement ID'] = ps.id;
  if (ps.studentId !== undefined) fields['Student Portal ID'] = ps.studentId;
  if (ps.version !== undefined) fields['Version'] = Number(ps.version) || 1;
  if (ps.status !== undefined) fields['Status'] = ps.status;
  if (ps.content !== undefined) fields['Content'] = ps.content;
  if (ps.feedback !== undefined) fields['Feedback'] = ps.feedback;
  if (ps.updatedAt !== undefined) fields['Updated At'] = ps.updatedAt;
  if (ps.createdAt !== undefined) fields['Created At'] = ps.createdAt;
  if (ps.type !== undefined) fields['Type'] = ps.type;
  if (ps.activityName !== undefined) fields['Activity Name'] = ps.activityName;
  if (ps.activityType !== undefined) fields['Activity Type'] = ps.activityType;
  if (ps.charCount !== undefined) fields['Char Count'] = ps.charCount;
  if (ps.slot !== undefined) fields['Slot'] = ps.slot;
  if (ps.isMostMeaningful !== undefined) fields['Most Meaningful'] = ps.isMostMeaningful;
  if (ps.docType !== undefined) fields['Doc Type'] = ps.docType;
  if (ps.revision !== undefined) fields['Revision'] = ps.revision;
  return fields;
}

export const PersonalStatements = {
  table: () => AIRTABLE_CONFIG.tables.personalStatements,

  async list() {
    const records = await listRecords(this.table(), {
      sort: [{ field: 'Created At', direction: 'desc' }],
    });
    return records.map(personalStatementFromAirtable);
  },

  async listForStudent(portalId) {
    const records = await listRecords(this.table(), {
      filterByFormula: `{Student Portal ID} = '${escapeFormulaValue(portalId)}'`,
      sort: [{ field: 'Version', direction: 'asc' }],
    });
    return records.map(personalStatementFromAirtable);
  },

  async create(data) {
    const r = await createRecords(this.table(), personalStatementToAirtable(data));
    return personalStatementFromAirtable(r);
  },

  async update(airtableId, data) {
    const r = await updateRecords(this.table(), { _id: airtableId, ...personalStatementToAirtable(data) });
    return personalStatementFromAirtable(r);
  },

  async delete(airtableId) {
    await deleteRecords(this.table(), airtableId);
  },
};

// ════════════════════════════════════════════════════════════════════
// MEETING NOTES (Farwa's coaching meetings)
// ════════════════════════════════════════════════════════════════════

function meetingNoteFromAirtable(r) {
  return {
    _id: r._id,
    id: r['Meeting ID'] || r._id,
    studentId: r['Student Portal ID'] || '',
    date: r['Date'] || '',
    sessionType: r['Session Type'] || '',
    sessionName: r['Session Name'] || '',
    schedTime: r['Sched Time'] || '',
    sentLink: !!r['Sent Link'],
    sentEmail: !!r['Sent Email'],
    followup: !!r['Followup'],
    nextMeeting: r['Next Meeting'] || '',
    topics: r['Topics'] || '',
    actionItems: r['Action Items'] || '',
    notes: r['Notes'] || '',
    createdAt: r['Created At'] || new Date().toISOString(),
    updatedAt: r['Updated At'] || '',
  };
}

function meetingNoteToAirtable(mn) {
  const fields = {};
  if (mn.id !== undefined) fields['Meeting ID'] = mn.id;
  if (mn.studentId !== undefined) fields['Student Portal ID'] = mn.studentId;
  if (mn.date !== undefined) fields['Date'] = mn.date || null;
  if (mn.sessionType !== undefined) fields['Session Type'] = mn.sessionType;
  if (mn.sessionName !== undefined) fields['Session Name'] = mn.sessionName;
  if (mn.schedTime !== undefined) fields['Sched Time'] = mn.schedTime;
  if (mn.sentLink !== undefined) fields['Sent Link'] = mn.sentLink;
  if (mn.sentEmail !== undefined) fields['Sent Email'] = mn.sentEmail;
  if (mn.followup !== undefined) fields['Followup'] = mn.followup;
  if (mn.nextMeeting !== undefined) fields['Next Meeting'] = mn.nextMeeting || null;
  if (mn.topics !== undefined) fields['Topics'] = mn.topics;
  if (mn.actionItems !== undefined) fields['Action Items'] = mn.actionItems;
  if (mn.notes !== undefined) fields['Notes'] = mn.notes;
  if (mn.createdAt !== undefined) fields['Created At'] = mn.createdAt;
  if (mn.updatedAt !== undefined) fields['Updated At'] = mn.updatedAt;
  return fields;
}

export const MeetingNotes = {
  table: () => AIRTABLE_CONFIG.tables.meetingNotes,

  async list() {
    const records = await listRecords(this.table(), {
      sort: [{ field: 'Date', direction: 'desc' }],
    });
    return records.map(meetingNoteFromAirtable);
  },

  async listForStudent(portalId) {
    const records = await listRecords(this.table(), {
      filterByFormula: `{Student Portal ID} = '${escapeFormulaValue(portalId)}'`,
      sort: [{ field: 'Date', direction: 'desc' }],
    });
    return records.map(meetingNoteFromAirtable);
  },

  async create(data) {
    const r = await createRecords(this.table(), meetingNoteToAirtable(data));
    return meetingNoteFromAirtable(r);
  },

  async update(airtableId, data) {
    const r = await updateRecords(this.table(), { _id: airtableId, ...meetingNoteToAirtable(data) });
    return meetingNoteFromAirtable(r);
  },

  async delete(airtableId) {
    await deleteRecords(this.table(), airtableId);
  },
};

// ════════════════════════════════════════════════════════════════════
// SCHOOL LISTS (Target school list per student)
// ════════════════════════════════════════════════════════════════════

function schoolListFromAirtable(r) {
  return {
    _id: r._id,
    id: r['School List ID'] || r._id,
    studentId: r['Student Portal ID'] || '',
    schoolName: r['School Name'] || '',
    deadline: r['Deadline'] || '',
    requirementsStatus: r['Requirements Status'] || 'not-started',
    priority: Number(r['Priority']) || 0,
    notes: r['Notes'] || '',
    createdAt: r['Created At'] || new Date().toISOString(),
    avgDat: r['Avg DAT'] || '',
    minDat: r['Min DAT'] || '',
    avgGpa: r['Avg GPA'] || '',
    essayCount: r['Essay Count'] || '',
    appCompleted: r['App Completed'] === true || r['App Completed'] === 'true',
    appSubmitted: r['App Submitted'] === true || r['App Submitted'] === 'true',
    suppFee: r['Supp Fee'] || '',
    feePaid: r['Fee Paid'] === true || r['Fee Paid'] === 'true',
    dateSubmitted: r['Date Submitted'] || '',
    datePaid: r['Date Paid'] || '',
    specialNotes: r['Special Notes'] || '',
  };
}

function schoolListToAirtable(sl) {
  const fields = {};
  if (sl.id !== undefined) fields['School List ID'] = sl.id;
  if (sl.studentId !== undefined) fields['Student Portal ID'] = sl.studentId;
  if (sl.schoolName !== undefined) fields['School Name'] = sl.schoolName;
  if (sl.deadline !== undefined) fields['Deadline'] = sl.deadline || null;
  if (sl.requirementsStatus !== undefined) fields['Requirements Status'] = sl.requirementsStatus;
  if (sl.priority !== undefined) fields['Priority'] = Number(sl.priority) || 0;
  if (sl.notes !== undefined) fields['Notes'] = sl.notes;
  if (sl.createdAt !== undefined) fields['Created At'] = sl.createdAt;
  if (sl.avgDat !== undefined) fields['Avg DAT'] = sl.avgDat;
  if (sl.minDat !== undefined) fields['Min DAT'] = sl.minDat;
  if (sl.avgGpa !== undefined) fields['Avg GPA'] = sl.avgGpa;
  if (sl.essayCount !== undefined) fields['Essay Count'] = sl.essayCount;
  if (sl.appCompleted !== undefined) fields['App Completed'] = sl.appCompleted;
  if (sl.appSubmitted !== undefined) fields['App Submitted'] = sl.appSubmitted;
  if (sl.suppFee !== undefined) fields['Supp Fee'] = sl.suppFee;
  if (sl.feePaid !== undefined) fields['Fee Paid'] = sl.feePaid;
  if (sl.dateSubmitted !== undefined) fields['Date Submitted'] = sl.dateSubmitted;
  if (sl.datePaid !== undefined) fields['Date Paid'] = sl.datePaid;
  if (sl.specialNotes !== undefined) fields['Special Notes'] = sl.specialNotes;
  return fields;
}

export const SchoolLists = {
  table: () => AIRTABLE_CONFIG.tables.schoolLists,

  async list() {
    const records = await listRecords(this.table(), {
      sort: [{ field: 'Priority', direction: 'asc' }],
    });
    return records.map(schoolListFromAirtable);
  },

  async listForStudent(portalId) {
    const records = await listRecords(this.table(), {
      filterByFormula: `{Student Portal ID} = '${escapeFormulaValue(portalId)}'`,
      sort: [{ field: 'Priority', direction: 'asc' }],
    });
    return records.map(schoolListFromAirtable);
  },

  async create(data) {
    const r = await createRecords(this.table(), schoolListToAirtable(data));
    return schoolListFromAirtable(r);
  },

  async update(airtableId, data) {
    const r = await updateRecords(this.table(), { _id: airtableId, ...schoolListToAirtable(data) });
    return schoolListFromAirtable(r);
  },

  async delete(airtableId) {
    await deleteRecords(this.table(), airtableId);
  },
};

// ════════════════════════════════════════════════════════════════════
// MILESTONES (Application cycle milestones per student)
// ════════════════════════════════════════════════════════════════════

function milestoneFromAirtable(r) {
  return {
    _id: r._id,
    id: r['Milestone ID'] || r._id,
    studentId: r['Student Portal ID'] || '',
    title: r['Title'] || '',
    category: r['Category'] || 'AADSAS',
    targetDate: r['Target Date'] || '',
    completedDate: r['Completed Date'] || '',
    status: r['Status'] || 'pending',
    notes: r['Notes'] || '',
    createdAt: r['Created At'] || new Date().toISOString(),
  };
}

function milestoneToAirtable(m) {
  const fields = {};
  if (m.id !== undefined) fields['Milestone ID'] = m.id;
  if (m.studentId !== undefined) fields['Student Portal ID'] = m.studentId;
  if (m.title !== undefined) fields['Title'] = m.title;
  if (m.category !== undefined) fields['Category'] = m.category;
  if (m.targetDate !== undefined) fields['Target Date'] = m.targetDate || null;
  if (m.completedDate !== undefined) fields['Completed Date'] = m.completedDate || null;
  if (m.status !== undefined) fields['Status'] = m.status;
  if (m.notes !== undefined) fields['Notes'] = m.notes;
  if (m.createdAt !== undefined) fields['Created At'] = m.createdAt;
  return fields;
}

export const Milestones = {
  table: () => AIRTABLE_CONFIG.tables.milestones,

  async list() {
    const records = await listRecords(this.table(), {
      sort: [{ field: 'Target Date', direction: 'asc' }],
    });
    return records.map(milestoneFromAirtable);
  },

  async listForStudent(portalId) {
    const records = await listRecords(this.table(), {
      filterByFormula: `{Student Portal ID} = '${escapeFormulaValue(portalId)}'`,
      sort: [{ field: 'Target Date', direction: 'asc' }],
    });
    return records.map(milestoneFromAirtable);
  },

  async create(data) {
    const r = await createRecords(this.table(), milestoneToAirtable(data));
    return milestoneFromAirtable(r);
  },

  async update(airtableId, data) {
    const r = await updateRecords(this.table(), { _id: airtableId, ...milestoneToAirtable(data) });
    return milestoneFromAirtable(r);
  },

  async delete(airtableId) {
    await deleteRecords(this.table(), airtableId);
  },
};

// ════════════════════════════════════════════════════════════════════
// COACH FLAGS (Flag to Thomas)
// ════════════════════════════════════════════════════════════════════

function coachFlagFromAirtable(r) {
  return {
    _id: r._id,
    id: r['FlagId'] || r._id,
    date: r['Date'] || '',
    studentId: r['StudentId'] || '',
    studentName: r['StudentName'] || '',
    description: r['Description'] || '',
    status: r['Status'] || 'open',
    createdAt: r['CreatedAt'] || new Date().toISOString(),
    type: r['Type'] || 'flag',
    priority: r['Priority'] || 'medium',
    dueDate: r['DueDate'] || '',
    source: r['Source'] || 'manual',
  };
}

function coachFlagToAirtable(f) {
  const fields = {};
  if (f.id !== undefined) fields['FlagId'] = f.id;
  if (f.date !== undefined) fields['Date'] = f.date || null;
  if (f.studentId !== undefined) fields['StudentId'] = f.studentId;
  if (f.studentName !== undefined) fields['StudentName'] = f.studentName;
  if (f.description !== undefined) fields['Description'] = f.description;
  if (f.status !== undefined) fields['Status'] = f.status;
  if (f.createdAt !== undefined) fields['CreatedAt'] = f.createdAt;
  if (f.type !== undefined) fields['Type'] = f.type;
  if (f.priority !== undefined) fields['Priority'] = f.priority;
  if (f.dueDate !== undefined) fields['DueDate'] = f.dueDate;
  if (f.source !== undefined) fields['Source'] = f.source;
  return fields;
}

export const CoachFlags = {
  table: () => AIRTABLE_CONFIG.tables.coachFlags,

  async list() {
    const records = await listRecords(this.table(), {
      sort: [{ field: 'Date', direction: 'desc' }],
    });
    return records.map(coachFlagFromAirtable);
  },

  async create(data) {
    const r = await createRecords(this.table(), coachFlagToAirtable(data));
    return coachFlagFromAirtable(r);
  },

  async update(airtableId, data) {
    const r = await updateRecords(this.table(), { _id: airtableId, ...coachFlagToAirtable(data) });
    return coachFlagFromAirtable(r);
  },

  async delete(airtableId) {
    await deleteRecords(this.table(), airtableId);
  },
};

// ════════════════════════════════════════════════════════════════════
// CYCLE STAGES (Application cycle stage per student)
// ════════════════════════════════════════════════════════════════════

function cycleStageFromAirtable(r) {
  return {
    _id: r._id,
    studentId: r['StudentId'] || '',
    aadsasOpen: r['AADSAS Open'] || 'todo',
    verified: r['Verified'] || 'todo',
    submitted: r['Submitted'] || 'todo',
    secondaries: r['Secondaries'] || 'todo',
    interviews: r['Interviews'] || 'todo',
  };
}

function cycleStageToAirtable(c) {
  const fields = {};
  if (c.studentId !== undefined) fields['StudentId'] = c.studentId;
  if (c.aadsasOpen !== undefined) fields['AADSAS Open'] = c.aadsasOpen;
  if (c.verified !== undefined) fields['Verified'] = c.verified;
  if (c.submitted !== undefined) fields['Submitted'] = c.submitted;
  if (c.secondaries !== undefined) fields['Secondaries'] = c.secondaries;
  if (c.interviews !== undefined) fields['Interviews'] = c.interviews;
  return fields;
}

export const CycleStages = {
  table: () => AIRTABLE_CONFIG.tables.cycleStages,

  async list() {
    const records = await listRecords(this.table());
    return records.map(cycleStageFromAirtable);
  },

  async listForStudent(portalId) {
    const records = await listRecords(this.table(), {
      filterByFormula: `{StudentId} = '${escapeFormulaValue(portalId)}'`,
    });
    return records.map(cycleStageFromAirtable);
  },

  async create(data) {
    const r = await createRecords(this.table(), cycleStageToAirtable(data));
    return cycleStageFromAirtable(r);
  },

  async update(airtableId, data) {
    const r = await updateRecords(this.table(), { _id: airtableId, ...cycleStageToAirtable(data) });
    return cycleStageFromAirtable(r);
  },

  async delete(airtableId) {
    await deleteRecords(this.table(), airtableId);
  },
};

// ════════════════════════════════════════════════════════════════════
// DOCUMENT STATUS (Per-student document tracking)
// ════════════════════════════════════════════════════════════════════

function docStatusFromAirtable(r) {
  return {
    _id: r._id,
    studentId: r['StudentId'] || '',
    ps: r['Personal Statement'] || 'todo',
    resume: r['Resume'] || 'todo',
    supps: r['Supplemental Essays'] || 'todo',
    activities: r['Activity Descriptions'] || 'todo',
  };
}

function docStatusToAirtable(d) {
  const fields = {};
  if (d.studentId !== undefined) fields['StudentId'] = d.studentId;
  if (d.ps !== undefined) fields['Personal Statement'] = d.ps;
  if (d.resume !== undefined) fields['Resume'] = d.resume;
  if (d.supps !== undefined) fields['Supplemental Essays'] = d.supps;
  if (d.activities !== undefined) fields['Activity Descriptions'] = d.activities;
  return fields;
}

export const DocumentStatus = {
  table: () => AIRTABLE_CONFIG.tables.documentStatus,

  async list() {
    const records = await listRecords(this.table());
    return records.map(docStatusFromAirtable);
  },

  async listForStudent(portalId) {
    const records = await listRecords(this.table(), {
      filterByFormula: `{StudentId} = '${escapeFormulaValue(portalId)}'`,
    });
    return records.map(docStatusFromAirtable);
  },

  async create(data) {
    const r = await createRecords(this.table(), docStatusToAirtable(data));
    return docStatusFromAirtable(r);
  },

  async update(airtableId, data) {
    const r = await updateRecords(this.table(), { _id: airtableId, ...docStatusToAirtable(data) });
    return docStatusFromAirtable(r);
  },

  async delete(airtableId) {
    await deleteRecords(this.table(), airtableId);
  },
};

// ════════════════════════════════════════════════════════════════════
// COACH SESSION NOTES (Per-student session notes by coach)
// ════════════════════════════════════════════════════════════════════

function coachSessionNoteFromAirtable(r) {
  return {
    _id: r._id,
    studentId: r['StudentId'] || '',
    date: r['Date'] || '',
    workedOn: r['Worked On'] || '',
    feedback: r['Key Feedback'] || '',
    deliverable: r['Next Deliverable'] || '',
    flagToThomas: r['Flag to Thomas'] || '',
  };
}

function coachSessionNoteToAirtable(n) {
  const fields = {};
  if (n.studentId !== undefined) fields['StudentId'] = n.studentId;
  if (n.date !== undefined) fields['Date'] = n.date || null;
  if (n.workedOn !== undefined) fields['Worked On'] = n.workedOn;
  if (n.feedback !== undefined) fields['Key Feedback'] = n.feedback;
  if (n.deliverable !== undefined) fields['Next Deliverable'] = n.deliverable;
  if (n.flagToThomas !== undefined) fields['Flag to Thomas'] = n.flagToThomas;
  return fields;
}

export const CoachSessionNotes = {
  table: () => AIRTABLE_CONFIG.tables.coachSessionNotes,

  async list() {
    const records = await listRecords(this.table(), {
      sort: [{ field: 'Date', direction: 'desc' }],
    });
    return records.map(coachSessionNoteFromAirtable);
  },

  async listForStudent(portalId) {
    const records = await listRecords(this.table(), {
      filterByFormula: `{StudentId} = '${escapeFormulaValue(portalId)}'`,
      sort: [{ field: 'Date', direction: 'desc' }],
    });
    return records.map(coachSessionNoteFromAirtable);
  },

  async create(data) {
    const r = await createRecords(this.table(), coachSessionNoteToAirtable(data));
    return coachSessionNoteFromAirtable(r);
  },

  async update(airtableId, data) {
    const r = await updateRecords(this.table(), { _id: airtableId, ...coachSessionNoteToAirtable(data) });
    return coachSessionNoteFromAirtable(r);
  },

  async delete(airtableId) {
    await deleteRecords(this.table(), airtableId);
  },
};

// ════════════════════════════════════════════════════════════════════
// STUDENT INTAKES (School List Builder intake responses)
// ════════════════════════════════════════════════════════════════════

function studentIntakeFromAirtable(r) {
  return {
    _id: r._id,
    id: r['Intake ID'] || r._id,
    studentId: r['Student Portal ID'] || '',
    // Step 1: Stats & Hard Constraints
    cumulativeGpa: Number(r['Cumulative GPA']) || 0,
    scienceGpa: Number(r['Science GPA']) || 0,
    datAA: Number(r['DAT AA']) || 0,
    datTS: Number(r['DAT TS']) || 0,
    datPAT: Number(r['DAT PAT']) || 0,
    residencyState: r['Residency State'] || '',
    currentCity: r['Current City'] || '',
    currentState: r['Current State'] || '',
    shadowingHours: Number(r['Shadowing Hours']) || 0,
    volunteeringHours: Number(r['Volunteering Hours']) || 0,
    researchExperience: r['Research Experience'] || 'none',
    leadershipExperience: r['Leadership Experience'] || 'none',
    dentalExperience: r['Dental Experience'] || 'none',
    isNonTraditional: r['Non Traditional'] === true || r['Non Traditional'] === 'true',
    isReapplicant: r['Reapplicant'] === true || r['Reapplicant'] === 'true',
    // Step 2: Preferences & Fit
    budgetSensitivity: r['Budget Sensitivity'] || 'moderate',
    geographicPrefs: tryParseJSON(r['Geographic Prefs'], []),
    excludedSchools: tryParseJSON(r['Excluded Schools'], []),
    publicVsPrivate: r['Public vs Private'] || 'no-preference',
    missionPrefs: tryParseJSON(r['Mission Prefs'], []),
    prereqStatus: r['Prereq Status'] || 'complete',
    lorStatus: r['LOR Status'] || 'in-progress',
    cycleYear: r['Cycle Year'] || '',
    manualInterest: tryParseJSON(r['Manual Interest'], []),
    familyLocation: r['Family Location'] || '',
    environmentPref: r['Environment Pref'] || '',
    specialtyInterest: r['Specialty Interest'] || 'general',
    // Metadata
    status: r['Status'] || 'draft',
    createdAt: r['Created At'] || '',
    updatedAt: r['Updated At'] || '',
    createdBy: r['Created By'] || '',
  };
}

function studentIntakeToAirtable(d) {
  const fields = {};
  if (d.studentId !== undefined) fields['Student Portal ID'] = d.studentId;
  if (d.cumulativeGpa !== undefined) fields['Cumulative GPA'] = d.cumulativeGpa;
  if (d.scienceGpa !== undefined) fields['Science GPA'] = d.scienceGpa;
  if (d.datAA !== undefined) fields['DAT AA'] = d.datAA;
  if (d.datTS !== undefined) fields['DAT TS'] = d.datTS;
  if (d.datPAT !== undefined) fields['DAT PAT'] = d.datPAT;
  if (d.residencyState !== undefined) fields['Residency State'] = d.residencyState;
  if (d.currentCity !== undefined) fields['Current City'] = d.currentCity;
  if (d.currentState !== undefined) fields['Current State'] = d.currentState;
  if (d.shadowingHours !== undefined) fields['Shadowing Hours'] = d.shadowingHours;
  if (d.volunteeringHours !== undefined) fields['Volunteering Hours'] = d.volunteeringHours;
  if (d.researchExperience !== undefined) fields['Research Experience'] = d.researchExperience;
  if (d.leadershipExperience !== undefined) fields['Leadership Experience'] = d.leadershipExperience;
  if (d.dentalExperience !== undefined) fields['Dental Experience'] = d.dentalExperience;
  if (d.isNonTraditional !== undefined) fields['Non Traditional'] = d.isNonTraditional;
  if (d.isReapplicant !== undefined) fields['Reapplicant'] = d.isReapplicant;
  if (d.budgetSensitivity !== undefined) fields['Budget Sensitivity'] = d.budgetSensitivity;
  if (d.geographicPrefs !== undefined) fields['Geographic Prefs'] = JSON.stringify(d.geographicPrefs);
  if (d.excludedSchools !== undefined) fields['Excluded Schools'] = JSON.stringify(d.excludedSchools);
  if (d.publicVsPrivate !== undefined) fields['Public vs Private'] = d.publicVsPrivate;
  if (d.missionPrefs !== undefined) fields['Mission Prefs'] = JSON.stringify(d.missionPrefs);
  if (d.prereqStatus !== undefined) fields['Prereq Status'] = d.prereqStatus;
  if (d.lorStatus !== undefined) fields['LOR Status'] = d.lorStatus;
  if (d.cycleYear !== undefined) fields['Cycle Year'] = d.cycleYear;
  if (d.manualInterest !== undefined) fields['Manual Interest'] = JSON.stringify(d.manualInterest);
  if (d.familyLocation !== undefined) fields['Family Location'] = d.familyLocation;
  if (d.environmentPref !== undefined) fields['Environment Pref'] = d.environmentPref;
  if (d.specialtyInterest !== undefined) fields['Specialty Interest'] = d.specialtyInterest;
  if (d.status !== undefined) fields['Status'] = d.status;
  if (d.createdAt !== undefined) fields['Created At'] = d.createdAt;
  if (d.updatedAt !== undefined) fields['Updated At'] = d.updatedAt;
  if (d.createdBy !== undefined) fields['Created By'] = d.createdBy;
  return fields;
}

export const StudentIntakes = {
  table: () => AIRTABLE_CONFIG.tables.studentIntakes,

  async list() {
    const records = await listRecords(this.table(), {
      sort: [{ field: 'Created At', direction: 'desc' }],
    });
    return records.map(studentIntakeFromAirtable);
  },

  async listForStudent(portalId) {
    const records = await listRecords(this.table(), {
      filterByFormula: `{Student Portal ID} = '${escapeFormulaValue(portalId)}'`,
      sort: [{ field: 'Created At', direction: 'desc' }],
    });
    return records.map(studentIntakeFromAirtable);
  },

  async create(data) {
    const r = await createRecords(this.table(), studentIntakeToAirtable(data));
    return studentIntakeFromAirtable(r);
  },

  async update(airtableId, data) {
    const r = await updateRecords(this.table(), { _id: airtableId, ...studentIntakeToAirtable(data) });
    return studentIntakeFromAirtable(r);
  },

  async delete(airtableId) {
    await deleteRecords(this.table(), airtableId);
  },
};

// ════════════════════════════════════════════════════════════════════
// DRAFT SCHOOL LISTS (Generated recommendations for coach review)
// ════════════════════════════════════════════════════════════════════

function draftSchoolListFromAirtable(r) {
  return {
    _id: r._id,
    id: r['Draft ID'] || r._id,
    studentId: r['Student Portal ID'] || '',
    intakeId: r['Intake ID'] || '',
    schoolSlug: r['School Slug'] || '',
    schoolName: r['School Name'] || '',
    bucket: r['Bucket'] || 'Target',
    priority: Number(r['Priority']) || 0,
    reasonTags: tryParseJSON(r['Reason Tags'], []),
    reasons: tryParseJSON(r['Reasons'], []),
    compositeScore: Number(r['Composite Score']) || 0,
    scoreBreakdown: tryParseJSON(r['Score Breakdown'], {}),
    // Coach editing
    coachBucket: r['Coach Bucket'] || '',
    coachNotes: r['Coach Notes'] || '',
    coachApproved: r['Coach Approved'] === true || r['Coach Approved'] === 'true',
    excluded: r['Excluded'] === true || r['Excluded'] === 'true',
    // Student input
    studentInterested: r['Student Interested'] || '', // yes, no, undecided
    studentNotes: r['Student Notes'] || '',
    // Status
    status: r['Status'] || 'draft', // draft, reviewed, approved, pushed
    createdAt: r['Created At'] || '',
    updatedAt: r['Updated At'] || '',
  };
}

function draftSchoolListToAirtable(d) {
  const fields = {};
  if (d.studentId !== undefined) fields['Student Portal ID'] = d.studentId;
  if (d.intakeId !== undefined) fields['Intake ID'] = d.intakeId;
  if (d.schoolSlug !== undefined) fields['School Slug'] = d.schoolSlug;
  if (d.schoolName !== undefined) fields['School Name'] = d.schoolName;
  if (d.bucket !== undefined) fields['Bucket'] = d.bucket;
  if (d.priority !== undefined) fields['Priority'] = d.priority;
  if (d.reasonTags !== undefined) fields['Reason Tags'] = JSON.stringify(d.reasonTags);
  if (d.reasons !== undefined) fields['Reasons'] = JSON.stringify(d.reasons);
  if (d.compositeScore !== undefined) fields['Composite Score'] = d.compositeScore;
  if (d.scoreBreakdown !== undefined) fields['Score Breakdown'] = JSON.stringify(d.scoreBreakdown);
  if (d.coachBucket !== undefined) fields['Coach Bucket'] = d.coachBucket;
  if (d.coachNotes !== undefined) fields['Coach Notes'] = d.coachNotes;
  if (d.coachApproved !== undefined) fields['Coach Approved'] = d.coachApproved;
  if (d.excluded !== undefined) fields['Excluded'] = d.excluded;
  if (d.studentInterested !== undefined) fields['Student Interested'] = d.studentInterested;
  if (d.studentNotes !== undefined) fields['Student Notes'] = d.studentNotes;
  if (d.status !== undefined) fields['Status'] = d.status;
  if (d.createdAt !== undefined) fields['Created At'] = d.createdAt;
  if (d.updatedAt !== undefined) fields['Updated At'] = d.updatedAt;
  return fields;
}

export const DraftSchoolLists = {
  table: () => AIRTABLE_CONFIG.tables.draftSchoolLists,

  async list() {
    const records = await listRecords(this.table(), {
      sort: [{ field: 'Priority', direction: 'asc' }],
    });
    return records.map(draftSchoolListFromAirtable);
  },

  async listForStudent(portalId) {
    const records = await listRecords(this.table(), {
      filterByFormula: `{Student Portal ID} = '${escapeFormulaValue(portalId)}'`,
      sort: [{ field: 'Priority', direction: 'asc' }],
    });
    return records.map(draftSchoolListFromAirtable);
  },

  async create(data) {
    const r = await createRecords(this.table(), draftSchoolListToAirtable(data));
    return draftSchoolListFromAirtable(r);
  },

  async update(airtableId, data) {
    const r = await updateRecords(this.table(), { _id: airtableId, ...draftSchoolListToAirtable(data) });
    return draftSchoolListFromAirtable(r);
  },

  async delete(airtableId) {
    await deleteRecords(this.table(), airtableId);
  },
};

// ════════════════════════════════════════════════════════════════════
// APP TRACKER (Per-student per-school application tracking)
// ════════════════════════════════════════════════════════════════════

function appTrackerFromAirtable(r) {
  return {
    _id: r._id,
    id: r['Tracker ID'] || r._id,
    studentId: r['Student Portal ID'] || '',
    schoolSlug: r['School Slug'] || '',
    schoolName: r['School Name'] || '',
    bucket: r['Bucket'] || 'Target',
    priorityRank: Number(r['Priority Rank']) || 0,
    applying: r['Applying'] !== false && r['Applying'] !== 'false',
    // AADSAS Pipeline
    aadsasSubmitted: r['AADSAS Submitted'] === true || r['AADSAS Submitted'] === 'true',
    aadsasDate: r['AADSAS Date'] || '',
    suppReceived: r['Supp Received'] === true || r['Supp Received'] === 'true',
    suppSubmitted: r['Supp Submitted'] === true || r['Supp Submitted'] === 'true',
    suppDate: r['Supp Date'] || '',
    feePaid: r['Fee Paid'] === true || r['Fee Paid'] === 'true',
    feeAmount: Number(r['Fee Amount']) || 0,
    feeDate: r['Fee Date'] || '',
    // Materials
    lettersComplete: r['Letters Complete'] === true || r['Letters Complete'] === 'true',
    prereqsComplete: r['Prereqs Complete'] === true || r['Prereqs Complete'] === 'true',
    // Interview
    interviewInvite: r['Interview Invite'] === true || r['Interview Invite'] === 'true',
    interviewDate: r['Interview Date'] || '',
    interviewCompleted: r['Interview Completed'] === true || r['Interview Completed'] === 'true',
    // Decision
    decision: r['Decision'] || '', // pending, accepted, waitlisted, rejected, withdrawn
    depositPaid: r['Deposit Paid'] === true || r['Deposit Paid'] === 'true',
    depositDate: r['Deposit Date'] || '',
    // Deadlines
    primaryDeadline: r['Primary Deadline'] || '',
    suppDeadline: r['Supp Deadline'] || '',
    // Notes
    studentNotes: r['Student Notes'] || '',
    coachNotes: r['Coach Notes'] || '',
    nextStep: r['Next Step'] || '',
    nextStepOwner: r['Next Step Owner'] || '', // student, coach
    actionItems: r['Action Items'] || '',
    // Metadata
    lastUpdated: r['Last Updated'] || '',
    createdAt: r['Created At'] || '',
  };
}

function appTrackerToAirtable(d) {
  const fields = {};
  if (d.studentId !== undefined) fields['Student Portal ID'] = d.studentId;
  if (d.schoolSlug !== undefined) fields['School Slug'] = d.schoolSlug;
  if (d.schoolName !== undefined) fields['School Name'] = d.schoolName;
  if (d.bucket !== undefined) fields['Bucket'] = d.bucket;
  if (d.priorityRank !== undefined) fields['Priority Rank'] = d.priorityRank;
  if (d.applying !== undefined) fields['Applying'] = d.applying;
  if (d.aadsasSubmitted !== undefined) fields['AADSAS Submitted'] = d.aadsasSubmitted;
  if (d.aadsasDate !== undefined) fields['AADSAS Date'] = d.aadsasDate;
  if (d.suppReceived !== undefined) fields['Supp Received'] = d.suppReceived;
  if (d.suppSubmitted !== undefined) fields['Supp Submitted'] = d.suppSubmitted;
  if (d.suppDate !== undefined) fields['Supp Date'] = d.suppDate;
  if (d.feePaid !== undefined) fields['Fee Paid'] = d.feePaid;
  if (d.feeAmount !== undefined) fields['Fee Amount'] = d.feeAmount;
  if (d.feeDate !== undefined) fields['Fee Date'] = d.feeDate;
  if (d.lettersComplete !== undefined) fields['Letters Complete'] = d.lettersComplete;
  if (d.prereqsComplete !== undefined) fields['Prereqs Complete'] = d.prereqsComplete;
  if (d.interviewInvite !== undefined) fields['Interview Invite'] = d.interviewInvite;
  if (d.interviewDate !== undefined) fields['Interview Date'] = d.interviewDate;
  if (d.interviewCompleted !== undefined) fields['Interview Completed'] = d.interviewCompleted;
  if (d.decision !== undefined) fields['Decision'] = d.decision;
  if (d.depositPaid !== undefined) fields['Deposit Paid'] = d.depositPaid;
  if (d.depositDate !== undefined) fields['Deposit Date'] = d.depositDate;
  if (d.primaryDeadline !== undefined) fields['Primary Deadline'] = d.primaryDeadline;
  if (d.suppDeadline !== undefined) fields['Supp Deadline'] = d.suppDeadline;
  if (d.studentNotes !== undefined) fields['Student Notes'] = d.studentNotes;
  if (d.coachNotes !== undefined) fields['Coach Notes'] = d.coachNotes;
  if (d.nextStep !== undefined) fields['Next Step'] = d.nextStep;
  if (d.nextStepOwner !== undefined) fields['Next Step Owner'] = d.nextStepOwner;
  if (d.actionItems !== undefined) fields['Action Items'] = d.actionItems;
  if (d.lastUpdated !== undefined) fields['Last Updated'] = d.lastUpdated;
  if (d.createdAt !== undefined) fields['Created At'] = d.createdAt;
  return fields;
}

export const AppTracker = {
  table: () => AIRTABLE_CONFIG.tables.appTracker,

  async list() {
    const records = await listRecords(this.table(), {
      sort: [{ field: 'Priority Rank', direction: 'asc' }],
    });
    return records.map(appTrackerFromAirtable);
  },

  async listForStudent(portalId) {
    const records = await listRecords(this.table(), {
      filterByFormula: `{Student Portal ID} = '${escapeFormulaValue(portalId)}'`,
      sort: [{ field: 'Priority Rank', direction: 'asc' }],
    });
    return records.map(appTrackerFromAirtable);
  },

  async create(data) {
    const r = await createRecords(this.table(), appTrackerToAirtable(data));
    return appTrackerFromAirtable(r);
  },

  async update(airtableId, data) {
    const r = await updateRecords(this.table(), { _id: airtableId, ...appTrackerToAirtable(data) });
    return appTrackerFromAirtable(r);
  },

  async delete(airtableId) {
    await deleteRecords(this.table(), airtableId);
  },
};

// ════════════════════════════════════════════════════════════════════
// FLASHCARDS (FSRS-based spaced repetition)
// ════════════════════════════════════════════════════════════════════

function flashcardFromAirtable(r) {
  return {
    _id: r._id,
    id: r['Card ID'] || r._id,
    studentId: r['Student Portal ID'] || '',
    section: r['Section'] || '',
    topic: r['Topic'] || '',
    front: r['Front'] || '',
    back: r['Back'] || '',
    sourceType: r['Source Type'] || 'manual',
    sourceMqlId: r['Source MQL ID'] || null,
    // FSRS scheduling state
    state: Number(r['State']) || 0,
    difficulty: Number(r['Difficulty']) || 0,
    stability: Number(r['Stability']) || 0,
    due: r['Due'] || new Date().toISOString(),
    lastReview: r['Last Review'] || null,
    reps: Number(r['Reps']) || 0,
    lapses: Number(r['Lapses']) || 0,
    // Metadata
    createdAt: r['Created At'] || new Date().toISOString(),
    updatedAt: r['Updated At'] || new Date().toISOString(),
  };
}

function flashcardToAirtable(c) {
  const fields = {};
  if (c.id !== undefined) fields['Card ID'] = c.id;
  if (c.studentId !== undefined) fields['Student Portal ID'] = c.studentId;
  if (c.section !== undefined) fields['Section'] = c.section;
  if (c.topic !== undefined) fields['Topic'] = c.topic;
  if (c.front !== undefined) fields['Front'] = c.front;
  if (c.back !== undefined) fields['Back'] = c.back;
  if (c.sourceType !== undefined) fields['Source Type'] = c.sourceType;
  if (c.sourceMqlId !== undefined) fields['Source MQL ID'] = c.sourceMqlId || '';
  if (c.state !== undefined) fields['State'] = c.state;
  if (c.difficulty !== undefined) fields['Difficulty'] = c.difficulty;
  if (c.stability !== undefined) fields['Stability'] = c.stability;
  if (c.due !== undefined) fields['Due'] = c.due;
  if (c.lastReview !== undefined) fields['Last Review'] = c.lastReview || '';
  if (c.reps !== undefined) fields['Reps'] = c.reps;
  if (c.lapses !== undefined) fields['Lapses'] = c.lapses;
  if (c.createdAt !== undefined) fields['Created At'] = c.createdAt;
  if (c.updatedAt !== undefined) fields['Updated At'] = c.updatedAt;
  return fields;
}

export const Flashcards = {
  table: () => AIRTABLE_CONFIG.tables.flashcards,

  async list() {
    const records = await listRecords(this.table(), {
      sort: [{ field: 'Due', direction: 'asc' }],
    });
    return records.map(flashcardFromAirtable);
  },

  async listForStudent(portalId) {
    const records = await listRecords(this.table(), {
      filterByFormula: `{Student Portal ID} = '${escapeFormulaValue(portalId)}'`,
      sort: [{ field: 'Due', direction: 'asc' }],
    });
    return records.map(flashcardFromAirtable);
  },

  async create(data) {
    const r = await createRecords(this.table(), flashcardToAirtable(data));
    return flashcardFromAirtable(r);
  },

  async update(airtableId, data) {
    const r = await updateRecords(this.table(), { _id: airtableId, ...flashcardToAirtable(data) });
    return flashcardFromAirtable(r);
  },

  async delete(airtableId) {
    await deleteRecords(this.table(), airtableId);
  },
};

// ════════════════════════════════════════════════════════════════════
// REVIEW HISTORY (track every flashcard review for analytics)
// ════════════════════════════════════════════════════════════════════

function reviewFromAirtable(r) {
  return {
    _id: r._id,
    id: r._id,
    cardId: r['Card ID'] || '',
    studentId: r['Student Portal ID'] || '',
    rating: Number(r['Rating']) || 0,
    section: r['Section'] || '',
    elapsedDays: Number(r['Elapsed Days']) || 0,
    scheduledDays: Number(r['Scheduled Days']) || 0,
    retrievability: Number(r['Retrievability']) || 0,
    reviewedAt: r['Reviewed At'] || new Date().toISOString(),
  };
}

function reviewToAirtable(r) {
  const fields = {};
  if (r.cardId !== undefined) fields['Card ID'] = r.cardId;
  if (r.studentId !== undefined) fields['Student Portal ID'] = r.studentId;
  if (r.rating !== undefined) fields['Rating'] = r.rating;
  if (r.section !== undefined) fields['Section'] = r.section;
  if (r.elapsedDays !== undefined) fields['Elapsed Days'] = r.elapsedDays;
  if (r.scheduledDays !== undefined) fields['Scheduled Days'] = r.scheduledDays;
  if (r.retrievability !== undefined) fields['Retrievability'] = r.retrievability;
  if (r.reviewedAt !== undefined) fields['Reviewed At'] = r.reviewedAt;
  return fields;
}

export const ReviewHistory = {
  table: () => AIRTABLE_CONFIG.tables.reviewHistory,

  async listForStudent(portalId) {
    const records = await listRecords(this.table(), {
      filterByFormula: `{Student Portal ID} = '${escapeFormulaValue(portalId)}'`,
      sort: [{ field: 'Reviewed At', direction: 'desc' }],
    });
    return records.map(reviewFromAirtable);
  },

  async create(data) {
    const r = await createRecords(this.table(), reviewToAirtable(data));
    return reviewFromAirtable(r);
  },
};

// ── JSON parse helper ──
function tryParseJSON(str, fallback) {
  if (Array.isArray(str) || (typeof str === 'object' && str !== null)) return str;
  try { return JSON.parse(str || ''); } catch { return fallback; }
}
