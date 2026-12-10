import { healthSchema } from '@scorns/shared/health';
import { describe, expect, it } from 'vitest';
import { createApp } from './app';

const app = createApp({ checkDatabase: async () => 'not_configured' });

describe('GET /health', () => {
  it('returns a payload that matches the shared contract', async () => {
    const response = await app.request('/health');
    expect(response.status).toBe(200);
    expect(healthSchema.parse(await response.json()).database).toBe('not_configured');
  });

  it('returns the shared error shape for unknown routes', async () => {
    const response = await app.request('/nope');
    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({ error: { code: 'NOT_FOUND' } });
  });
});
