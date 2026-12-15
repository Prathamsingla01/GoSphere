/**
 * Checks whether a travel record's city name or airport/station code matches
 * the user's search text (case-insensitive, supports formats like "Delhi (DEL)").
 */
export function matchesPlaceQuery(placeName, query, placeCode = '') {
  const cleanQuery = (query || '').trim().toLowerCase();
  if (!cleanQuery) return true;

  const cleanName = (placeName || '').trim().toLowerCase();
  const cleanCode = (placeCode || '').trim().toLowerCase();

  if (cleanName === cleanQuery || (cleanCode && cleanCode === cleanQuery)) {
    return true;
  }

  if (cleanName && cleanQuery.includes(cleanName)) {
    return true;
  }

  if (cleanCode && cleanQuery.includes(`(${cleanCode})`)) {
    return true;
  }

  return cleanName.includes(cleanQuery);
}
