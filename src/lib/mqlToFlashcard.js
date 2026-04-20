/**
 * MQL-to-Flashcard Pipeline
 *
 * Automatically generates flashcards from Missed Question Log entries.
 * Each MQL entry becomes a flashcard that targets the specific error pattern.
 *
 * Card types by error type:
 * - Conceptual: "Explain [concept]" → detailed explanation
 * - Recall: "What is [fact]?" → answer
 * - Application: "How would you apply [concept] to [scenario]?" → approach
 * - Careless: "What's the common trap with [topic]?" → watch-out reminder
 * - Timing: "Quick: [question type]" → rapid-fire answer
 */

import { createCard } from './fsrs';

/**
 * Generate a flashcard front/back from an MQL entry.
 * The card content is tailored to the error type.
 */
function generateCardContent(mqlEntry) {
  const {
    section = '',
    topic = '',
    subtopic = '',
    errorType = '',
    questionReference = '',
    notes = '',
  } = mqlEntry;

  const sectionLabel = section || 'General';
  const topicLabel = topic || subtopic || 'Unknown Topic';

  switch (errorType?.toLowerCase()) {
    case 'conceptual':
      return {
        front: `[${sectionLabel}] Explain the concept behind: ${topicLabel}${questionReference ? ` (Ref: ${questionReference})` : ''}`,
        back: notes || `Review the underlying concept for ${topicLabel} in ${sectionLabel}. Focus on understanding WHY, not just WHAT.`,
      };

    case 'recall':
      return {
        front: `[${sectionLabel}] Recall: What key facts should you know about ${topicLabel}?`,
        back: notes || `Review and memorize the key facts for ${topicLabel}. Create associations to help retention.`,
      };

    case 'application':
      return {
        front: `[${sectionLabel}] Application: How do you apply ${topicLabel} to solve problems?${questionReference ? ` (Ref: ${questionReference})` : ''}`,
        back: notes || `Practice applying ${topicLabel} to different problem types. Focus on the APPROACH, not just the answer.`,
      };

    case 'careless':
    case 'silly':
      return {
        front: `[${sectionLabel}] Watch out: What's the common mistake with ${topicLabel}?`,
        back: notes || `Common trap: Pay extra attention when working with ${topicLabel}. Slow down and double-check your work.`,
      };

    case 'timing':
    case 'time':
      return {
        front: `[${sectionLabel}] Speed drill: ${topicLabel}${questionReference ? ` (${questionReference})` : ''}`,
        back: notes || `Practice solving ${topicLabel} problems faster. Target: under 1 minute per question. Identify the shortcut.`,
      };

    default:
      return {
        front: `[${sectionLabel}] Review: ${topicLabel}${questionReference ? ` (${questionReference})` : ''}`,
        back: notes || `Review ${topicLabel} in ${sectionLabel}. Understand what went wrong and how to avoid it next time.`,
      };
  }
}

/**
 * Convert an MQL entry to a flashcard.
 *
 * @param {Object} mqlEntry - The MQL entry to convert
 * @param {string} studentId - The student's portal ID
 * @returns {Object} - A new flashcard object ready for storage
 */
export function mqlToFlashcard(mqlEntry, studentId) {
  const { front, back } = generateCardContent(mqlEntry);

  return createCard({
    studentId,
    section: mqlEntry.section || '',
    topic: mqlEntry.topic || mqlEntry.subtopic || '',
    front,
    back,
    sourceType: 'mql',
    sourceMqlId: mqlEntry.id || mqlEntry._id || null,
  });
}

/**
 * Generate flashcards from a batch of MQL entries.
 * Skips entries that already have a linked flashcard (by sourceMqlId).
 *
 * @param {Array} mqlEntries - MQL entries to process
 * @param {Array} existingCards - Existing flashcards to check for duplicates
 * @param {string} studentId - The student's portal ID
 * @returns {Array} - New flashcards to create
 */
export function generateFlashcardsFromMQL(mqlEntries, existingCards, studentId) {
  // Track which MQL entries already have cards
  const existingMqlIds = new Set(
    existingCards
      .filter(c => c.sourceType === 'mql' && c.sourceMqlId)
      .map(c => c.sourceMqlId)
  );

  return mqlEntries
    .filter(entry => {
      // Skip if already has a card
      const entryId = entry.id || entry._id;
      if (entryId && existingMqlIds.has(entryId)) return false;
      // Skip entries without enough content
      if (!entry.section && !entry.topic) return false;
      return true;
    })
    .map(entry => mqlToFlashcard(entry, studentId));
}
