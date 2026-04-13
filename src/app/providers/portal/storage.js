/**
 * Local storage and lightweight perf helpers for provider internals.
 */
export function readLS(key) {
  if (typeof window === 'undefined') return null;
  try {
    return JSON.parse(window.localStorage.getItem(key));
  } catch {
    return null;
  }
}

export function writeLS(key, value) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(key, JSON.stringify(value));
}

export function isPerfDebugEnabled() {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem('acedat.debugPerf') === '1';
  } catch {
    return false;
  }
}

export function startPerfTimer() {
  if (typeof performance === 'undefined' || !isPerfDebugEnabled()) return null;
  return performance.now();
}

export function endPerfTimer(label, start, meta) {
  if (start == null || typeof performance === 'undefined') return;
  const duration = performance.now() - start;
  if (meta) {
    console.info(`[AceTheDAT perf] ${label}: ${duration.toFixed(1)}ms`, meta);
    return;
  }
  console.info(`[AceTheDAT perf] ${label}: ${duration.toFixed(1)}ms`);
}

export function scheduleNonCriticalWork(work, timeout = 1500) {
  if (typeof window !== 'undefined' && typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(() => work(), { timeout });
    return;
  }
  setTimeout(work, timeout);
}
