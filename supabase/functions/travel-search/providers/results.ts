import type { ResultService, TravelSearchResult } from './types.ts';

export function dedupeResults<T extends TravelSearchResult<ResultService>>(results: T[]) {
  const seen = new Set<string>();

  return results.filter((result) => {
    const key = [
      result.provider,
      result.service,
      result.id,
      result.deeplink || '',
    ].join('|');

    if (seen.has(key)) return false;

    seen.add(key);
    return true;
  });
}
