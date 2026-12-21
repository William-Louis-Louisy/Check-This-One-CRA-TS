import axios from "axios";
import { useEffect, useState } from "react";
import type { MediaKind } from "../domain/bingeBuddy/models";
import { catalogueLocale } from "../domain/bingeBuddy/models";
import { CastMember, MediaDetail, SimilarTitle, readCast, readMediaDetail, readSimilar, validTitleId } from "../domain/media/details";
import type { AppLanguage } from "../lang/traduction";
import { providerSearchUrl } from "../utils/providerSearch";

type DetailState = {
  key: string;
  status: "loading" | "ready" | "error";
  details?: MediaDetail;
  cast: CastMember[];
  similar: SimilarTitle[];
};
const blank = (key: string): DetailState => ({ key, status: "loading", cast: [], similar: [] });

/** One identity- and locale-scoped loader for both kinds, no unused SQL counter. */
export function useMediaDetails(kind: MediaKind, id: string | undefined, lang: AppLanguage) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<DetailState>();
  const key = JSON.stringify([kind, id, lang, attempt]);
  const base = kind === "movie" ? import.meta.env.REACT_APP_TMDB_MOVIE_URL : import.meta.env.REACT_APP_TMDB_SHOWS_URL;
  const apiKey = import.meta.env.REACT_APP_TMDB_API_KEY;
  useEffect(() => {
    const controller = new AbortController();
    const update = (patch: Partial<DetailState>) => {
      if (!controller.signal.aborted) {
        setState(previous => ({ ...(previous?.key === key ? previous : blank(key)), ...patch }));
      }
    };
    setState(blank(key));
    if (!validTitleId(id) || !base || !apiKey?.trim()) {
      update({ status: "error" });
      return () => controller.abort();
    }
    const root = String(base).replace(/\/$/, "");
    const get = async (suffix: string, page?: string) => {
      const url = providerSearchUrl(root+"/"+id+suffix, "api.themoviedb.org", apiKey, "api_key",
        { language: catalogueLocale(lang), ...(page ? { page } : {}) });
      const response = await axios.get<unknown>(url, { signal: controller.signal, timeout: 10000 });
      return response.data;
    };
    // These are independent. Main detail can render while optional sections arrive.
    void get("").then(data => update({ status: "ready", details: readMediaDetail(kind,id,data) }))
      .catch(() => update({ status: "error", details: undefined }));
    void get("/credits").then(data => update({ cast: readCast(data) })).catch(() => update({ cast: [] }));
    void get("/similar","1").then(data => update({ similar: readSimilar(data) })).catch(() => update({ similar: [] }));
    return () => controller.abort();
  }, [kind,id,lang,key,base,apiKey]);
  return { ...(state?.key === key ? state : blank(key)), retry: () => setAttempt(n => n+1) };
}
