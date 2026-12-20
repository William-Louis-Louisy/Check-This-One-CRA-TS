import { vi, type Mock } from "vitest";
import "@testing-library/jest-dom";
import axios from "axios";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { AppContext } from "../contexts/AppContext";
import { UserContext } from "../contexts/UserContext";
import MoviesSearch from "./MoviesSearch";
import TvShowsSearch from "./TvShowsSearch";
import YoutubeSearch from "./YoutubeSearch";

vi.mock("axios");
vi.mock("../components/Common/PageLoader", () => ({ default: () => null }));
vi.mock("../components/Modals/AddToList", () => ({ default: () => null }));
vi.mock("../components/Modals/CreateListForm", () => ({ default: () => null }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});
function renderSearch(Page: React.ComponentType) {
  return render(
    <MemoryRouter>
      <AppContext.Provider value={{ lang: "fr", darkMode: false } as any}>
        <UserContext.Provider value={{ user: null } as any}>
          <Page />
        </UserContext.Provider>
      </AppContext.Provider>
    </MemoryRouter>
  );
}

test.each([MoviesSearch, TvShowsSearch])("shows a fallback without contacting an unconfigured TMDB", async (Page) => {
  vi.stubEnv("REACT_APP_TMDB_API_KEY", "");
  vi.stubEnv("REACT_APP_TMDB_SEARCH_URL", "");
  vi.stubEnv("REACT_APP_TMDB_SHOWS_SEARCH_URL", "");
  renderSearch(Page);
  expect(await screen.findByRole("status")).toHaveTextContent("La recherche est momentanément indisponible.");
  expect(axios.get).not.toHaveBeenCalled();
});

test("rejects HTML from a configured search without blanking the films page", async () => {
  vi.stubEnv("REACT_APP_TMDB_API_KEY", "fixture");
  vi.stubEnv("REACT_APP_TMDB_SEARCH_URL", "https://api.themoviedb.org/3/search/movie");
  (axios.get as Mock).mockResolvedValue({ data: "<!doctype html>" });
  renderSearch(MoviesSearch);
  expect(await screen.findByRole("status")).toHaveTextContent("La recherche est momentanément indisponible.");
  expect(axios.get).toHaveBeenCalledTimes(1);
});

test("keeps the YouTube form visible when the provider is not configured", async () => {
  vi.stubEnv("REACT_APP_YTB_API_KEY", "");
  vi.stubEnv("REACT_APP_YTB_SEARCH_URL", "");
  renderSearch(YoutubeSearch);
  expect(await screen.findByRole("status")).toHaveTextContent("YouTube est momentanément indisponible.");
  expect(screen.getByRole("searchbox")).toBeVisible();
  expect(axios.get).not.toHaveBeenCalled();
});
