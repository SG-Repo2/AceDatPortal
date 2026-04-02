import { describe, expect, it } from 'vitest';
import { __testables } from './PortalProvider';

const {
  normalizeStudent,
  normalizeMqlEntry,
} = __testables;

describe('PortalProvider contract normalizers', () => {
  it('preserves official DAT score fields on normalized students', () => {
    const student = normalizeStudent({
      id: 'S01',
      name: 'Arianna',
      email: 'Arianna@Example.com',
      packagePrice: '2500',
      datScores: {
        AA: '430',
        TS: 410,
        Bio: '',
        GChem: null,
        OChem: '390',
        PAT: undefined,
        QR: '500',
        RC: 'not-a-number',
      },
      datDate: '2026-03-29',
    });

    expect(student).toMatchObject({
      id: 'S01',
      email: 'arianna@example.com',
      packagePrice: 2500,
      datDate: '2026-03-29',
      datScores: {
        AA: 430,
        TS: 410,
        Bio: null,
        GChem: null,
        OChem: 390,
        PAT: null,
        QR: 500,
        RC: null,
      },
    });
  });

  it('preserves rich active MQL fields and explicit error types', () => {
    const entry = normalizeMqlEntry({
      id: 'mql-1',
      studentId: 'S01',
      createdAt: '2026-03-30T18:45:00.000Z',
      section: 'Bio',
      errorType: 'Type 2 - Mixed it up',
      questionRef: 'Q12 on PT3',
      explanation: 'I confused mitosis with meiosis.',
      correctReasoning: 'Track chromosome number changes across each phase.',
      actionItem: 'Redo 10 cell cycle questions.',
      myAnswer: 'B',
      correctAnswer: 'D',
      concept: 'Cell cycle checkpoints',
      patternFlag: '3rd+ time - PRIORITY',
      confidence: '2',
      resolved: false,
    });

    expect(entry).toMatchObject({
      id: 'mql-1',
      studentId: 'S01',
      section: 'Bio',
      errorType: 'Type 2 - Mixed it up',
      questionReference: 'Q12 on PT3',
      questionRef: 'Q12 on PT3',
      myAnswer: 'B',
      correctAnswer: 'D',
      concept: 'Cell cycle checkpoints',
      patternFlag: '3rd+ time - PRIORITY',
      confidence: 2,
      resolved: false,
    });
    expect(entry.date).toBe('2026-03-30');
  });

  it('keeps the legacy category fallback for older MQL entries', () => {
    const entry = normalizeMqlEntry({
      studentId: 'S01',
      category: 'brain fart',
      description: 'Rushed a familiar setup.',
    });

    expect(entry.errorType).toBe('Brain Fart');
    expect(entry.explanation).toBe('Rushed a familiar setup.');
  });
});
