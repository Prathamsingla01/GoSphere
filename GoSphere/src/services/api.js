const DEFAULT_LOCAL_API_URL = 'http://localhost:3001';

/**
 * Resolves the request URL for a travel collection ('trains', 'flights', or 'buses').
 * 1. If VITE_API_BASE_URL is set, requests `${baseUrl}/${resource}`.
 * 2. In production without VITE_API_BASE_URL, falls back to `/data/${resource}.json`.
 * 3. In local development without VITE_API_BASE_URL, defaults to `http://localhost:3001/${resource}`.
 */
export function resolveApiUrl(resource, env = import.meta.env) {
  const configuredBaseUrl = env?.VITE_API_BASE_URL?.trim();

  if (configuredBaseUrl) {
    const cleanBaseUrl = configuredBaseUrl.replace(/\/+$/, '');
    return `${cleanBaseUrl}/${resource}`;
  }

  if (env?.PROD) {
    return `/data/${resource}.json`;
  }

  return `${DEFAULT_LOCAL_API_URL}/${resource}`;
}

/**
 * Fetches JSON data from a GoSphere data source with HTTP error handling
 * and optional AbortController signal support.
 */
async function fetchFromApi(resource, signal) {
  const url = resolveApiUrl(resource);
  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error(
      `API request failed (${response.status}${response.statusText ? `: ${response.statusText}` : ''}).`
    );
  }

  return response.json();
}

/**
 * Fetches all sample train records from JSON Server or static fallback JSON.
 */
export async function fetchTrains(signal) {
  return fetchFromApi('trains', signal);
}

/**
 * Fetches all sample flight records from JSON Server or static fallback JSON.
 */
export async function fetchFlights(signal) {
  return fetchFromApi('flights', signal);
}

/**
 * Fetches all sample bus records from JSON Server or static fallback JSON.
 */
export async function fetchBuses(signal) {
  return fetchFromApi('buses', signal);
}
