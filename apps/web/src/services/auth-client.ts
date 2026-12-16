import { phoneNumberClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

// No base URL: requests go to /api/auth on this website, which forwards them to the API.
export const authClient = createAuthClient({ plugins: [phoneNumberClient()] });
