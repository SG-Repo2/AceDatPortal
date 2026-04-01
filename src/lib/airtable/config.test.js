import { describe, expect, it } from 'vitest';
import { resolveAirtableMode } from './config';

describe('resolveAirtableMode', () => {
  it('disables Airtable in demo mode even when example values are present', () => {
    const mode = resolveAirtableMode({
      portalDataSource: 'demo',
      apiKey: 'patXXXXXXXXXXXXXXXXX',
      baseId: 'appXXXXXXXXXXXXXXX',
      location: { hostname: 'localhost', port: '5173' },
    });

    expect(mode.airtableEnabled).toBe(false);
    expect(mode.clientConfigured).toBe(false);
  });

  it('enables Airtable when real local credentials are provided', () => {
    const mode = resolveAirtableMode({
      portalDataSource: 'airtable',
      apiKey: 'pat123-real-token',
      baseId: 'app123-real-base',
      location: { hostname: 'localhost', port: '5173' },
    });

    expect(mode.airtableEnabled).toBe(true);
    expect(mode.clientConfigured).toBe(true);
  });

  it('enables Airtable through the Netlify proxy on localhost:8888', () => {
    const mode = resolveAirtableMode({
      portalDataSource: 'airtable',
      apiKey: '',
      baseId: '',
      location: { hostname: 'localhost', port: '8888' },
    });

    expect(mode.airtableEnabled).toBe(true);
    expect(mode.proxyConfigured).toBe(true);
  });
});
