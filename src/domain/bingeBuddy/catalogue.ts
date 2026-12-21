import { isRecord } from "./discovery";

export interface BuddyProvider {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
  display_priority?: number;
}

const featuredIds = [[8], [337], [119], [1899, 384], [531]];
const featuredNames = [/^netflix$/i, /^disney\+$/i, /^(amazon )?prime video$/i,
  /^(hbo max|max)$/i, /^paramount\+$/i];

const rank = (provider: BuddyProvider) => {
  const featured = featuredIds.findIndex((ids, index) =>
    ids.includes(provider.provider_id) || featuredNames[index]?.test(provider.provider_name.trim()) === true);
  return featured < 0 ? featuredIds.length : featured;
};

export function sortBuddyProviders(providers: BuddyProvider[], locale: string) {
  const priority = (provider: BuddyProvider) =>
    provider.display_priority ?? Number.MAX_SAFE_INTEGER;
  return [...providers].sort((a, b) =>
    rank(a) - rank(b) ||
    priority(a) - priority(b) ||
    a.provider_name.localeCompare(b.provider_name, locale) ||
    a.provider_id - b.provider_id);
}

export type BuddyGenre = { id: number; name: string };
const validId = (value: unknown): value is number =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0;

export function readBuddyProviders(data: unknown): BuddyProvider[] {
  if (!isRecord(data) || !Array.isArray(data.results)) throw new Error("Unexpected provider response");
  return data.results.map((item: unknown) => {
    if (!isRecord(item) || !validId(item.provider_id) || typeof item.provider_name !== "string") {
      throw new Error("Unexpected provider response");
    }
    const result: BuddyProvider = {
      provider_id: item.provider_id,
      provider_name: item.provider_name,
      logo_path: typeof item.logo_path === "string" ? item.logo_path : null,
    };
    if (typeof item.display_priority === "number" && Number.isFinite(item.display_priority)) {
      result.display_priority = item.display_priority;
    }
    return result;
  });
}

export function readBuddyGenres(data: unknown): BuddyGenre[] {
  if (!isRecord(data) || !Array.isArray(data.genres)) throw new Error("Unexpected genre response");
  return data.genres.map((item: unknown) => {
    if (!isRecord(item) || !validId(item.id) || typeof item.name !== "string") {
      throw new Error("Unexpected genre response");
    }
    return { id: item.id, name: item.name };
  });
}
