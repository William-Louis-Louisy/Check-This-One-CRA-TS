import { BuddyForm, CatalogueLocale, MediaKind, isMediaKind } from "./models";
import { TV_ROMANCE_KEYWORDS } from "./romance";
import {
  Cancellation, DiscoveryPage, MAX_DISCOVERY_PAGES, mergeLanguagePages, readDiscoveryPage,
} from "./discovery";

/** Exact TMDB Discover query fields. Deliberately excludes all credentials. */
export type DiscoveryFilters = {
  language: CatalogueLocale;
  with_keywords?: string;
  with_genres?: string;
  with_watch_providers?: string;
  "primary_release_date.gte"?: string;
  "primary_release_date.lte"?: string;
  "first_air_date.gte"?: string;
  "first_air_date.lte"?: string;
  "with_runtime.gte"?: number;
  "with_runtime.lte"?: number;
  watch_region: string;
  sort_by: "popularity.desc";
  include_null_first_air_dates?: boolean;
};
export type DiscoveryPlan = {
  readonly kind: MediaKind;
  readonly filters: Readonly<DiscoveryFilters>;
  readonly originalLanguages: readonly string[];
};
export type DiscoveryRequest = {
  readonly path: `/3/discover/${MediaKind}`;
  readonly params: Readonly<DiscoveryFilters & { with_original_language?: string; page: number }>;
};

export function buildDiscoveryPlan(form: BuddyForm, locale: CatalogueLocale): DiscoveryPlan {
  if (!isMediaKind(form.type)) throw new Error("Missing recommendation configuration");
  const kind = form.type;
  const dates: Pick<DiscoveryFilters,
    "primary_release_date.gte" | "primary_release_date.lte" | "first_air_date.gte" | "first_air_date.lte"> =
    kind === "movie"
      ? { "primary_release_date.gte": form.period.start || undefined, "primary_release_date.lte": form.period.end || undefined }
      : { "first_air_date.gte": form.period.start || undefined, "first_air_date.lte": form.period.end || undefined };
  const filters: DiscoveryFilters = {
    language: locale,
    with_keywords: kind === "tv" && form.romanceSelection ? TV_ROMANCE_KEYWORDS : undefined,
    with_genres: form.genre.join("|") || undefined,
    with_watch_providers: form.watchProvider.join("|") || undefined,
    ...dates,
    "with_runtime.gte": form.runtime.start ?? undefined,
    "with_runtime.lte": form.runtime.end ?? undefined,
    watch_region: form.userLocation,
    sort_by: "popularity.desc",
    include_null_first_air_dates: kind === "tv" ? !form.period.start : undefined,
  };
  return Object.freeze({
    kind,
    filters: Object.freeze(filters),
    originalLanguages: Object.freeze(Array.from(new Set(form.languages)).sort()),
  });
}

export function discoveryPlanKey(plan: DiscoveryPlan): string {
  return JSON.stringify([plan.kind, plan.filters, plan.originalLanguages]);
}

export function discoveryRequest(plan: DiscoveryPlan, language: string, page: number): DiscoveryRequest {
  if (!Number.isSafeInteger(page) || page < 1 || page > MAX_DISCOVERY_PAGES) {
    throw new Error("Invalid recommendation page");
  }
  return {
    path: `/3/discover/${plan.kind}`,
    params: { ...plan.filters, with_original_language: language || undefined, page },
  };
}

export type DiscoveryTransport = (request: DiscoveryRequest) => Promise<unknown>;
export type DiscoverySession = {
  loadPage: (page: number, transport: DiscoveryTransport, signal?: Cancellation) => Promise<DiscoveryPage>;
};

/**
 * Independent session per search. The caller supplies HTTP transport and its
 * credentials. Multi-language streams share their checked page cache only
 * within this search; a single-language page still loads as before.
 */
export function createDiscoverySession(plan: DiscoveryPlan): DiscoverySession {
  const pages = new Map<string, DiscoveryPage>();
  const multi = plan.originalLanguages.length > 1;
  return {
    async loadPage(page, transport, signal) {
      if (!Number.isSafeInteger(page) || page < 1 || page > MAX_DISCOVERY_PAGES) {
        throw new Error("Invalid recommendation page");
      }
      const fetchPage = async (language: string, pageToLoad: number) => {
        if (signal?.aborted) throw new Error("Aborted");
        const key = language + ":" + pageToLoad;
        const cached = pages.get(key);
        if (cached) return cached;
        const data = await transport(discoveryRequest(plan, language, pageToLoad));
        if (signal?.aborted) throw new Error("Aborted");
        const checked = readDiscoveryPage(data, multi ? language : undefined);
        if (multi) pages.set(key, checked);
        return checked;
      };
      return multi
        ? mergeLanguagePages(plan.originalLanguages, page, fetchPage, signal)
        : fetchPage(plan.originalLanguages[0] ?? "", page);
    },
  };
}
