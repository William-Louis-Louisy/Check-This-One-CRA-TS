import { listMediaScope } from "./listMediaIdentity";
test("la recherche côté fiche sépare film et série TMDB", () => {
  expect(listMediaScope("movie")).toEqual({source:"tmdb",type:"movie"});
  expect(listMediaScope("show")).toEqual({source:"tmdb",type:"show"});
});
test("les vidéos et podcasts gardent leur source respective", () => {
  expect(listMediaScope("youtube")).toEqual({source:"youtube",type:"youtube"});
  expect(listMediaScope("podcast")).toEqual({source:"apple-podcasts",type:"podcast"});
});
