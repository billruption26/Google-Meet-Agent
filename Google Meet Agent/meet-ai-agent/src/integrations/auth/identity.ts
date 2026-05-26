import { STORAGE_KEYS } from '@/shared/constants';

export class AuthNotConfiguredError extends Error {
  constructor() {
    super('OAuth client ID not configured');
    this.name = 'AuthNotConfiguredError';
  }
}

let cachedToken: string | null = null;

export async function getAuthToken(interactive = false): Promise<string> {
  // Detect the build-time placeholder — no point trying the OAuth flow
  const manifest = chrome.runtime.getManifest() as { oauth2?: { client_id?: string } };
  if (!manifest.oauth2?.client_id || manifest.oauth2.client_id === '__OAUTH_CLIENT_ID__') {
    throw new AuthNotConfiguredError();
  }
  if (cachedToken) return cachedToken;

  const stored = await chrome.storage.session.get(STORAGE_KEYS.AUTH_TOKEN);
  if (stored[STORAGE_KEYS.AUTH_TOKEN]) {
    cachedToken = stored[STORAGE_KEYS.AUTH_TOKEN] as string;
    return cachedToken;
  }

  return new Promise((resolve, reject) => {
    chrome.identity.getAuthToken({ interactive }, async (token) => {
      if (chrome.runtime.lastError || !token) {
        reject(new Error(chrome.runtime.lastError?.message ?? 'Auth failed'));
        return;
      }
      cachedToken = token;
      await chrome.storage.session.set({ [STORAGE_KEYS.AUTH_TOKEN]: token });
      resolve(token);
    });
  });
}

export async function clearAuthToken(): Promise<void> {
  if (cachedToken) {
    await new Promise<void>((resolve) =>
      chrome.identity.removeCachedAuthToken({ token: cachedToken! }, resolve)
    );
    cachedToken = null;
  }
  await chrome.storage.session.remove(STORAGE_KEYS.AUTH_TOKEN);
}

export async function authorizedFetch(
  url: string,
  init: RequestInit = {},
  retry = true
): Promise<Response> {
  const token = await getAuthToken(true);
  const response = await fetch(url, {
    ...init,
    headers: {
      ...init.headers,
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  });

  if (response.status === 401 && retry) {
    // Token expired — clear and retry once
    await clearAuthToken();
    return authorizedFetch(url, init, false);
  }

  return response;
}
