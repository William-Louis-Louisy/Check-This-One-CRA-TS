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
    ids.includes(provider.provider_id) || featuredNames[index].test(provider.provider_name.trim()));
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
