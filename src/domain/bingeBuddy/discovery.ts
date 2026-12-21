/** Only the fields used for recommendation cards and ordering cross the boundary. */
export type DiscoveryTitle = {
  id: number;
  original_language?: string;
  popularity?: number;
  poster_path?: string | null;
  title?: string | null;
  name?: string | null;
  original_title?: string | null;
  original_name?: string | null;
};
export type DiscoveryPage = { results: DiscoveryTitle[]; total_pages: number; total_results: number };

const PAGE_SIZE = 20;
export const MAX_DISCOVERY_PAGES = 500;

type RecordValue = Record<string, unknown>;
export const isRecord = (value: unknown): value is RecordValue =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const nonNegativeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
const positiveInteger = (value: unknown): value is number =>
  nonNegativeInteger(value) && value > 0;
const optionalText = (value: unknown): string | null | undefined =>
  typeof value === "string" || value === null ? value : undefined;

export function readDiscoveryPage(data: unknown, language?: string): DiscoveryPage {
  if (!isRecord(data) || !Array.isArray(data.results) ||
      !nonNegativeInteger(data.total_pages) || !nonNegativeInteger(data.total_results)) {
    throw new Error("Unexpected recommendation response");
  }
  const results = data.results.map((item: unknown): DiscoveryTitle => {
    if (!isRecord(item) || !positiveInteger(item.id) ||
        (language && item.original_language !== language)) {
      throw new Error("Unexpected recommendation response");
    }
    const title: DiscoveryTitle = { id: item.id };
    if (typeof item.original_language === "string") title.original_language = item.original_language;
    if (typeof item.popularity === "number" && Number.isFinite(item.popularity)) {
      title.popularity = item.popularity;
    }
    // A missing/unusable poster or title falls back to the existing card defaults.
    for (const key of ["poster_path", "title", "name", "original_title", "original_name"] as const) {
      const value = optionalText(item[key]);
      if (value !== undefined) title[key] = value;
    }
    return title;
  });
  return { results, total_pages: data.total_pages, total_results: data.total_results };
}

/** Minimal cancellation interface: no DOM, React or Axios requirement. */
export type Cancellation = { readonly aborted: boolean };

type FetchPage = (language: string, page: number) => Promise<DiscoveryPage>;

// TMDB returns separate popularity-ordered lists. Merge the head of each list and
// only advance the streams we consume. Each title has exactly one original language.
export async function mergeLanguagePages(languages: readonly string[], page: number, fetchPage: FetchPage, signal?: Cancellation): Promise<DiscoveryPage> {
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
    if (!item) throw new Error("Unexpected discovery stream state");
    if (seen.has(item.id)) continue;
    if (seen.size >= skip) results.push(item);
    seen.add(item.id);
  }
  const total = sources.reduce((sum, source) => sum + source.total, 0);
  return { results, total_pages: Math.min(MAX_DISCOVERY_PAGES, Math.ceil(total / PAGE_SIZE)), total_results: total };
}
