const mediaSources = {movie:"tmdb",show:"tmdb",youtube:"youtube",podcast:"apple-podcasts"} as const;
export type ListMediaType = keyof typeof mediaSources;
export const listMediaScope = <T extends ListMediaType>(type: T) => ({type,source:mediaSources[type]});
