const API_BASE_URL = 'http://localhost:3001';

/**
 * Fetches JSON data from a GoSphere API endpoint with HTTP error handling
 * and optional AbortController signal support.
 */
async function fetchFromApi(endpoint, signal) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, { signal });

  if (!response.ok) {
    throw new Error(
      `API request failed (${response.status}${response.statusText ? `: ${response.statusText}` : ''}).`
    );
  }

  return response.json();
}

/**
 * Fetches all train records from the JSON Server /trains endpoint.
 */
export async function fetchTrains(signal) {
  return fetchFromApi('/trains', signal);
}

/**
 * Fetches all flight records from the JSON Server /flights endpoint.
 */
export async function fetchFlights(signal) {
  return fetchFromApi('/flights', signal);
}

/**
 * Fetches all bus records from the JSON Server /buses endpoint.
 */
export async function fetchBuses(signal) {
  return fetchFromApi('/buses', signal);
}
