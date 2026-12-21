import type { AppLanguage } from "../../lang/traduction";
import axios from "axios";
import { useEffect, useState } from "react";
import trad from "../../lang/traduction";
import { handleCountry } from "../../utils/RequestLanguageHandler";
import { watchRegionsFr } from "../../utils/WatchProviderRegions";

type Props = {
  id: string | undefined;
  type: "movie" | "tv";
  lang: AppLanguage;
  darkMode: boolean;
  initialCountry?: string;
};
const offerKinds = ["flatrate", "rent", "buy", "free", "ads"] as const;
type OfferKind = typeof offerKinds[number];
type Provider = { provider_id: number; provider_name: string; logo_path?: string | null };
type Offers = Record<string, Partial<Record<OfferKind, unknown>> | undefined>;

function readProviders(value: unknown): Provider[] {
  if (!Array.isArray(value)) return [];
  const unique = new Map<number, Provider>();
  for (const row of value) {
    if (Number.isSafeInteger(row?.provider_id) && row.provider_id > 0 &&
        typeof row.provider_name === "string" && row.provider_name.trim() &&
        !unique.has(row.provider_id)) {
      unique.set(row.provider_id, {
        provider_id: row.provider_id,
        provider_name: row.provider_name,
        logo_path: typeof row.logo_path === "string" && /^\/[a-zA-Z0-9._-]+$/.test(row.logo_path) ? row.logo_path : null,
      });
    }
  }
  return Array.from(unique.values());
}
type RequestState =
  | { key: string; status: "loading" | "error" }
  | { key: string; status: "ready"; offers: Offers };

export default function TitleWatchProviders({ id, type, lang, darkMode, initialCountry }: Props) {
  const validCountry = watchRegionsFr.some(region => region.iso_3166_1 === initialCountry);
  const [picked, setPicked] = useState<string>();
  const country = picked ?? (validCountry ? initialCountry : handleCountry(lang));
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<RequestState>();
  const key = `${type}:${id}:${attempt}`;
  const apiKey = import.meta.env.REACT_APP_TMDB_API_KEY;
  const copy = trad[lang].movieDetails;

  useEffect(() => {
    if (!id || !apiKey?.trim()) return;
    const controller = new AbortController();
    const load = async () => {
      try {
        const { data } = await axios.get(
          `https://api.themoviedb.org/3/${type}/${id}/watch/providers`,
          { signal: controller.signal, timeout: 10000, params: { api_key: apiKey } }
        );
        if (controller.signal.aborted) return;
        if (!data?.results || typeof data.results !== "object" || Array.isArray(data.results)) {
          throw new Error("Invalid watch providers response");
        }
        setState({ key, status: "ready", offers: data.results });
      } catch {
        if (!controller.signal.aborted) setState({ key, status: "error" });
      }
    };
    void load();
    return () => controller.abort();
  }, [type, id, key, apiKey]);

  const current = state?.key === key ? state : undefined;
  const offers = current?.status === "ready" ? current.offers[country] : undefined;
  const groups = offerKinds.map(kind => ({ kind, providers: readProviders(offers?.[kind]) }))
    .filter(group => group.providers.length);
  return (
    <>
      <div className="flex w-full flex-col items-start gap-1">
        <label htmlFor="title-watch-country" className="block text-sm font-medium">{copy.selectYourLocation}</label>
        <select id="title-watch-country" value={country} onChange={(event) => setPicked(event.target.value)}
          className={`mt-1 block w-full rounded-md border-gray-300 py-2 pl-3 pr-10 text-base focus:border-primary focus:ring-0 sm:text-sm ${darkMode ? "bg-darkQuin text-gray-300" : "bg-white text-smokyBlack"}`}>
          {watchRegionsFr.map(region => (
            <option key={region.iso_3166_1} value={region.iso_3166_1}>
              {lang === "fr" ? region.native_name : region.english_name}
            </option>
          ))}
        </select>
      </div>
      <div className="my-3 h-px w-full bg-gray-300" />
      <div className="flex w-full flex-col items-center gap-3">
        {current?.status === "error" || !apiKey?.trim() ? (
          <div role="alert">
            {copy.providersUnavailable}{" "}
            {apiKey?.trim() && <button type="button" className="underline" onClick={() => setAttempt(n => n + 1)}>
              {trad[lang].bingeBuddy.retryResults}
            </button>}
          </div>
        ) : current?.status !== "ready" ? (
          <span role="status">{copy.providersLoading}</span>
        ) : groups.length ? (
          groups.map(({ kind, providers }) => (
            <section key={kind} aria-label={copy.offerKinds[kind]} className="flex w-full flex-col items-center gap-1">
              <h3 className="text-sm font-semibold">{copy.offerKinds[kind]}</h3>
              <ul className="flex w-full flex-wrap items-center justify-center gap-2">
                {providers.map(provider => (
                  <li key={provider.provider_id} className="min-w-0 break-words text-sm">
                    {provider.logo_path ? (
                      <img src={"https://image.tmdb.org/t/p/w185" + provider.logo_path}
                        className="h-12 rounded-md" alt={provider.provider_name} />
                    ) : provider.provider_name}
                  </li>
                ))}
              </ul>
            </section>
          ))
        ) : <span>{copy.noProvider}</span>}
      </div>
      {current?.status === "ready" && (
        <small className={`mt-2 text-xs ${darkMode ? "text-gray-300" : "text-smokyBlack"}`}>{copy.justWatchSource}</small>
      )}
    </>
  );
}
