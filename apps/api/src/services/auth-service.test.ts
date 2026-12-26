import { randomBytes } from 'node:crypto';
import { memoryAdapter } from 'better-auth/adapters/memory';
import { describe, expect, it } from 'vitest';
import { createCurrentUser } from '../middleware/current-user';
import { createAuth } from './auth-service';

const site = 'http://localhost:3000';
const password = randomBytes(12).toString('hex');

// The real library with an in-memory database, so no Neon connection is needed.
const auth = createAuth({
  database: memoryAdapter({ user: [], session: [], account: [], verification: [] }),
  secret: randomBytes(32).toString('hex'),
  baseURL: site,
});
const currentUser = createCurrentUser(auth);

const post = (path: string, body: unknown) =>
  auth.handler(
    new Request(`${site}/api/auth${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: site },
      body: JSON.stringify(body),
    }),
  );

describe('accounts', () => {
  it('refuses public sign-up with a password', async () => {
    const response = await post('/sign-up/email', { email: 'x@scorns.local', password, name: 'X' });
    expect(response.status).toBe(400);
  });

  it('signs a staff member in and reads the role from the session cookie', async () => {
    await auth.api.createUser({
      body: { email: 'admin@scorns.local', password, name: 'Admin', role: 'ADMIN' },
    });

    const response = await post('/sign-in/email', { email: 'admin@scorns.local', password });
    expect(response.status).toBe(200);
    const cookie = response.headers
      .getSetCookie()
      .map((line) => line.split(';')[0])
      .join('; ');
    expect(response.headers.getSetCookie().join()).toMatch(/HttpOnly.*SameSite=Lax/i);

    const me = await currentUser(new Headers({ cookie }));
    expect(me).toMatchObject({ email: 'admin@scorns.local', role: 'ADMIN', branchId: null });
  });

  it('gives new accounts the customer role', async () => {
    const { user } = await auth.api.createUser({
      body: { email: 'guest@scorns.local', password, name: 'Guest' },
    });
    expect(user.role).toBe('CUSTOMER');
  });

  it('knows nobody without a session', async () => {
    expect(await currentUser(new Headers())).toBeNull();
  });
});

describe('account management routes', () => {
  it('are closed over HTTP, even to a signed-in admin', async () => {
    await auth.api.createUser({
      body: { email: 'boss@scorns.local', password, name: 'Boss', role: 'ADMIN' },
    });
    const signedIn = await post('/sign-in/email', { email: 'boss@scorns.local', password });
    const cookie = signedIn.headers
      .getSetCookie()
      .map((line) => line.split(';')[0])
      .join('; ');
    for (const route of ['set-role', 'ban-user', 'create-user', 'remove-user']) {
      const response = await auth.handler(
        new Request(`${site}/api/auth/admin/${route}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', origin: site, cookie },
          body: JSON.stringify({ userId: 'x', role: 'BAKER' }),
        }),
      );
      expect(response.status, route).toBe(404);
    }
  });
});
