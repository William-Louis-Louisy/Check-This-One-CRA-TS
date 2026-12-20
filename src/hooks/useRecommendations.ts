import axios from "axios";
import { useContext, useEffect, useRef, useState } from "react";
import { handleLang } from "../utils/RequestLanguageHandler";
import { AppContext } from "../contexts/AppContext";
import { DiscoveryPage, MAX_DISCOVERY_PAGES, mergeLanguagePages, readDiscoveryPage } from "../utils/buddyLanguagePages";

import { TV_ROMANCE_KEYWORDS } from "../utils/romanceThemes";

type RecommendationStatus = "idle" | "loading" | "ready" | "error";

function useRecommendations(apiKey: string | undefined, enabled: boolean) {
  const { lang, setResults, setTotalPages, buddyForm, page, setTotalResults } =
    useContext(AppContext);
  const [status, setStatus] = useState<RecommendationStatus>("idle");
  const [attempt, setAttempt] = useState(0);
  const cache = useRef<{ key: string; apiKey: string; pages: Map<string, DiscoveryPage> }>();


  useEffect(() => {
    if (!enabled || buddyForm.confirmProviders) {
      setStatus("idle");
      return;
    }
    const controller = new AbortController();
    const load = async () => {
      setStatus("loading");
      try {
        if (!apiKey?.trim() || !["movie", "tv"].includes(buddyForm.type)) {
          throw new Error("Missing recommendation configuration");
        }
        const originalLanguages = Array.from(new Set(buddyForm.languages)).sort();
        const dateField = buddyForm.type === "movie" ? "primary_release_date" : "first_air_date";
        const params = {
          language: handleLang(lang),
          with_keywords: buddyForm.type === "tv" && buddyForm.romanceSelection ? TV_ROMANCE_KEYWORDS : undefined,
          with_genres: buddyForm.genre.join("|") || undefined,
          with_watch_providers: buddyForm.watchProvider.join("|") || undefined,
          ...(buddyForm.period.start && { [dateField + ".gte"]: buddyForm.period.start }),
          ...(buddyForm.period.end && { [dateField + ".lte"]: buddyForm.period.end }),
          "with_runtime.gte": buddyForm.runtime.start ?? undefined,
          "with_runtime.lte": buddyForm.runtime.end ?? undefined,
          watch_region: buddyForm.userLocation,
          sort_by: "popularity.desc",
          include_null_first_air_dates: buddyForm.type === "tv" ? !buddyForm.period.start : undefined,
        };
        const key = JSON.stringify([buddyForm.type, params, originalLanguages, attempt]);
        if (cache.current?.key !== key || cache.current.apiKey !== apiKey) {
          cache.current = { apiKey, key, pages: new Map() };
        }
        const pages = cache.current.pages;
        const fetchPage = async (originalLanguage: string, pageToLoad: number) => {
          const key = originalLanguage + ":" + pageToLoad;
          const cached = pages.get(key);
          if (cached) return cached;
          const { data } = await axios.get(
            "https://api.themoviedb.org/3/discover/" + buddyForm.type,
            {
              signal: controller.signal,
              timeout: 10000,
              params: { ...params, api_key: apiKey, with_original_language: originalLanguage || undefined, page: pageToLoad },
            }
          );
          const checked = readDiscoveryPage(data, originalLanguages.length > 1 ? originalLanguage : undefined);
          if (!controller.signal.aborted && originalLanguages.length > 1) pages.set(key, checked);
          return checked;
        };
        const data = originalLanguages.length > 1
          ? await mergeLanguagePages(originalLanguages, page, fetchPage, controller.signal)
          : await fetchPage(originalLanguages[0] ?? "", page);
        if (controller.signal.aborted) return;
        setResults(data.results);
        setTotalPages(Math.min(MAX_DISCOVERY_PAGES, data.total_pages));
        setTotalResults(data.total_results);
        setStatus("ready");
      } catch {
        if (!controller.signal.aborted) {
          controller.abort();
          setStatus("error");
        }
      }
    };
    void load();
    return () => controller.abort();
  }, [enabled, attempt, apiKey, buddyForm, lang, page, setResults, setTotalPages, setTotalResults]);

  return { status, retry: () => setAttempt((value) => value + 1) };
}

export default useRecommendations;
