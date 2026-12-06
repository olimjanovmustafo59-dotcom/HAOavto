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
 * Always uses the shared Express/SQLite server when available so accounts,
 * uploaded photos, and published listings are shared across all users and devices.
 * Only falls back to localFallbackApi when deployed on a static host without a backend (non-JSON 404/405).
 */
export async function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  const url = resolveUrl(input);

  try {
    const res = await fetch(url, init);
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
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
    throw err;
  }
}
