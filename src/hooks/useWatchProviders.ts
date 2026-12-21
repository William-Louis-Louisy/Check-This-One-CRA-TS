import axios from "axios";
import { useState, useEffect } from "react";
import { BuddyProvider, sortBuddyProviders, readBuddyProviders } from "../domain/bingeBuddy/catalogue";
import { isMediaKind, MediaKind } from "../domain/bingeBuddy/models";

type ProviderState = {
  key: string;
  providers: BuddyProvider[];
  status: "loading" | "ready" | "error";
};

function useWatchProviders(type: MediaKind | "", location: string, apiKey: string | undefined, language: string) {
  const [state, setState] = useState<ProviderState>();
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify([type, location, language, attempt]);
  const enabled = isMediaKind(type) && Boolean(location && apiKey?.trim());

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const load = async () => {
      try {
        const { data } = await axios.get<unknown>(
          `https://api.themoviedb.org/3/watch/providers/${type}`,
          {
            params: { api_key: apiKey, language, watch_region: location },
            signal: controller.signal,
            timeout: 10000,
          }
        );
        if (controller.signal.aborted) return;
        setState({ key, providers: sortBuddyProviders(readBuddyProviders(data), language), status: "ready" });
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
