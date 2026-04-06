/**
 * Google Calendar API client for AceTheDAT portal.
 * Calls the Netlify calendar-proxy function which handles Google OAuth.
 *
 * Falls back to localStorage when the proxy is not configured (503).
 */

const PROXY_BASE = '/api/calendar-proxy';

let _proxyAvailable = null; // tri-state: null = unknown, true/false

async function proxyFetch(path, options = {}) {
  const res = await fetch(`${PROXY_BASE}${path}`, options);
  if (res.status === 503) {
    _proxyAvailable = false;
    return null; // not configured
  }
  _proxyAvailable = true;
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Calendar API error');
  }
  return res.json();
}

// ── Check if Google Calendar proxy is configured ──
export async function isCalendarConnected() {
  if (_proxyAvailable !== null) return _proxyAvailable;
  try {
    await proxyFetch('?action=list-all&timeMin=' + new Date().toISOString() + '&timeMax=' + new Date().toISOString());
    return _proxyAvailable;
  } catch {
    _proxyAvailable = false;
    return false;
  }
}

// ── List all events (primary + shared calendar) ──
export async function listAllEvents(timeMin, timeMax) {
  const data = await proxyFetch(
    `?action=list-all&timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}`
  );
  if (!data) return getLocalEvents(timeMin, timeMax);
  return data.events || [];
}

// ── List events from a specific calendar ──
export async function listEvents(calendarId, timeMin, timeMax) {
  const data = await proxyFetch(
    `?action=list&calendarId=${encodeURIComponent(calendarId)}&timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}`
  );
  if (!data) return getLocalEvents(timeMin, timeMax);
  return data.events || [];
}

// ── Create event ──
export async function createEvent({ summary, description, startDateTime, endDateTime, zoomLink, attendees, useGoogleMeet, calendarId }) {
  const data = await proxyFetch('?action=create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      summary,
      description,
      startDateTime,
      endDateTime,
      zoomLink,
      attendees,
      useGoogleMeet,
      calendarId,
    }),
  });

  if (!data) {
    // Fallback: save to localStorage
    return saveLocalEvent({ summary, description, startDateTime, endDateTime, zoomLink, attendees });
  }
  return data.event;
}

// ── Delete event ──
export async function deleteEvent(eventId, calendarId) {
  const data = await proxyFetch(`?action=delete&eventId=${encodeURIComponent(eventId)}&calendarId=${encodeURIComponent(calendarId || '')}`, {
    method: 'DELETE',
  });

  if (!data) {
    deleteLocalEvent(eventId);
    return { deleted: true };
  }
  return data;
}

// ── Free/Busy check ──
export async function getFreeBusy(timeMin, timeMax) {
  const data = await proxyFetch(
    `?action=freebusy&timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}`
  );
  return data;
}

// ═══════════════════════════════════════════════════════════
// ── localStorage fallback (when Google Calendar not configured) ──
// ═══════════════════════════════════════════════════════════

const LS_KEY = 'acedat.calendar.events';

function getStoredEvents() {
  try {
    return JSON.parse(localStorage.getItem(LS_KEY) || '[]');
  } catch {
    return [];
  }
}

function setStoredEvents(events) {
  localStorage.setItem(LS_KEY, JSON.stringify(events));
}

function getLocalEvents(timeMin, timeMax) {
  const events = getStoredEvents();
  const min = new Date(timeMin);
  const max = new Date(timeMax);
  return events.filter(e => {
    const start = new Date(e.start);
    return start >= min && start <= max;
  });
}

function saveLocalEvent({ summary, description, startDateTime, endDateTime, zoomLink, attendees }) {
  const events = getStoredEvents();
  const event = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    summary,
    description: description || '',
    start: startDateTime,
    end: endDateTime,
    zoomLink: zoomLink || null,
    location: zoomLink || '',
    attendees: (attendees || []).map(email => ({ email, name: email, status: 'accepted' })),
    status: 'confirmed',
    source: 'local',
    createdAt: new Date().toISOString(),
  };
  events.push(event);
  setStoredEvents(events);
  return event;
}

function deleteLocalEvent(eventId) {
  const events = getStoredEvents().filter(e => e.id !== eventId);
  setStoredEvents(events);
}
