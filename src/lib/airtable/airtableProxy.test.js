import { afterEach, describe, expect, it, vi } from 'vitest';
import handler from '../../../netlify/functions/airtable-proxy';

function createRequest(method, path = 'Students', body) {
  return new Request(`http://localhost:8888/.netlify/functions/airtable-proxy/${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
}

describe('airtable-proxy', () => {
  afterEach(() => {
    delete process.env.AIRTABLE_PAT;
    delete process.env.AIRTABLE_BASE_ID;
    delete process.env.ALLOW_AIRTABLE_WRITES;
    vi.restoreAllMocks();
  });

  it('blocks write methods when read-only mode is enabled', async () => {
    process.env.AIRTABLE_PAT = 'pat-test';
    process.env.AIRTABLE_BASE_ID = 'app-test';
    process.env.ALLOW_AIRTABLE_WRITES = 'false';

    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const response = await handler(createRequest('POST', 'Students', { records: [] }));
    const payload = await response.json();

    expect(response.status).toBe(403);
    expect(payload.error).toMatch(/read-only mode/i);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('continues to allow reads in read-only mode', async () => {
    process.env.AIRTABLE_PAT = 'pat-test';
    process.env.AIRTABLE_BASE_ID = 'app-test';
    process.env.ALLOW_AIRTABLE_WRITES = 'false';

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ records: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const response = await handler(createRequest('GET'));
    const payload = await response.json();

    expect(response.status).toBe(200);
    expect(payload).toEqual({ records: [] });
  });

  it('allows writes when ALLOW_AIRTABLE_WRITES is not disabled', async () => {
    process.env.AIRTABLE_PAT = 'pat-test';
    process.env.AIRTABLE_BASE_ID = 'app-test';

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ records: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const response = await handler(createRequest('POST', 'Students', { records: [] }));

    expect(response.status).toBe(200);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });
});
