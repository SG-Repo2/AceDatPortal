/**
 * FSRS (Free Spaced Repetition Scheduler) — Client-side implementation
 *
 * Based on the FSRS-4.5 algorithm by Jarrett Ye.
 * This is a simplified but accurate implementation for the DAT coaching portal.
 *
 * Key concepts:
 * - Stability (S): How long a memory can be retained (in days)
 * - Difficulty (D): How hard a card is to remember (1-10 scale)
 * - Retrievability (R): Probability of recalling at a given time
 *
 * Ratings: 1=Again, 2=Hard, 3=Good, 4=Easy
 */

// Default FSRS parameters (tuned for general knowledge, works well for DAT content)
const DEFAULT_PARAMS = {
  w: [
    0.4, 0.6, 2.4, 5.8,  // Initial stability for ratings 1-4
    4.93, 0.94, 0.86, 0.01, // Difficulty parameters
    1.49, 0.14, 0.94,       // Stability after failure
    2.18, 0.05, 0.34,       // Stability modifiers
    1.26, 0.29, 2.61,       // More modifiers
  ],
  requestRetention: 0.9, // Target 90% retention
  maximumInterval: 365,
  easyBonus: 1.3,
  hardInterval: 1.2,
};

/**
 * Calculate retrievability (probability of recall) given elapsed days and stability.
 */
export function getRetrievability(elapsedDays, stability) {
  if (stability <= 0) return 0;
  return Math.pow(1 + elapsedDays / (9 * stability), -1);
}

/**
 * Calculate initial difficulty from first rating.
 * @param {number} rating — 1=Again, 2=Hard, 3=Good, 4=Easy
 */
function initDifficulty(rating, w = DEFAULT_PARAMS.w) {
  return Math.min(Math.max(w[4] - (rating - 3) * w[5], 1), 10);
}

/**
 * Calculate initial stability from first rating.
 */
function initStability(rating, w = DEFAULT_PARAMS.w) {
  return Math.max(w[rating - 1], 0.1);
}

/**
 * Update difficulty after a review.
 */
function nextDifficulty(d, rating, w = DEFAULT_PARAMS.w) {
  const newD = d - w[6] * (rating - 3);
  // Mean reversion
  const meanReverted = w[7] * initDifficulty(3, w) + (1 - w[7]) * newD;
  return Math.min(Math.max(meanReverted, 1), 10);
}

/**
 * Calculate next stability after a successful recall.
 */
function nextRecallStability(d, s, r, rating, w = DEFAULT_PARAMS.w) {
  const hardPenalty = rating === 2 ? w[15] : 1;
  const easyBonus = rating === 4 ? w[16] : 1;
  return s * (
    1 +
    Math.exp(w[8]) *
    (11 - d) *
    Math.pow(s, -w[9]) *
    (Math.exp((1 - r) * w[10]) - 1) *
    hardPenalty *
    easyBonus
  );
}

/**
 * Calculate next stability after forgetting (Again rating).
 */
function nextForgetStability(d, s, r, w = DEFAULT_PARAMS.w) {
  return Math.max(
    w[11] * Math.pow(d, -w[12]) * (Math.pow(s + 1, w[13]) - 1) * Math.exp((1 - r) * w[14]),
    0.1
  );
}

/**
 * Calculate the optimal interval to achieve target retention.
 */
function nextInterval(stability, requestRetention = DEFAULT_PARAMS.requestRetention) {
  return Math.max(
    Math.min(
      Math.round(9 * stability * (1 / requestRetention - 1)),
      DEFAULT_PARAMS.maximumInterval
    ),
    1
  );
}

/**
 * FSRS Card States
 */
export const CardState = {
  NEW: 0,
  LEARNING: 1,
  REVIEW: 2,
  RELEARNING: 3,
};

/**
 * Create a new FSRS card.
 * @param {Object} opts - Card options
 * @param {string} opts.id - Unique card ID
 * @param {string} opts.studentId - Student who owns this card
 * @param {string} opts.section - DAT section (Bio, GChem, OChem, PAT, QR, RC)
 * @param {string} opts.front - Front of the card (question)
 * @param {string} opts.back - Back of the card (answer)
 * @param {string} opts.sourceType - 'mql' | 'manual' | 'auto'
 * @param {string} opts.sourceMqlId - MQL entry ID if generated from MQL
 */
export function createCard(opts) {
  return {
    id: opts.id || `card-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    studentId: opts.studentId,
    section: opts.section || '',
    topic: opts.topic || '',
    front: opts.front || '',
    back: opts.back || '',
    sourceType: opts.sourceType || 'manual',
    sourceMqlId: opts.sourceMqlId || null,
    // FSRS scheduling state
    state: CardState.NEW,
    difficulty: 0,
    stability: 0,
    due: new Date().toISOString(),
    lastReview: null,
    reps: 0,
    lapses: 0,
    // Metadata
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

/**
 * Schedule the next review for a card based on the user's rating.
 *
 * @param {Object} card - The current card state
 * @param {number} rating - 1=Again, 2=Hard, 3=Good, 4=Easy
 * @returns {Object} - Updated card with new scheduling parameters
 */
export function scheduleReview(card, rating) {
  const now = new Date();
  const updated = { ...card, updatedAt: now.toISOString(), lastReview: now.toISOString() };

  if (card.state === CardState.NEW) {
    // First review — initialize FSRS parameters
    updated.difficulty = initDifficulty(rating);
    updated.stability = initStability(rating);
    updated.reps = 1;

    if (rating === 1) {
      updated.state = CardState.LEARNING;
      updated.lapses = (card.lapses || 0) + 1;
      // See again in 1 minute (learning step)
      updated.due = new Date(now.getTime() + 60 * 1000).toISOString();
    } else {
      updated.state = CardState.REVIEW;
      const interval = nextInterval(updated.stability);
      updated.due = new Date(now.getTime() + interval * 24 * 60 * 60 * 1000).toISOString();
    }
  } else {
    // Subsequent review
    const elapsedDays = card.lastReview
      ? (now - new Date(card.lastReview)) / (24 * 60 * 60 * 1000)
      : 0;
    const r = getRetrievability(elapsedDays, card.stability);

    updated.difficulty = nextDifficulty(card.difficulty, rating);
    updated.reps = (card.reps || 0) + 1;

    if (rating === 1) {
      // Forgot — relearn
      updated.state = CardState.RELEARNING;
      updated.stability = nextForgetStability(card.difficulty, card.stability, r);
      updated.lapses = (card.lapses || 0) + 1;
      updated.due = new Date(now.getTime() + 60 * 1000).toISOString();
    } else {
      // Recalled
      updated.state = CardState.REVIEW;
      updated.stability = nextRecallStability(card.difficulty, card.stability, r, rating);
      const interval = nextInterval(updated.stability);
      updated.due = new Date(now.getTime() + interval * 24 * 60 * 60 * 1000).toISOString();
    }
  }

  return updated;
}

/**
 * Get cards that are due for review (due date <= now).
 *
 * @param {Array} cards - All cards for a student
 * @param {Object} opts - Options
 * @param {number} opts.limit - Max cards to return (default 20)
 * @param {string} opts.section - Filter by DAT section (optional)
 * @param {boolean} opts.interleave - If true, mix sections (default true)
 * @returns {Array} - Cards due for review, ordered by priority
 */
export function getDueCards(cards, { limit = 20, section = null, interleave = true } = {}) {
  const now = new Date().toISOString();

  let dueCards = cards.filter(c => c.due <= now);

  if (section) {
    dueCards = dueCards.filter(c => c.section === section);
  }

  // Sort by priority: overdue cards first (most overdue = highest priority)
  dueCards.sort((a, b) => new Date(a.due) - new Date(b.due));

  if (interleave && !section) {
    // Interleave sections to prevent blocked practice
    dueCards = interleaveBySections(dueCards);
  }

  return dueCards.slice(0, limit);
}

/**
 * Interleave cards from different sections to promote interleaved practice.
 * Uses round-robin across sections.
 */
function interleaveBySections(cards) {
  const bySection = {};
  cards.forEach(card => {
    const section = card.section || 'Other';
    if (!bySection[section]) bySection[section] = [];
    bySection[section].push(card);
  });

  const sections = Object.keys(bySection);
  const result = [];
  let added = true;

  while (added) {
    added = false;
    for (const section of sections) {
      if (bySection[section].length > 0) {
        result.push(bySection[section].shift());
        added = true;
      }
    }
  }

  return result;
}

/**
 * Get review statistics for a student's cards.
 */
export function getCardStats(cards) {
  const now = new Date();
  const stats = {
    total: cards.length,
    new: 0,
    learning: 0,
    review: 0,
    dueNow: 0,
    mature: 0,    // Cards with stability > 21 days
    leeches: 0,   // Cards with lapses >= 4
    averageRetention: 0,
    bySection: {},
  };

  let retentionSum = 0;
  let retentionCount = 0;

  cards.forEach(card => {
    // State counts
    if (card.state === CardState.NEW) stats.new++;
    else if (card.state === CardState.LEARNING || card.state === CardState.RELEARNING) stats.learning++;
    else stats.review++;

    // Due count
    if (card.due <= now.toISOString()) stats.dueNow++;

    // Mature cards (well-learned)
    if (card.stability > 21) stats.mature++;

    // Leech detection
    if ((card.lapses || 0) >= 4) stats.leeches++;

    // Per-section stats
    const section = card.section || 'Other';
    if (!stats.bySection[section]) {
      stats.bySection[section] = { total: 0, due: 0, mature: 0, leeches: 0 };
    }
    stats.bySection[section].total++;
    if (card.due <= now.toISOString()) stats.bySection[section].due++;
    if (card.stability > 21) stats.bySection[section].mature++;
    if ((card.lapses || 0) >= 4) stats.bySection[section].leeches++;

    // Retention calculation
    if (card.state !== CardState.NEW && card.stability > 0 && card.lastReview) {
      const elapsed = (now - new Date(card.lastReview)) / (24 * 60 * 60 * 1000);
      retentionSum += getRetrievability(elapsed, card.stability);
      retentionCount++;
    }
  });

  stats.averageRetention = retentionCount > 0 ? retentionSum / retentionCount : 0;

  return stats;
}
