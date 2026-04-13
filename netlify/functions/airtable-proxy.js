// Netlify Functions v2 - proxies Airtable API requests
// Uses default export (v2 format) with Request/Response API

export default async function handler(req, context) {
  const AIRTABLE_PAT = process.env.AIRTABLE_PAT;
  const AIRTABLE_BASE_ID = process.env.AIRTABLE_BASE_ID;
  const writesAllowed = String(process.env.ALLOW_AIRTABLE_WRITES ?? 'true').toLowerCase() !== 'false';
  const isWriteMethod = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method);

  console.log('[AceDatProxy] ENV check — PAT:', !!AIRTABLE_PAT, 'BASE_ID:', !!AIRTABLE_BASE_ID);

  const noCacheHeaders = {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
  };

  if (!AIRTABLE_PAT || !AIRTABLE_BASE_ID) {
    return new Response(
      JSON.stringify({ error: 'Server not configured v2', hasPat: !!AIRTABLE_PAT, hasBaseId: !!AIRTABLE_BASE_ID }),
      { status: 500, headers: noCacheHeaders }
    );
  }

  if (isWriteMethod && !writesAllowed) {
    return new Response(
      JSON.stringify({
        error: 'Airtable proxy is running in read-only mode. Writes are disabled for this environment.',
        method: req.method,
      }),
      { status: 403, headers: noCacheHeaders }
    );
  }

  if (req.method === 'OPTIONS') {
    return new Response('', { status: 204, headers: noCacheHeaders });
  }

  // Build Airtable URL from the request URL path
  const url = new URL(req.url);
  const path = url.pathname
    .replace('/.netlify/functions/airtable-proxy', '')
    .replace('/api/airtable', '');
  const queryString = url.search || '';
  const airtableUrl = `https://api.airtable.com/v0/${AIRTABLE_BASE_ID}${path}${queryString}`;

  console.log('[AceDatProxy] Proxying:', req.method, path);

  try {
    const fetchOptions = {
      method: req.method,
      headers: {
        'Authorization': `Bearer ${AIRTABLE_PAT}`,
        'Content-Type': 'application/json',
      },
    };

    if (req.body && ['POST', 'PATCH'].includes(req.method)) {
      fetchOptions.body = await req.text();
    }

    const response = await fetch(airtableUrl, fetchOptions);
    const data = response.status === 204 ? '' : await response.text();

    return new Response(data, {
      status: response.status,
      headers: noCacheHeaders,
    });
  } catch (error) {
    console.error('[AceDatProxy] Request failed:', error.message);
    return new Response(
      JSON.stringify({ error: 'Proxy request failed. Please try again.' }),
      { status: 502, headers: noCacheHeaders }
    );
  }
}
