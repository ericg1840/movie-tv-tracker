import { createClient } from '@neon/neon-js';

const authUrl = import.meta.env.VITE_NEON_AUTH_URL;
const dataApiUrl = import.meta.env.VITE_NEON_DATA_API_URL;

if (!authUrl || !dataApiUrl) {
  throw new Error(
    'Missing VITE_NEON_AUTH_URL or VITE_NEON_DATA_API_URL. Copy .env.example to .env and fill them in.',
  );
}

// There's no login: the Data API still wants a token, so the client fetches a
// short-lived anonymous one by itself.
export const db = createClient({
  auth: { url: authUrl, allowAnonymous: true },
  dataApi: { url: dataApiUrl },
});
