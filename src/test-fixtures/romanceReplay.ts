// A user-provided TMDB snapshot, for local tests only; never bundled or deployed as live availability.
import snapshot from "./tmdb-romance-fr-20261217.json";
export const romanceReplay = snapshot.map(row => ({
  id: row.id, name: row.nom, external_ids: { imdb_id: row.imdb }, original_language: row.langue,
  first_air_date: row.debut, genres: row.genres.map(id => ({ id })), episode_run_time: row.durees,
  "watch/providers": { results: { FR: {
    flatrate: row.offresFR.flatrate.map(provider_id => ({provider_id})),
    rent: row.offresFR.rent.map(provider_id => ({provider_id})),
    buy: row.offresFR.buy.map(provider_id => ({provider_id})),
    free: row.offresFR.free.map(provider_id => ({provider_id})),
    ads: row.offresFR.ads.map(provider_id => ({provider_id})),
  } } },
}));
