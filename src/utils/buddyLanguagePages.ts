export type DiscoveryTitle = { id: number; original_language?: string; popularity?: number };
export type DiscoveryPage = { results: DiscoveryTitle[]; total_pages: number; total_results: number };

const PAGE_SIZE = 20;
export const MAX_DISCOVERY_PAGES = 500;

export function readDiscoveryPage(data: DiscoveryPage, language?: string): DiscoveryPage {
  if (
    !Array.isArray(data?.results) ||
    data.results.some(item => !item || !Number.isSafeInteger(item.id) ||
      (language && item.original_language !== language)) ||
    !Number.isSafeInteger(data.total_pages) || data.total_pages < 0 ||
    !Number.isSafeInteger(data.total_results) || data.total_results < 0
  ) {
    throw new Error("Unexpected recommendation response");
  }
  return data;
}

type FetchPage = (language: string, page: number) => Promise<DiscoveryPage>;

// TMDB returns separate popularity-ordered lists. Merge the head of each list and
// only advance the streams we consume. Each title has exactly one original language.
export async function mergeLanguagePages(languages: string[], page: number, fetchPage: FetchPage, signal?: AbortSignal): Promise<DiscoveryPage> {
  const sources = await Promise.all(languages.map(async language => {
    const first = await fetchPage(language, 1);
    return {
      language, current: first.results, index: 0, page: 1,
      maxPage: Math.min(first.total_pages, MAX_DISCOVERY_PAGES),
      total: Math.min(first.total_results, MAX_DISCOVERY_PAGES * PAGE_SIZE),
    };
  }));
  const skip = (page - 1) * PAGE_SIZE;
  const seen = new Set<number>();
  const results: DiscoveryTitle[] = [];
  while (results.length < PAGE_SIZE) {
    if (signal?.aborted) throw new Error("Aborted");
    await Promise.all(sources.map(async source => {
      while (source.index >= source.current.length && source.page < source.maxPage) {
        if (signal?.aborted) throw new Error("Aborted");
        const response = await fetchPage(source.language, ++source.page);
        source.maxPage = Math.min(source.maxPage, response.total_pages);
        source.current = response.results;
        source.index = 0;
      }
    }));
    let best: typeof sources[number] | undefined;
    for (const source of sources) {
      const current = source.current[source.index];
      if (!current) continue;
      const bestItem = best?.current[best.index];
      const score = current.popularity ?? 0;
      const bestScore = bestItem?.popularity ?? 0;
      if (!bestItem || score > bestScore || (score === bestScore && current.id < bestItem.id)) best = source;
    }
    if (!best) break;
    const item = best.current[best.index++];
    if (seen.has(item.id)) continue;
    if (seen.size >= skip) results.push(item);
    seen.add(item.id);
  }
  const total = sources.reduce((sum, source) => sum + source.total, 0);
  return { results, total_pages: Math.min(MAX_DISCOVERY_PAGES, Math.ceil(total / PAGE_SIZE)), total_results: total };
}
