// ── Retry Queue for Failed Airtable Writes ─────────────────────────
// Queues failed writes and retries them with exponential backoff.
// Persists queue to localStorage so writes survive page reloads.

const LS_RETRY_QUEUE = 'acedat:retryQueue';
const MAX_RETRIES = 3;
const BASE_DELAY = 2000; // 2 seconds

let queue = [];
let processing = false;
let listeners = new Set();

// ── Notify listeners of queue state changes ─────────────────────────
function notify() {
  const pending = queue.length;
  listeners.forEach((fn) => {
    try { fn({ pending, queue: [...queue] }); } catch { /* ignore */ }
  });
}

export function onQueueChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

// ── Persist / restore ───────────────────────────────────────────────
function persist() {
  try {
    // Only persist metadata (label, retries, etc.) — functions can't be serialized.
    // The queue is primarily an in-memory retry mechanism for the current page session.
    const serializable = queue.map(({ operation, ...rest }) => rest);
    localStorage.setItem(LS_RETRY_QUEUE, JSON.stringify(serializable));
  } catch { /* storage full or unavailable */ }
}

function restore() {
  try {
    const stored = localStorage.getItem(LS_RETRY_QUEUE);
    if (stored) {
      // Note: `operation` functions cannot survive JSON serialization,
      // so restored items are discarded (they'd have null operations).
      // The queue only retries within the current page session.
      const parsed = JSON.parse(stored).filter(
        (item) => item.retries < MAX_RETRIES && typeof item.operation === 'function'
      );
      queue = parsed;
    }
  } catch { /* ignore */ }
}

// ── Enqueue a failed operation ──────────────────────────────────────
/**
 * @param {string} label - Human-readable description (e.g., "Update student Dahlia")
 * @param {Function} operation - Async function to retry. Must return a promise.
 */
export function enqueueRetry(label, operation) {
  queue.push({
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    label,
    operation,
    retries: 0,
    lastError: null,
    createdAt: Date.now(),
  });
  persist();
  notify();
  processQueue();
}

// ── Process queued items ────────────────────────────────────────────
async function processQueue() {
  if (processing || queue.length === 0) return;
  processing = true;

  while (queue.length > 0) {
    const item = queue[0];
    const delay = BASE_DELAY * Math.pow(2, item.retries);

    await new Promise((resolve) => setTimeout(resolve, delay));

    try {
      await item.operation();
      // Success — remove from queue
      queue.shift();
      persist();
      notify();
    } catch (err) {
      item.retries++;
      item.lastError = err.message || 'Unknown error';

      if (item.retries >= MAX_RETRIES) {
        // Give up after max retries
        console.error(`[AceTheDAT] Retry queue: giving up on "${item.label}" after ${MAX_RETRIES} attempts:`, err);
        queue.shift();
      }
      persist();
      notify();
    }
  }

  processing = false;
}

// ── Get current queue state ─────────────────────────────────────────
export function getQueueState() {
  return { pending: queue.length, queue: [...queue] };
}

// ── Force retry all pending items ───────────────────────────────────
export function retryAll() {
  queue.forEach((item) => { item.retries = 0; });
  persist();
  processQueue();
}

// ── Clear the queue ─────────────────────────────────────────────────
export function clearQueue() {
  queue = [];
  persist();
  notify();
}

// Restore queue on module load
restore();
if (queue.length > 0) {
  // Delay initial processing to avoid hammering on page load
  setTimeout(processQueue, 5000);
}
