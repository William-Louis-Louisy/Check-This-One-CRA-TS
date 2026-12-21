import axios from "axios";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import type { AppLanguage } from "../lang/traduction";
import { handleLang } from "../utils/RequestLanguageHandler";
import { providerItems, providerSearchUrl } from "../utils/providerSearch";

const SEARCH_DELAY_MS = 300;
const CACHE_TTL_MS = 60_000;
const CACHE_LIMIT = 12;
type Card = { id: number; title: string; name: string; poster_path: string | null; release_date?: string; first_air_date?: string };
type Page = { items: Card[]; totalPages: number };
type CacheEntry = { page: Page; expires: number };

export function readCataloguePage(data: unknown, page: number): Page {
  const raw = providerItems(data, "results");
  const items = raw.flatMap(value => {
    if (!value || typeof value !== "object") return [];
    const item = value as Record<string, unknown>;
    if (typeof item.id !== "number" || !Number.isSafeInteger(item.id) || item.id < 1) return [];
    if (typeof item.title !== "string" && typeof item.name !== "string") return [];
    return [{
      id: item.id,
      title: typeof item.title === "string" ? item.title : "",
      name: typeof item.name === "string" ? item.name : "",
      poster_path: typeof item.poster_path === "string" ? item.poster_path : null,
      release_date: typeof item.release_date === "string" ? item.release_date : undefined,
      first_air_date: typeof item.first_air_date === "string" ? item.first_air_date : undefined,
    }];
  });
  const total = (data as { total_pages?: unknown }).total_pages;
  const totalPages = typeof total === "number" && Number.isSafeInteger(total) && total >= 0
    ? Math.min(total, 500)
    : Math.min(page + (raw.length === 20 ? 1 : 0), 500);
  return { items, totalPages };
}

/** Public catalogue only: per-mounted-page cache, no account data or credentials in its keys. */
export function useCatalogueSearch(kind: "movie" | "tv", lang: AppLanguage) {
  const [search, setSearch] = useSearchParams();
  const query = search.get("query") ?? "";
  const [pageSelection, setPageSelection] = useState({ query, lang, page: 1 });
  const page = pageSelection.query === query && pageSelection.lang === lang ? pageSelection.page : 1;
  const [state, setState] = useState<{ key: string; data?: Page; failed?: boolean }>();
  const cache = useRef(new Map<string, CacheEntry>());
  const previousQuery = useRef(query);
  const key = JSON.stringify([kind, lang, query || "a", page]);
  const pending = state?.key !== key;

  function setQuery(value: string) {
    setPageSelection({query:value,lang,page:1});
    setSearch(previous => {
      const next = new URLSearchParams(previous);
      if (value) next.set("query", value); else next.delete("query");
      return next;
    }, { replace: true });
  }
  function setPage(value: number) {
    if (!pending && Number.isSafeInteger(value) && value >= 1 && value <= (state?.data?.totalPages ?? 0)) {
      setPageSelection({query,lang,page:value});
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    const delayed = previousQuery.current !== query;
    previousQuery.current = query;
    const load = async () => {
      try {
        const existing = cache.current.get(key);
        if (existing && existing.expires > Date.now()) {
          cache.current.delete(key);
          cache.current.set(key, existing);
          if (!controller.signal.aborted) setState({key,data:existing.page});
          return;
        }
        const url = providerSearchUrl(
          kind === "movie" ? import.meta.env.REACT_APP_TMDB_SEARCH_URL : import.meta.env.REACT_APP_TMDB_SHOWS_SEARCH_URL,
          "api.themoviedb.org",
          import.meta.env.REACT_APP_TMDB_API_KEY,
          "api_key",
          { query: query || "a", language: handleLang(lang), page: String(page) },
        );
        const {data} = await axios.get<unknown>(url, {signal:controller.signal, timeout:10000});
        if (controller.signal.aborted) return;
        const result = readCataloguePage(data,page);
        cache.current.delete(key);
        cache.current.set(key,{page:result,expires:Date.now()+CACHE_TTL_MS});
        while(cache.current.size>CACHE_LIMIT) {
          const oldest = cache.current.keys().next().value;
          if(oldest === undefined) break;
          cache.current.delete(oldest);
        }
        setState({key,data:result});
      } catch {
        if (!controller.signal.aborted) setState({key,failed:true});
      }
    };
    const timer = delayed ? setTimeout(() => void load(), SEARCH_DELAY_MS) : undefined;
    if (timer === undefined) void load();
    return () => { if (timer !== undefined) clearTimeout(timer); controller.abort(); };
  },[key,kind,lang,page,query]);

  return {
    query, setQuery, page, setPage, pending,
    initialLoading: !state,
    providerError: !pending && !!state?.failed,
    items: pending ? [] : state?.data?.items ?? [],
    totalPages: pending ? 0 : state?.data?.totalPages ?? 0,
  };
}
