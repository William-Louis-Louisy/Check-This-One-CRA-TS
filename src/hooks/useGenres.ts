import axios from "axios";
import { useState, useEffect } from "react";
interface IGenre {
  id: number;
  name: string;
}

function useGenres(type, apiKey, language) {
  const [genres, setGenres] = useState<IGenre[]>([]);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!type || !apiKey || !language) return;

    const controller = new AbortController();
    setGenres([]);
    setError(null);
    const fetchGenres = async () => {
      setIsLoading(true);

      try {
        const response = await axios.get(
          `https://api.themoviedb.org/3/genre/${type}/list`,
          {
            signal: controller.signal,
            timeout: 10000,
            params: { api_key: apiKey, language },
          }
        );
        if (!controller.signal.aborted) setGenres(response.data.genres);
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
