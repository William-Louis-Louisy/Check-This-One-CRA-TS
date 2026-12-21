import { vi } from "vitest";
import { applyBuddyAnswer, catalogueLocale, createDefaultBuddyForm } from "./models";
import { buildDiscoveryPlan, createDiscoverySession, discoveryPlanKey, discoveryRequest } from "./search";
import { readDiscoveryPage } from "./discovery";
import { readBuddyGenres, readBuddyProviders, sortBuddyProviders } from "./catalogue";

const romance = "9840|215295|389245|9799|304976|157303|182325|248451|269719|282984|323305|368947|240305|319872|353629";
const form = () => ({ ...createDefaultBuddyForm(), type: "tv" as const });

describe("BingeBuddy portable filter contracts", () => {
  it("creates independent preference arrays and preserves country on reset", () => {
    const a = createDefaultBuddyForm("US");
    const b = createDefaultBuddyForm("US");
    a.languages.push("fr");
    a.watchProvider.push(8);
    expect(b).toEqual({ ...createDefaultBuddyForm(), userLocation: "US" });
  });

  it("toggles valid numeric and language choices immutably", () => {
    const original = { ...form(), confirmProviders: true };
    const f1 = applyBuddyAnswer(original, { formKey: "watchProvider", propertyId: 8 });
    const f2 = applyBuddyAnswer(f1, { formKey: "genre", propertyId: 18 });
    const f3 = applyBuddyAnswer(f2, { formKey: "languages", propertyId: "ko" });
    const f4 = applyBuddyAnswer(f3, { formKey: "languages", propertyId: "fr" });
    expect(f4).toMatchObject({ watchProvider: [8], genre: [18], languages: ["ko", "fr"], confirmProviders: false });
    expect(original).toMatchObject({ watchProvider: [], genre: [], languages: [], confirmProviders: true });
    expect(applyBuddyAnswer(f4, { formKey: "languages", propertyId: "ko" }).languages).toEqual(["fr"]);
    expect(applyBuddyAnswer(f4, { formKey: "watchProvider", propertyId: 8 }).watchProvider).toEqual([]);
  });

  it("changes media type only with its existing dependent reset rules", () => {
    const before = { ...form(), genre: [18], romanceSelection: true, watchProvider: [8],
      runtime: { start: 20, end: 42 }, languages: ["en"], userLocation: "CA",
      period: { start: "2020-01-01", end: "2022-12-31" } };
    expect(applyBuddyAnswer(before, { formKey: "type", propertyId: "tv" })).toBe(before);
    expect(applyBuddyAnswer(before, { formKey: "type", propertyId: "movie" })).toEqual({
      ...before, type: "movie", genre: [], romanceSelection: false, watchProvider: [],
      runtime: { start: null, end: null }, confirmProviders: true,
    });
    expect(applyBuddyAnswer(before, { formKey: "romanceSelection", propertyId: "romanceSelection" }).romanceSelection).toBe(false);
  });

  it("serializes the approved broad Romance query without losing filters", () => {
    const plan = buildDiscoveryPlan({ ...form(), userLocation: "FR", watchProvider: [8,119,337],
      genre: [18,35], languages: ["ko","fr","ko"], romanceSelection: true,
      period: { start: "2026-01-01", end: "2026-12-31" }, runtime: { start: 0, end: 65 } }, catalogueLocale("en"));
    expect(plan.originalLanguages).toEqual(["fr","ko"]);
    const request = discoveryRequest(plan, "ko", 2);
    expect(request.path).toBe("/3/discover/tv");
    expect(JSON.parse(JSON.stringify(request.params))).toEqual({
      language: "en-US", with_keywords: romance, with_genres: "18|35",
      with_watch_providers: "8|119|337", "first_air_date.gte": "2026-01-01",
      "first_air_date.lte": "2026-12-31", "with_runtime.gte": 0, "with_runtime.lte": 65,
      watch_region: "FR", sort_by: "popularity.desc", include_null_first_air_dates: false,
      with_original_language: "ko", page: 2,
    });
    expect(JSON.stringify(plan)).not.toContain("api_key");
  });

  it("uses native movie genres, movie dates, and no TV keyword leakage", () => {
    const plan = buildDiscoveryPlan({ ...form(), type: "movie", romanceSelection: true, genre: [10749],
      period: { start: "2001-01-01", end: "2024-12-31" } }, "fr-FR");
    expect(discoveryRequest(plan, "", 1)).toMatchObject({
      path: "/3/discover/movie", params: { with_genres: "10749", "primary_release_date.gte": "2001-01-01",
        "primary_release_date.lte": "2024-12-31", with_keywords: undefined, include_null_first_air_dates: undefined },
    });
    expect(plan.filters["first_air_date.gte"]).toBeUndefined();
  });

  it("omits unselected languages, periods, providers and duration bounds", () => {
    const plan = buildDiscoveryPlan(form(), catalogueLocale("fr"));
    expect(JSON.parse(JSON.stringify(discoveryRequest(plan, "", 1).params))).toEqual({
      language: "fr-FR", watch_region: "FR", sort_by: "popularity.desc",
      include_null_first_air_dates: true, page: 1,
    });
    expect(() => buildDiscoveryPlan(createDefaultBuddyForm(), "fr-FR")).toThrow("Missing");
  });

  it("has a deterministic cache identity, independent of language choice order", () => {
    const one = buildDiscoveryPlan({ ...form(), languages: ["en","fr","en"] }, "fr-FR");
    const two = buildDiscoveryPlan({ ...form(), languages: ["fr","en"] }, "fr-FR");
    expect(discoveryPlanKey(one)).toBe(discoveryPlanKey(two));
    expect(discoveryPlanKey(one)).not.toBe(discoveryPlanKey(buildDiscoveryPlan({ ...form(), userLocation: "US", languages: ["fr","en"] }, "fr-FR")));
    expect(discoveryPlanKey(one)).not.toBe(discoveryPlanKey(buildDiscoveryPlan({ ...form(), languages: ["fr","en"] }, "en-US")));
  });
});

describe("typed recommendation boundary", () => {
  it("preserves valid card fields, projects out unneeded data, and supports missing poster/title", () => {
    const page = readDiscoveryPage({ results: [
      { id: 5, name: "Série", original_name: "Series", poster_path: null, original_language: "fr", popularity: 12.5, ignored: "x" },
      { id: 6, title: { invalid: true }, poster_path: 123, popularity: Infinity, name: "Valid fallback" },
      { id: 7 },
    ], total_pages: 1, total_results: 3 });
    expect(page.results).toEqual([
      { id: 5, name: "Série", original_name: "Series", poster_path: null, original_language: "fr", popularity: 12.5 },
      { id: 6, name: "Valid fallback" },
      { id: 7 },
    ]);
  });

  it.each([null, {}, { results: null, total_pages: 1, total_results: 1 },
    { results: [{ id: "1" }], total_pages: 1, total_results: 1 },
    { results: [{ id: 0 }], total_pages: 1, total_results: 1 },
    { results: [{ id: 3 }], total_pages: -1, total_results: 1 },
    { results: [{ id: 3 }], total_pages: 1, total_results: "1" },
  ])("rejects malformed/untrusted discovery payloads (%j)", (data) => {
    expect(() => readDiscoveryPage(data)).toThrow("Unexpected recommendation response");
  });

  it("rejects mixed-language data in a per-language stream", () => {
    expect(() => readDiscoveryPage({ results: [{ id: 3, original_language: "en" }], total_pages: 1, total_results: 1 }, "fr"))
      .toThrow("Unexpected recommendation response");
  });

  it("types provider and genre data, keeping established ordering and fallbacks", () => {
    const providers = readBuddyProviders({ results: [
      { provider_id: 7, provider_name: "Other", display_priority: 0, logo_path: "/other.png" },
      { provider_id: 337, provider_name: "Disney Plus", display_priority: 50 },
      { provider_id: 119, provider_name: "Amazon Prime Video", logo_path: 42 },
      { provider_id: 8, provider_name: "Netflix", display_priority: 99 },
    ] });
    expect(sortBuddyProviders(providers, "fr-FR").map(item => item.provider_id)).toEqual([8,337,119,7]);
    expect(providers[1].logo_path).toBeNull();
    expect(readBuddyGenres({genres:[{id:18,name:"Drame",irrelevant:1}]})).toEqual([{id:18,name:"Drame"}]);
    expect(() => readBuddyProviders({results:[{provider_id:"8",provider_name:"Netflix"}]})).toThrow();
    expect(() => readBuddyGenres({genres:[{id:18,name:null}]})).toThrow();
  });
});

describe("transport-independent search sessions", () => {
  const values = {
    fr: Array.from({length: 23}, (_,i)=>({id: 100+i*2, popularity:100-i*2, original_language:"fr"})),
    ko: Array.from({length: 7}, (_,i)=>({id: 101+i*2, popularity:99-i*2, original_language:"ko"})),
  };
  const makeTransport = () => vi.fn(async (request: ReturnType<typeof discoveryRequest>) => {
    const language = request.params.with_original_language === "ko" ? "ko" : "fr";
    const source = values[language];
    const page = request.params.page;
    return {results:source.slice((page-1)*20,page*20),total_pages:Math.ceil(source.length/20),total_results:source.length};
  });
  it("merges distinct popularity streams and reuses checked multi-language pages", async () => {
    const plan = buildDiscoveryPlan({ ...form(), languages:["ko","fr"] }, "fr-FR");
    const session = createDiscoverySession(plan), transport = makeTransport();
    const first = await session.loadPage(1, transport);
    const second = await session.loadPage(2, transport);
    const expected = [...values.fr,...values.ko].sort((a,b)=>b.popularity-a.popularity).map(x=>x.id);
    expect([...first.results,...second.results].map(x=>x.id)).toEqual(expected);
    expect([first.total_pages,second.total_pages]).toEqual([2,2]);
    expect(transport.mock.calls.map(([r])=>[r.params.with_original_language,r.params.page])).toEqual([["fr",1],["ko",1],["fr",2]]);
    await session.loadPage(2, transport);
    expect(transport).toHaveBeenCalledTimes(3);
  });

  it("single-language pages still reload, and search sessions never share data", async () => {
    const plan = buildDiscoveryPlan({ ...form(), languages:["fr"] }, "fr-FR");
    const transport = makeTransport();
    const session = createDiscoverySession(plan);
    await session.loadPage(1, transport);
    await session.loadPage(1, transport);
    await createDiscoverySession(plan).loadPage(1, transport);
    expect(transport).toHaveBeenCalledTimes(3);
  });

  it("cancellation prevents stale payloads from entering the cache", async () => {
    const plan = buildDiscoveryPlan({ ...form(), languages:["fr","ko"] }, "fr-FR");
    const session = createDiscoverySession(plan), signal={aborted:false};
    const transport=makeTransport();
    await expect(session.loadPage(1, async request=>{
      const response=await transport(request);
      signal.aborted=true;
      return response;
    },signal)).rejects.toThrow("Aborted");
    const fresh=makeTransport();
    await session.loadPage(1,fresh);
    expect(fresh).toHaveBeenCalledTimes(2);
  });

  it("rejects invalid page inputs before calling transport", async () => {
    const session=createDiscoverySession(buildDiscoveryPlan(form(),"fr-FR"));
    const transport=makeTransport();
    for(const page of [0,-1,1.5,501,NaN]) await expect(session.loadPage(page,transport)).rejects.toThrow("Invalid recommendation page");
    expect(transport).not.toHaveBeenCalled();
  });

  it("one failed language does not publish an incomplete result", async () => {
    const session=createDiscoverySession(buildDiscoveryPlan({ ...form(),languages:["fr","ko"] },"fr-FR"));
    const transport=makeTransport();
    await expect(session.loadPage(1, request=>request.params.with_original_language === "ko" ?
      Promise.reject(Error("fixture offline")) : transport(request))).rejects.toThrow("fixture offline");
  });
});
