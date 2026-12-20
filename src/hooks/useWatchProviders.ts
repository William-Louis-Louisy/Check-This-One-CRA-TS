import axios from "axios";
import { useState, useEffect } from "react";
import { BuddyProvider, sortBuddyProviders } from "../utils/buddyProviders";

type ProviderState = {
  key: string;
  providers: BuddyProvider[];
  status: "loading" | "ready" | "error";
};

function useWatchProviders(type: string, location: string, apiKey: string | undefined, language: string) {
  const [state, setState] = useState<ProviderState>();
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify([type, location, language, attempt]);
  const enabled = ["movie", "tv"].includes(type) && Boolean(location && apiKey?.trim());

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const load = async () => {
      try {
        const { data } = await axios.get(
          `https://api.themoviedb.org/3/watch/providers/${type}`,
          {
            params: { api_key: apiKey, language, watch_region: location },
            signal: controller.signal,
            timeout: 10000,
          }
        );
        if (controller.signal.aborted) return;
        if (!Array.isArray(data?.results) || data.results.some((item) =>
          !Number.isSafeInteger(item?.provider_id) || typeof item.provider_name !== "string")) {
          throw new Error("Unexpected provider response");
        }
        setState({ key, providers: sortBuddyProviders(data.results, language), status: "ready" });
      } catch {
        if (!controller.signal.aborted) setState({ key, providers: [], status: "error" });
      }
    };
    void load();
    return () => controller.abort();
  }, [type, location, apiKey, language, key, enabled]);

  const current = enabled && state?.key === key ? state : undefined;
  return {
    providers: current?.providers ?? [],
    isLoading: enabled && !current,
    error: !enabled || current?.status === "error",
    retry: () => setAttempt((previous) => previous + 1),
  };
}

export default useWatchProviders;
