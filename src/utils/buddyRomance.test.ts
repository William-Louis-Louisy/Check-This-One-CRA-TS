import { vi, type Mock } from "vitest";
import axios from "axios";
import { defaultBuddyForm } from "../contexts/AppContext";
import { romanceReplay } from '../test-fixtures/romanceReplay';
import { fetchEditorialRomances, matchEditorialRomances, resolveRomanceRuntimes, romanceEditorial } from "./buddyRomance";

vi.mock("axios");
const get = axios.get as Mock;
const show = (id: number, imdb: string, extras = {}) => ({
  id, name: "Test", external_ids: { imdb_id: imdb }, first_air_date: "2022-04-22",
  original_language: "en", genres: [{ id: 18 }], episode_run_time: [30, 45],
  "watch/providers": {results: {FR: {flatrate:[{provider_id:8}]}, US:{rent:[{provider_id:119}]}}},
  ...extras,
});
const hear = show(124834, "tt10638036");
const drama = show(89905, "tt9059760", {popularity: 100});
const saul = show(60059, "tt3032476", {keywords: {results: [{ name: "romance" }]}});
test("a romantic keyword cannot admit a title or a mismatched IMDb identity", () => {
  const rows = [hear, saul, drama, show(124834, "tt000001")];
  const result = matchEditorialRomances(rows, defaultBuddyForm, 1, 1);
  expect(result.total_results).toBe(2);
  expect(result.total_pages).toBe(2);
  expect(result.results.map(r=>r.id)).toEqual([89905]);
  expect(matchEditorialRomances(rows, defaultBuddyForm, 2, 1).results.map(r=>r.id)).toEqual([124834]);
});
test("filters are combined; no availability carries over from a different country", () => {
  const filter = {...defaultBuddyForm, languages:["ko","en"], genre:[18,35],
    period:{start:"2022-01-01",end:"2022-12-31"}, runtime:{start:29,end:31}, watchProvider:[8]};
  expect(matchEditorialRomances([hear],filter).total_results).toBe(1);
  for (const patch of [{userLocation:"US"}, {languages:["ko"]}, {genre:[40]},
    {period:{start:"2023-01-01",end:""}}, {runtime:{start:32,end:44}}]) {
    expect(matchEditorialRomances([hear],{...filter,...patch}).results).toEqual([]);
  }
  expect(matchEditorialRomances([{...hear,episode_run_time:[]}],filter).results).toEqual([]);
});
test("fetches only the editorial set and validates each identity", async () => {
  get.mockReset().mockImplementation(url => {
    const row = romanceEditorial.find(entry=>url.endsWith("/"+entry.id))!;
    return Promise.resolve({data:show(row.id,row.imdb)});
  });
  await expect(fetchEditorialRomances("demo","fr-FR",new AbortController().signal))
    .resolves.toHaveLength(romanceEditorial.length);
  expect(get.mock.calls.map(([url])=>Number(url.split("/").pop()))).toEqual(romanceEditorial.map(row=>row.id));
  get.mockResolvedValue({data:saul});
  await expect(fetchEditorialRomances("demo","fr-FR",new AbortController().signal)).rejects.toThrow("Unverified");
});

test("rejoue les sept réponses TMDB France, sans inventer les durées manquantes", () => {
  const match = (fields: Partial<typeof defaultBuddyForm> = {}) =>
    matchEditorialRomances(romanceReplay, {...defaultBuddyForm, type:"tv", ...fields});
  const ids = (fields: Partial<typeof defaultBuddyForm> = {}) => match(fields).results.map(row => row.id);
  const netflix = { watchProvider:[8] };
  expect(ids()).toHaveLength(7);
  expect(ids(netflix)).toEqual([83412,94796,124834,154825,240667]);
  expect(ids({watchProvider:[119]})).toEqual([250670]);
  expect(ids({watchProvider:[58]})).toEqual([89905]);
  expect(ids({...netflix,languages:["fr"],runtime:{start:20,end:40}})).toEqual([83412]);
  expect(ids({...netflix,languages:["ko"],runtime:{start:45,end:75}})).toEqual([154825]);
  expect(ids({...netflix,languages:["ko"]})).toEqual([94796,154825]);
  expect(match({...netflix, languages:["ko"], runtime:{start:45,end:75}}).unknownRuntimeCount).toBe(1);
  expect(match({runtime:{start:20,end:40}}).unknownRuntimeCount).toBe(4);
  expect(match().unknownRuntimeCount).toBe(0);
});

// Baseline reproducer for the reported coverage gap. This is not a target
// for the expanded catalogue; replace the totals after the coverage fix.
test("reproduces the December France Romance shortlist: 5 Netflix, 1 Prime and no Disney+", () => {
  const match = (watchProvider: number[]) => matchEditorialRomances(romanceReplay, {
    ...defaultBuddyForm, type: "tv", romanceSelection: true, userLocation: "FR", watchProvider,
  }).results.map(row => row.id);
  expect(match([8, 119, 337])).toEqual([83412, 94796, 124834, 154825, 240667, 250670]);
  expect(match([337])).toEqual([]);
  expect(match([8, 119, 337])).not.toContain(89905); // rent/buy on other platforms only
});

const episode = (runtime: number | null, season_number = 1, episode_number = 1) =>
  ({ season_number, episode_number, runtime });
const needsRuntime = {
  ...hear, episode_run_time: [], seasons: [{season_number:0},{season_number:1},{season_number:2},{season_number:1}],
};
const shortNetflix = {...defaultBuddyForm, type:"tv" as const, languages:["en"], watchProvider:[8], runtime:{start:27,end:35}};

test("uses durations from regular seasons only, filters eligibility first and reuses resolved durations", async () => {
  get.mockReset().mockImplementation(url => Promise.resolve({data: url.endsWith("/1") ?
    {season_number:1, episodes:[episode(29),episode(null),episode(30,0),episode(97,1,0)]} :
    {season_number:2, episodes:[episode(32,2),episode(29,2)]}}));
  const cache = new Map<number, number[]>();
  const signal = new AbortController().signal;
  const rows = [needsRuntime, {...needsRuntime, id:89905, external_ids:drama.external_ids, original_language:"ko"}, drama];
  await resolveRomanceRuntimes(rows, {...shortNetflix, runtime:{start:null,end:null}}, "demo", signal, cache);
  expect(get).not.toHaveBeenCalled();
  const resolved = await resolveRomanceRuntimes(rows.slice(0,2), shortNetflix, "demo", signal, cache);
  expect(resolved[0].episode_run_time).toEqual([29,32]);
  expect(matchEditorialRomances(resolved, shortNetflix).results.map(row => row.id)).toEqual([124834]);
  expect(get.mock.calls.map(([url]) => url.split("/3/tv/")[1])).toEqual(["124834/season/1","124834/season/2"]);
  await resolveRomanceRuntimes(rows.slice(0,2), shortNetflix, "demo", signal, cache);
  expect(get).toHaveBeenCalledTimes(2);
});

test("incomplete requests remain unknown and are not cached", async () => {
  get.mockReset().mockImplementation(url => url.endsWith("/1") ?
    Promise.resolve({data:{season_number:1, episodes:[episode(30)]}}) : Promise.reject(Error("timeout")));
  const cache = new Map<number, number[]>();
  const rows = [needsRuntime];
  const result = await resolveRomanceRuntimes(rows, shortNetflix, "demo", new AbortController().signal, cache);
  expect(cache.size).toBe(0);
  expect(matchEditorialRomances(result, shortNetflix)).toMatchObject({total_results:0,unknownRuntimeCount:1});
  const cancelled = new AbortController();
  cancelled.abort();
  await expect(resolveRomanceRuntimes(rows, shortNetflix, "demo", cancelled.signal, cache)).rejects.toThrow("cancelled");
});
