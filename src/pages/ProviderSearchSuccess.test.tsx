import { vi } from "vitest";
import "@testing-library/jest-dom";
import axios, { AxiosAdapter, InternalAxiosRequestConfig } from "axios";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AppContext } from "../contexts/AppContext";
import { UserContext } from "../contexts/UserContext";
import { clearCsrfToken, setCsrfToken } from "../utils/csrfToken";
import MoviesSearch from "./MoviesSearch";
import TvShowsSearch from "./TvShowsSearch";
import YoutubeSearch from "./YoutubeSearch";

vi.mock("../components/Common/PageLoader", () => ({ default: () => null }));
vi.mock("../components/Modals/AddToList", () => ({ default: () => null }));
vi.mock("../components/Modals/CreateListForm", () => ({ default: () => null }));

const originalAdapter = axios.defaults.adapter;
const calls: InternalAxiosRequestConfig[] = [];
const video = {
  id: { kind: "youtube#video", videoId: "fixture" },
  etag: "fixture",
  snippet: {
    title: "Artemis simulation",
    publishedAt: "2020-01-01",
    thumbnails: { medium: { url: "/fixture.png" } },
  },
};
const mockAdapter: AxiosAdapter = async (config) => {
  calls.push(config);
  const target = new URL(config.url, "http://localhost");
  let data;
  switch (target.pathname) {
    case "/api/lists/getByUserId/42":
      data = { results: [] };
      break;
    case "/3/search/movie":
      data = { results: [{ id: 1, title: "Film simulé" }] };
      break;
    case "/3/search/tv":
      data = { results: [{ id: 2, name: "Série simulée" }] };
      break;
    case "/youtube/v3/videos":
      data = { items: [{...video,id:"fixture_trending",snippet:{...video.snippet,title:"Trending fixture"}}] };
      break;
    case "/youtube/v3/search":
      data = { items: [video], pageInfo: { resultsPerPage: 1, totalResults: 1 } };
      break;
    default:
      throw new Error("Unexpected route in offline test");
  }
  return { data, status: 200, statusText: "OK", headers: {}, config };
};
beforeAll(async () => {
  vi.stubEnv("REACT_APP_API_URL", "/api");
  vi.stubEnv("REACT_APP_TMDB_API_KEY", "fixture");
  vi.stubEnv("REACT_APP_TMDB_SEARCH_URL", "https://api.themoviedb.org/3/search/movie");
  vi.stubEnv("REACT_APP_TMDB_SHOWS_SEARCH_URL", "https://api.themoviedb.org/3/search/tv");
  vi.stubEnv("REACT_APP_YTB_API_KEY", "fixture");
  vi.stubEnv("REACT_APP_YTB_SEARCH_URL", "https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=10");
  await import("../utils/configureApi");
  axios.defaults.adapter = mockAdapter;
});
afterAll(() => {
  vi.unstubAllEnvs();
  axios.defaults.adapter = originalAdapter;
});
beforeEach(() => {
  calls.length = 0;
  setCsrfToken("a".repeat(64));
});
afterEach(clearCsrfToken);

function renderSearch(Page: React.ComponentType) {
  render(
    <MemoryRouter>
      <AppContext.Provider value={{ lang: "fr", darkMode: false } as any}>
        <UserContext.Provider value={{ user: { id: 42, role: "user" } } as any}>
          <Page />
        </UserContext.Provider>
      </AppContext.Provider>
    </MemoryRouter>
  );
}

function checkIsolation(host: string, route: string) {
  const match = calls.find((cfg) => {
    const url = new URL(cfg.url, "http://localhost");
    return url.hostname === host && url.pathname === route;
  });
  expect(match).toBeDefined();
  expect(match.withCredentials).not.toBe(true);
  for (const header of ["Cookie", "X-CSRF-Token", "Authorization"]) {
    expect(match.headers.has(header)).toBe(false);
  }
  const ownApi = calls.find((cfg) => cfg.url.startsWith("/api/lists/getByUserId/42"));
  expect(ownApi?.withCredentials).toBe(true);
  return new URL(match.url);
}

test.each([
  [MoviesSearch, "Film simulé", "/3/search/movie"],
  [TvShowsSearch, "Série simulée", "/3/search/tv"],
] as const)("renders simulated TMDB content through the real request interceptor", async (Page, title, route) => {
  renderSearch(Page);
  expect(await screen.findByText(title)).toBeVisible();
  expect(checkIsolation("api.themoviedb.org", route).searchParams.get("api_key")).toBe("fixture");
});

test("renders a simulated YouTube result and isolates CTO credentials", async () => {
  renderSearch(YoutubeSearch);
  expect(await screen.findByText("Trending fixture")).toBeVisible();
  expect(screen.getByRole("link",{name:"Voir"})).toHaveAttribute("href","https://www.youtube.com/watch?v=fixture_trending");
  const field = await screen.findByRole("searchbox");
  fireEvent.change(field, { target: { value: "NASA & Artemis" } });
  fireEvent.keyDown(field, { key: "Enter" });
  expect(await screen.findByText("Artemis simulation")).toBeVisible();
  checkIsolation("www.googleapis.com", "/youtube/v3/videos");
  const url = checkIsolation("www.googleapis.com", "/youtube/v3/search");
  expect(url.searchParams.get("q")).toBe("NASA & Artemis");
  expect(url.searchParams.get("key")).toBe("fixture");
});
