import { handleLocalFallbackApi } from './localFallbackApi';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

function resolveUrl(input: string): string {
  if (API_BASE && input.startsWith('/api/')) {
    return `${API_BASE}${input}`;
  }
  return input;
}

/**
 * Resilient API client:
 * 1. Tries the real Express/SQLite server endpoint first.
 * 2. If the backend is unavailable (e.g. static Vercel deployment returning 404 HTML,
 *    network failure, or non-JSON response), transparently falls back to browser storage
 *    seeded with all 6 categories, brands, models, specs, and 35 demo vehicles.
 */
export async function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  const url = resolveUrl(input);
  try {
    const res = await fetch(url, init);
    const contentType = res.headers.get('content-type') || '';
    // Real Express API routes always respond with application/json
    if (contentType.includes('application/json')) {
      return res;
    }
    // Static hosts (e.g. Vercel without backend) return HTML or empty 404/405 for /api/*
    if (res.status === 404 || res.status === 405 || res.status >= 500 || !contentType.includes('application/json')) {
      return await handleLocalFallbackApi(input, init);
    }
    return res;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    return await handleLocalFallbackApi(input, init);
  }
}
