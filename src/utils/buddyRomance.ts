import axios from "axios";
import type { IBuddyForm } from "../contexts/AppContext";

// Curated romances only, not inferred from keywords. Crosswalk verified against IMDb/TVmaze and Wikidata.
// Sources of editorial review: Netflix Tudum (Heartstopper, One Day), BFI (Normal People),
// Netflix's Korean Romantic TV Comedies, TVmaze (Plan Cœur), and Prime Video (Maxton Hall).
export const romanceEditorial = [
  { id: 89905, imdb: "tt9059760", name: "Normal People" },
  { id: 124834, imdb: "tt10638036", name: "Heartstopper" },
  { id: 94796, imdb: "tt10850932", name: "Crash Landing on You" },
  { id: 154825, imdb: "tt14819828", name: "Business Proposal" },
  { id: 83412, imdb: "tt9170638", name: "Plan Cœur" },
  { id: 240667, imdb: "tt16283804", name: "One Day" },
  { id: 250670, imdb: "tt27792190", name: "Maxton Hall" },
] as const;

const offerKinds = ["flatrate", "rent", "buy", "free", "ads"] as const;
type Show = {
  id: number;
  name: string;
  external_ids?: { imdb_id?: string | null };
  original_language?: string;
  adult?: boolean;
  first_air_date?: string;
  episode_run_time?: number[];
  seasons?: { season_number?: number }[];
  genres?: { id: number }[];
  popularity?: number;
  poster_path?: string | null;
  "watch/providers"?: { results?: Record<string, Partial<Record<typeof offerKinds[number], { provider_id: number }[]>>> };
};

export async function fetchEditorialRomances(apiKey: string, language: string, signal: AbortSignal): Promise<Show[]> {
  const found: Show[] = [];
  for (let cursor = 0; cursor < romanceEditorial.length; cursor += 3) {
    if (signal.aborted) throw new Error("Romance search cancelled");
    const rows = await Promise.all(romanceEditorial.slice(cursor, cursor + 3).map(async entry => {
      const { data } = await axios.get<Show>("https://api.themoviedb.org/3/tv/" + entry.id, {
        signal, timeout: 8000, params: { api_key: apiKey, language, append_to_response: "external_ids,watch/providers" },
      });
      if (data?.id !== entry.id || data.external_ids?.imdb_id !== entry.imdb ||
          typeof data.name !== "string" || !data.name.trim()) {
        throw new Error("Unverified romance catalogue identity");
      }
      return data;
    }));
    found.push(...rows);
  }
  return found;
}

const validRuntimes = (values: unknown): number[] =>
  Array.isArray(values) ? values.filter((n): n is number => Number.isInteger(n) && n > 0) : [];

export type RomanceRuntimeCache = Map<number, number[]>;

// Resolve only the titles still eligible after language, date, genre and country filtering.
export async function resolveRomanceRuntimes(
  shows: Show[], form: IBuddyForm, apiKey: string, signal: AbortSignal, cache: RomanceRuntimeCache,
): Promise<Show[]> {
  if (form.runtime.start === null && form.runtime.end === null) return shows;
  const { results } = matchEditorialRomances(shows, {
    ...form, runtime: { start: null, end: null },
  }, 1, romanceEditorial.length);
  const resolved = new Map<number, number[]>();
  for (const show of results) {
    if (signal.aborted) throw new Error("Romance search cancelled");
    if (validRuntimes(show.episode_run_time).length) continue;
    const cached = cache.get(show.id);
    if (cached) {
      resolved.set(show.id, cached);
      continue;
    }
    const seasons = Array.isArray(show.seasons)
      ? Array.from(new Set(show.seasons.flatMap(season =>
        typeof season?.season_number === "number" && Number.isInteger(season.season_number) &&
        season.season_number > 0 ? [season.season_number] : []))).sort((a, b) => a - b)
      : [];
    // Don't silently use a partial set of seasons.
    if (!seasons.length || seasons.length > 8) continue;
    const durations: number[] = [];
    let complete = true;
    for (let cursor = 0; cursor < seasons.length; cursor += 3) {
      const batch = await Promise.all(seasons.slice(cursor, cursor + 3).map(async season => {
        try {
          const { data } = await axios.get<{
            season_number?: number;
            episodes?: { season_number?: number; episode_number?: number; runtime?: number }[];
          }>(`https://api.themoviedb.org/3/tv/${show.id}/season/${season}`, {
            signal, timeout: 3500, params: { api_key: apiKey },
          });
          if (data?.season_number !== season || !Array.isArray(data.episodes)) return null;
          return validRuntimes(data.episodes.flatMap(episode =>
            episode?.season_number === season && Number.isInteger(episode.episode_number) &&
            (episode.episode_number ?? 0) > 0 ? [episode.runtime] : []));
        } catch {
          return null;
        }
      }));
      if (signal.aborted) throw new Error("Romance search cancelled");
      if (batch.some(runtimes => runtimes === null)) {
        complete = false;
        break;
      }
      for (const runtimes of batch) if (runtimes) durations.push(...runtimes);
    }
    if (complete) {
      const unique = Array.from(new Set(durations)).sort((a, b) => a - b);
      cache.set(show.id, unique);
      resolved.set(show.id, unique);
    }
  }
  return shows.map(show => resolved.has(show.id)
    ? { ...show, episode_run_time: resolved.get(show.id) } : show);
}

export function matchEditorialRomances(shows: Show[], form: IBuddyForm, page = 1, pageSize = 20) {
  const candidates = new Map<number, string>(romanceEditorial.map(row => [row.id, row.imdb]));
  const missingDuration = new Set<number>();
  const matches = shows.filter(show => {
    const expected = candidates.get(show.id);
    if (!expected || expected !== show.external_ids?.imdb_id || show.adult === true) return false;
    if (form.languages.length && !form.languages.includes(show.original_language ?? "")) return false;
    if (form.genre.length && (!Array.isArray(show.genres) ||
        !show.genres.some(genre => form.genre.includes(genre?.id)))) return false;
    const { start, end } = form.period;
    const date = show.first_air_date ?? "";
    if ((start || end) && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || (start && date < start) || (end && date > end))) return false;
    if (form.watchProvider.length) {
      const results = show["watch/providers"]?.results;
      if (!results || typeof results !== "object" || Array.isArray(results)) {
        throw new Error("Missing romance availability");
      }
      const country = results[form.userLocation];
      if (!offerKinds.some(kind => {
        const offers = country?.[kind];
        return Array.isArray(offers) && offers.some(offer => form.watchProvider.includes(offer?.provider_id));
      })) return false;
    }
    const { start: minimum, end: maximum } = form.runtime;
    if (minimum !== null || maximum !== null) {
      const known = validRuntimes(show.episode_run_time);
      if (known.length === 0) {
        missingDuration.add(show.id);
        return false;
      }
      if (!known.some(n => (minimum === null || n >= minimum) && (maximum === null || n <= maximum))) return false;
    }
    return true;
  });
  const distinct = Array.from(new Map(matches.map(show => [show.id, show])).values());
  distinct.sort((a, b) => (b.popularity ?? 0) - (a.popularity ?? 0) || a.id - b.id);
  return {
    results: distinct.slice((page - 1) * pageSize, page * pageSize),
    total_pages: Math.ceil(distinct.length / pageSize),
    total_results: distinct.length,
    unknownRuntimeCount: missingDuration.size,
  };
}
