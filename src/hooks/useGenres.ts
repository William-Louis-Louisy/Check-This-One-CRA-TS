import axios from "axios";
import { useState, useEffect } from "react";
import { BuddyGenre, readBuddyGenres } from "../domain/bingeBuddy/catalogue";
import { MediaKind } from "../domain/bingeBuddy/models";

function useGenres(type: MediaKind | "", apiKey: string | undefined, language: string) {
  const [genres, setGenres] = useState<BuddyGenre[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!type || !apiKey || !language) return;

    const controller = new AbortController();
    setGenres([]);
    setError(null);
    const fetchGenres = async () => {
      setIsLoading(true);

      try {
        const response = await axios.get<unknown>(
          `https://api.themoviedb.org/3/genre/${type}/list`,
          {
            signal: controller.signal,
            timeout: 10000,
            params: { api_key: apiKey, language },
          }
        );
        if (!controller.signal.aborted) setGenres(readBuddyGenres(response.data));
      } catch (error) {
        if (!controller.signal.aborted) setError(error);
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };

    void fetchGenres();
    return () => controller.abort();
  }, [type, apiKey, language]);

  return { genres, isLoading, error };
}

export default useGenres;
