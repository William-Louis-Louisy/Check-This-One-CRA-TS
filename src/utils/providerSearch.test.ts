import { providerItems, providerSearchUrl } from "./providerSearch";

const tmdb = "https://api.themoviedb.org/3/search/movie";
const google = "https://www.googleapis.com/youtube/v3/search?part=snippet";

test("encodes search without letting it change request parameters", () => {
  const url = new URL(providerSearchUrl(tmdb, "api.themoviedb.org", "dummy", "api_key", {
    query: "Alien & Blade Runner",
  }));
  expect(url.searchParams.get("query")).toBe("Alien & Blade Runner");
  expect(url.searchParams.get("api_key")).toBe("dummy");
});

test("retains pre-existing provider parameters", () => {
  const url = new URL(providerSearchUrl(google, "www.googleapis.com", "dummy", "key", { q: "NASA" }));
  expect(url.searchParams.get("part")).toBe("snippet");
  expect(url.searchParams.get("q")).toBe("NASA");
});

test.each([undefined, "undefined", "/search", "http://api.themoviedb.org/3/search", "https://example.test/"])(
  "rejects an absent, relative or unexpected endpoint (%s)",
  (endpoint) => expect(() => providerSearchUrl(endpoint, "api.themoviedb.org", "dummy", "api_key", {})).toThrow(),
);

test("rejects a missing key", () =>
  expect(() => providerSearchUrl(tmdb, "api.themoviedb.org", undefined, "api_key", {})).toThrow());

test.each(["<!doctype html>", undefined, {}, { results: null }])(
  "rejects an invalid provider response",
  (data) => expect(() => providerItems(data, "results")).toThrow(),
);

test("accepts empty results and array items from each provider", () => {
  expect(providerItems({ results: [] }, "results")).toEqual([]);
  expect(providerItems({ items: [{ id: "fixture" }] }, "items")).toEqual([{ id: "fixture" }]);
});
