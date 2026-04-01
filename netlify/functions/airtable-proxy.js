// Netlify serverless function - proxies Airtable API requests
// Keeps the API key server-side and out of the browser bundle

const RATE_LIMIT_WINDOW = 10000; // 10 seconds
const RATE_LIMIT_MAX = 30; // max requests per window
const requestLog = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  const entry = requestLog.get(ip);
  if (!entry || now - entry.windowStart > RATE_LIMIT_WINDOW) {
    requestLog.set(ip, { windowStart: now, count: 1 });
    return false;
  }
  entry.count++;
  return entry.count > RATE_LIMIT_MAX;
}

export async function handler(event) {
  const AIRTABLE_PAT = process.env.AIRTABLE_PAT;
  const AIRTABLE_BASE_ID = process.env.AIRTABLE_BASE_ID;

  console.log('[AceDatProxy] ENV check — PAT exists:', !!AIRTABLE_PAT, 'BASE_ID exists:', !!AIRTABLE_BASE_ID);
  console.log('[AceDatProxy] All env keys:', Object.keys(process.env).filter(k => k.includes('AIRTABLE') || k.includes('VITE')).join(', '));

  if (!AIRTABLE_PAT || !AIRTABLE_BASE_ID) {
    return { statusCode: 500, body: JSON.stringify({ error: 'Server not configured', debug: { hasPat: !!AIRTABLE_PAT, hasBaseId: !!AIRTABLE_BASE_ID } }) };
  }

  // Origin-restricted CORS
  const origin = event.headers?.origin || event.headers?.Origin || '';
  const allowedOrigins = [
    'https://acedatportal.netlify.app',
    'http://localhost:5173',
    'http://localhost:3000',
  ];
  const corsOrigin = allowedOrigins.includes(origin) ? origin : allowedOrigins[0];

  const corsHeaders = {
    'Access-Control-Allow-Origin': corsOrigin,
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
    'Vary': 'Origin',
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: corsHeaders, body: '' };
  }

  // Rate limiting
  const clientIp = event.headers?.['x-forwarded-for']?.split(',')[0]?.trim() || 'unknown';
  if (isRateLimited(clientIp)) {
    return {
      statusCode: 429,
      headers: { ...corsHeaders, 'Retry-After': '10' },
      body: JSON.stringify({ error: 'Too many requests. Please wait and try again.' }),
    };
  }

  // Build Airtable URL
  const path = event.path
    .replace('/.netlify/functions/airtable-proxy', '')
    .replace('/api/airtable', '');
  const queryString = event.rawQuery ? `?${event.rawQuery}` : '';
  const airtableUrl = `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}${path}${queryString}`;

  try {
    const fetchOptions = {
      method: event.httpMethod,
      headers: {
        'Authorization': `Bearer ${AIRTABLE_PAT}`,
        'Content-Type': 'application/json',
      },
    };

    if (event.body && ['POST', 'PATCH'].includes(event.httpMethod)) {
      fetchOptions.body = event.body;
    }

    const response = await fetch(airtableUrl, fetchOptions);
    const data = response.status === 204 ? null : await response.text();

    return {
      statusCode: response.status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      body: data || '',
    };
  } catch (error) {
    console.error('[AceDatProxy] Request failed:', error.message);
    return {
      statusCode: 502,
      headers: corsHeaders,
      body: JSON.stringify({ error: 'Proxy request failed. Please try again.' }),
    };
  }
}
