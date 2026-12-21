import { isRecord } from "../bingeBuddy/discovery";
import type { MediaKind } from "../bingeBuddy/models";

export type DetailGenre = { id: number; name: string };
type BaseDetails = {
  id: number; label: string; originalLabel: string; poster_path: string | null;
  overview: string; genres: DetailGenre[];
};
export type MovieDetail = BaseDetails & {
  kind: "movie"; releaseDate: string; runtime: number | null; productionCountry: string | null;
};
export type ShowDetail = BaseDetails & {
  kind: "tv"; firstAirDate: string; episodeRuntime: number | null;
  numberOfEpisodes: number | null; numberOfSeasons: number | null;
};
export type MediaDetail = MovieDetail | ShowDetail;
export type CastMember = {
  id: number; name: string; department: string; character: string; profilePath: string | null;
};
export type SimilarTitle = { id: number; label: string; posterPath: string | null; backdropPath: string | null };
const text = (value: unknown) => typeof value === "string" ? value : "";
const optionalText = (value: unknown): string | null => typeof value === "string" ? value : null;
const numberOrNull = (value: unknown) => typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
const validId = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0;
export const validTitleId = (id: string | undefined): id is string =>
  typeof id === "string" && /^[1-9][0-9]*$/.test(id) && Number.isSafeInteger(Number(id));

function genres(value: unknown): DetailGenre[] {
  return Array.isArray(value) ? value.flatMap((genre: unknown) =>
    isRecord(genre) && validId(genre.id) && typeof genre.name === "string" ? [{ id: genre.id, name: genre.name }] : []
  ) : [];
}
export function readMediaDetail(kind: MediaKind, expectedId: string, value: unknown): MediaDetail {
  if (!isRecord(value) || !validId(value.id) || value.id !== Number(expectedId)) {
    throw new Error("Unexpected media identity");
  }
  const base = {
    id: value.id,
    label: kind === "movie" ? text(value.title) : text(value.name),
    originalLabel: kind === "movie" ? text(value.original_title) : text(value.original_name),
    poster_path: optionalText(value.poster_path),
    overview: text(value.overview),
    genres: genres(value.genres),
  };
  if (!base.label.trim()) throw new Error("Missing media title");
  if (kind === "movie") {
    const country = Array.isArray(value.production_countries) ? value.production_countries[0] : undefined;
    return {
      ...base, kind, releaseDate: text(value.release_date), runtime: numberOrNull(value.runtime),
      productionCountry: isRecord(country) ? optionalText(country.name) : null,
    };
  }
  return {
    ...base, kind, firstAirDate: text(value.first_air_date),
    episodeRuntime: Array.isArray(value.episode_run_time) ? numberOrNull(value.episode_run_time[0]) : null,
    numberOfEpisodes: numberOrNull(value.number_of_episodes), numberOfSeasons: numberOrNull(value.number_of_seasons),
  };
}
export function readCast(value: unknown): CastMember[] {
  if (!isRecord(value) || !Array.isArray(value.cast)) throw new Error("Unexpected cast response");
  return value.cast.flatMap((item: unknown) =>
    isRecord(item) && validId(item.id) && typeof item.name === "string"
      ? [{ id: item.id, name: item.name, department: text(item.known_for_department),
        character: text(item.character), profilePath: optionalText(item.profile_path) }] : []
  );
}
export function readSimilar(value: unknown): SimilarTitle[] {
  if (!isRecord(value) || !Array.isArray(value.results)) throw new Error("Unexpected similar response");
  return value.results.flatMap((item: unknown) => isRecord(item) && validId(item.id)
    ? [{ id: item.id, label: text(item.title) || text(item.name) || text(item.original_title) || text(item.original_name), posterPath: optionalText(item.poster_path), backdropPath: optionalText(item.backdrop_path) }] : []);
}
export function mediaDetailPath(kind: MediaKind, id: number | string): string {
  return kind === "movie" ? "/movieDetails/" + id : "/tvDetails/" + id;
}
