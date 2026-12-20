const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

let backendUnavailable = false;
const backendListeners = new Set<(unavailable: boolean) => void>();

function setBackendUnavailable(next: boolean): void {
  if (backendUnavailable === next) return;
  backendUnavailable = next;
  for (const listener of backendListeners) {
    listener(next);
  }
}

export function isSharedBackendUnavailable(): boolean {
  return backendUnavailable;
}

export function subscribeBackendStatus(listener: (unavailable: boolean) => void): () => void {
  backendListeners.add(listener);
  return () => {
    backendListeners.delete(listener);
  };
}

export function resolveApiUrl(input: string): string {
  if (API_BASE && (input.startsWith('/api/') || input.startsWith('/uploads/'))) {
    return `${API_BASE}${input}`;
  }
  return input;
}

/**
 * Shared marketplace API client.
 * Always connects to the shared backend database so every registered user and
 * every published vehicle listing is immediately visible across all devices.
 * Never silently falls back to browser-only localStorage.
 */
export async function apiFetch(input: string, init?: RequestInit): Promise<Response> {
  const url = resolveApiUrl(input);

  const res = await fetch(url, init);
  const contentType = res.headers.get('content-type') || '';

  if (contentType.includes('application/json')) {
    setBackendUnavailable(false);
    return res;
  }

  // Static frontend host with no backend attached (e.g., 404/405 or SPA index.html rewrite for /api/*)
  if (
    input.startsWith('/api/') &&
    (res.status === 404 || res.status === 405 || contentType.includes('text/html'))
  ) {
    setBackendUnavailable(true);
    return new Response(
      JSON.stringify({
        error: 'Shared marketplace server is not reachable on this host.',
        code: 'BACKEND_UNAVAILABLE',
      }),
      {
        status: 503,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }

  return res;
}
