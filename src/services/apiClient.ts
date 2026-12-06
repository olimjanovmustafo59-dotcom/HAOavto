import { handleLocalFallbackApi } from './localFallbackApi';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

function resolveUrl(input: string): string {
  if (API_BASE && input.startsWith('/api/')) {
    return `${API_BASE}${input}`;
  }
  return input;
}

/**
 * Shared server API client:
 * Always sends requests to the shared Express/SQLite server so every account,
 * uploaded photo, and published listing is visible across all users and devices.
 * Static read-only GET fallback is used only when hosted without any backend server (404/405 non-JSON).
 */
export async function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  const url = resolveUrl(input);
  const method = (init?.method || 'GET').toUpperCase();

  try {
    const res = await fetch(url, init);
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json') || method !== 'GET') {
      return res;
    }
    if ((res.status === 404 || res.status === 405) && !contentType.includes('application/json')) {
      return await handleLocalFallbackApi(input, init);
    }
    return res;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    if (method === 'GET') {
      return await handleLocalFallbackApi(input, init);
    }
    throw err;
  }
}
