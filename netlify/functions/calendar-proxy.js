// Netlify Functions v2 - proxies Google Calendar API requests
// Uses OAuth2 refresh token flow for authentication
//
// Required environment variables:
//   GOOGLE_CLIENT_ID     - Google OAuth2 client ID
//   GOOGLE_CLIENT_SECRET - Google OAuth2 client secret
//   GOOGLE_REFRESH_TOKEN - OAuth2 refresh token for thomas@acethedat.com
//
// Setup instructions:
//   1. Go to https://console.cloud.google.com
//   2. Create a project (or use existing) and enable Google Calendar API
//   3. Create OAuth2 credentials (Desktop app type)
//   4. Use the OAuth2 playground (https://developers.google.com/oauthplayground)
//      to generate a refresh token with scope: https://www.googleapis.com/auth/calendar
//   5. Add all three env vars to Netlify dashboard → Site Settings → Environment Variables

const CALENDAR_API = 'https://www.googleapis.com/calendar/v3';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';

// Ace the DAT shared calendar
const SHARED_CALENDAR_ID = 'c_4d6d559df32bfe8c9c7273a814a038408cb88808cf1ffdda156ac6ef704f8601@group.calendar.google.com';

// In-memory token cache (persists across warm invocations)
let cachedToken = null;
let tokenExpiresAt = 0;

async function getAccessToken() {
  const now = Date.now();
  if (cachedToken && now < tokenExpiresAt - 60000) {
    return cachedToken;
  }

  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Token refresh failed: ${err}`);
  }

  const data = await res.json();
  cachedToken = data.access_token;
  tokenExpiresAt = now + (data.expires_in * 1000);
  return cachedToken;
}

async function gcalFetch(path, options = {}) {
  const token = await getAccessToken();
  const res = await fetch(`${CALENDAR_API}${path}`, {
    ...options,
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });
  if (res.status === 204) return null;
  return res.json();
}

// Parse Zoom link from event description or location
function extractZoomLink(event) {
  const loc = event.location || '';
  const desc = event.description || '';
  const combined = `${loc} ${desc}`;
  const match = combined.match(/https:\/\/[a-z0-9]+\.zoom\.us\/j\/\d+[^\s<"')]+/i);
  return match ? match[0] : null;
}

// Normalize event to a simpler shape for the frontend
function normalizeEvent(event) {
  const start = event.start?.dateTime || event.start?.date;
  const end = event.end?.dateTime || event.end?.date;
  return {
    id: event.id,
    summary: event.summary || '(No title)',
    description: event.description || '',
    location: event.location || '',
    start,
    end,
    timeZone: event.start?.timeZone || 'America/Chicago',
    allDay: !!event.start?.date,
    status: event.status,
    zoomLink: extractZoomLink(event),
    attendees: (event.attendees || []).map(a => ({
      email: a.email,
      name: a.displayName || a.email,
      status: a.responseStatus,
    })),
    creator: event.creator?.email,
    calendarId: event.organizer?.email,
    htmlLink: event.htmlLink,
  };
}

const headers = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store, no-cache, must-revalidate',
};

export default async function handler(req) {
  // Check env
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET || !process.env.GOOGLE_REFRESH_TOKEN) {
    return new Response(
      JSON.stringify({
        error: 'Google Calendar not configured',
        setup: 'Add GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REFRESH_TOKEN to Netlify env vars',
      }),
      { status: 503, headers }
    );
  }

  if (req.method === 'OPTIONS') {
    return new Response('', { status: 204, headers });
  }

  const url = new URL(req.url);
  const action = url.searchParams.get('action');

  try {
    // ── LIST EVENTS ──
    if (req.method === 'GET' && action === 'list') {
      const calendarId = url.searchParams.get('calendarId') || 'primary';
      const timeMin = url.searchParams.get('timeMin');
      const timeMax = url.searchParams.get('timeMax');
      const q = url.searchParams.get('q') || '';

      const params = new URLSearchParams({
        singleEvents: 'true',
        orderBy: 'startTime',
        maxResults: '100',
        timeZone: 'America/Chicago',
      });
      if (timeMin) params.set('timeMin', timeMin);
      if (timeMax) params.set('timeMax', timeMax);
      if (q) params.set('q', q);

      const data = await gcalFetch(`/calendars/${encodeURIComponent(calendarId)}/events?${params}`);
      const events = (data.items || []).map(normalizeEvent);

      return new Response(JSON.stringify({ events }), { status: 200, headers });
    }

    // ── LIST ALL (both primary + shared calendar) ──
    if (req.method === 'GET' && action === 'list-all') {
      const timeMin = url.searchParams.get('timeMin');
      const timeMax = url.searchParams.get('timeMax');

      const params = new URLSearchParams({
        singleEvents: 'true',
        orderBy: 'startTime',
        maxResults: '100',
        timeZone: 'America/Chicago',
      });
      if (timeMin) params.set('timeMin', timeMin);
      if (timeMax) params.set('timeMax', timeMax);

      const [primary, shared] = await Promise.all([
        gcalFetch(`/calendars/primary/events?${params}`),
        gcalFetch(`/calendars/${encodeURIComponent(SHARED_CALENDAR_ID)}/events?${params}`),
      ]);

      const primaryEvents = (primary.items || []).map(e => ({ ...normalizeEvent(e), source: 'primary' }));
      const sharedEvents = (shared.items || []).map(e => ({ ...normalizeEvent(e), source: 'shared' }));

      // Deduplicate by summary + start time (events often appear on both calendars)
      const seen = new Set();
      const allEvents = [];
      [...primaryEvents, ...sharedEvents].forEach(e => {
        const key = `${e.summary}|${e.start}`;
        if (!seen.has(key)) {
          seen.add(key);
          allEvents.push(e);
        }
      });
      allEvents.sort((a, b) => new Date(a.start) - new Date(b.start));

      return new Response(JSON.stringify({ events: allEvents }), { status: 200, headers });
    }

    // ── FREE/BUSY ──
    if (req.method === 'GET' && action === 'freebusy') {
      const timeMin = url.searchParams.get('timeMin');
      const timeMax = url.searchParams.get('timeMax');

      const data = await gcalFetch('/freeBusy', {
        method: 'POST',
        body: JSON.stringify({
          timeMin,
          timeMax,
          timeZone: 'America/Chicago',
          items: [
            { id: 'primary' },
            { id: SHARED_CALENDAR_ID },
          ],
        }),
      });

      return new Response(JSON.stringify(data), { status: 200, headers });
    }

    // ── CREATE EVENT ──
    if (req.method === 'POST' && action === 'create') {
      const body = await req.json();
      const calendarId = body.calendarId || SHARED_CALENDAR_ID;

      const event = {
        summary: body.summary,
        description: body.description || '',
        location: body.zoomLink || body.location || '',
        start: {
          dateTime: body.startDateTime,
          timeZone: body.timeZone || 'America/Chicago',
        },
        end: {
          dateTime: body.endDateTime,
          timeZone: body.timeZone || 'America/Chicago',
        },
        attendees: (body.attendees || []).map(email => ({ email })),
        reminders: {
          useDefault: false,
          overrides: [
            { method: 'popup', minutes: 10 },
            { method: 'email', minutes: 60 },
          ],
        },
      };

      // Add Zoom link to description if provided
      if (body.zoomLink) {
        event.description = `${body.description || ''}\n\n──────────\nJoin Zoom Meeting\n${body.zoomLink}\n──────────`.trim();
      }

      // Optionally generate Google Meet link
      if (body.useGoogleMeet) {
        event.conferenceData = {
          createRequest: {
            conferenceSolutionKey: { type: 'hangoutsMeet' },
            requestId: `acedat-${Date.now()}`,
          },
        };
      }

      const queryParams = body.useGoogleMeet ? '?conferenceDataVersion=1' : '';
      const created = await gcalFetch(
        `/calendars/${encodeURIComponent(calendarId)}/events${queryParams}`,
        { method: 'POST', body: JSON.stringify(event) }
      );

      return new Response(JSON.stringify({ event: normalizeEvent(created) }), { status: 201, headers });
    }

    // ── DELETE EVENT ──
    if (req.method === 'DELETE' && action === 'delete') {
      const calendarId = url.searchParams.get('calendarId') || SHARED_CALENDAR_ID;
      const eventId = url.searchParams.get('eventId');

      if (!eventId) {
        return new Response(JSON.stringify({ error: 'eventId required' }), { status: 400, headers });
      }

      await gcalFetch(
        `/calendars/${encodeURIComponent(calendarId)}/events/${eventId}`,
        { method: 'DELETE' }
      );

      return new Response(JSON.stringify({ deleted: true, eventId }), { status: 200, headers });
    }

    return new Response(
      JSON.stringify({ error: 'Unknown action', validActions: ['list', 'list-all', 'freebusy', 'create', 'delete'] }),
      { status: 400, headers }
    );

  } catch (err) {
    console.error('[CalendarProxy] Error:', err);
    return new Response(
      JSON.stringify({ error: err.message || 'Calendar API error' }),
      { status: 500, headers }
    );
  }
}
