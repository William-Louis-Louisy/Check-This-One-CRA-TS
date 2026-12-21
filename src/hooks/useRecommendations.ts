import axios from "axios";
import { useContext, useEffect, useRef, useState } from "react";
import { catalogueLocale } from "../domain/bingeBuddy/models";
import { AppContext } from "../contexts/AppContext";
import { MAX_DISCOVERY_PAGES } from "../domain/bingeBuddy/discovery";
import {
  buildDiscoveryPlan, createDiscoverySession, discoveryPlanKey, DiscoverySession,
} from "../domain/bingeBuddy/search";

type RecommendationStatus = "idle" | "loading" | "ready" | "error";

function useRecommendations(apiKey: string | undefined, enabled: boolean) {
  const { lang, setResults, setTotalPages, buddyForm, page, setTotalResults } =
    useContext(AppContext);
  const [status, setStatus] = useState<RecommendationStatus>("idle");
  const [attempt, setAttempt] = useState(0);
  const cache = useRef<{ key: string; apiKey: string; session: DiscoverySession }>();

  useEffect(() => {
    if (!enabled || buddyForm.confirmProviders) {
      setStatus("idle");
      return;
    }
    const controller = new AbortController();
    const load = async () => {
      setStatus("loading");
      try {
        if (!apiKey?.trim()) throw new Error("Missing recommendation configuration");
        const plan = buildDiscoveryPlan(buddyForm, catalogueLocale(lang));
        const key = JSON.stringify([discoveryPlanKey(plan), attempt]);
        if (cache.current?.key !== key || cache.current.apiKey !== apiKey) {
          cache.current = { apiKey, key, session: createDiscoverySession(plan) };
        }
        const data = await cache.current.session.loadPage(page, async ({ path, params }) => {
          const response = await axios.get<unknown>("https://api.themoviedb.org" + path, {
            signal: controller.signal,
            timeout: 10000,
            params: { ...params, api_key: apiKey },
          });
          return response.data;
        }, controller.signal);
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
