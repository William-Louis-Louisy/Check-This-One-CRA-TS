import type { AppLanguage } from "../../lang/traduction";
import type { DiscoveryTitle } from "../../domain/bingeBuddy/discovery";
import { Link } from "react-router";
import trad from "../../lang/traduction";
import LazyImage from "../Common/LazyImage";
import Poster from "../../assets/poster.jpg";
import ResultsPagination from "./ResultsPagination";
import { Dispatch, SetStateAction } from "react";
import useRecommendations from "../../hooks/useRecommendations";
import { buddyPrimary, buddySecondary } from "./actionStyles";
import { IBuddyForm, defaultBuddyForm } from "../../contexts/AppContext";

interface IResultsDisplayProps {
  lang: AppLanguage;
  darkMode: boolean;
  results: DiscoveryTitle[];
  page: number;
  totalPages: number;
  buddyForm: IBuddyForm;
  isFinished: boolean;
  setCurrentStep: Dispatch<SetStateAction<number>>;
  setBuddyForm: Dispatch<SetStateAction<IBuddyForm>>;
  setIsFinished: Dispatch<SetStateAction<boolean>>;
  setResults: Dispatch<SetStateAction<DiscoveryTitle[]>>;
  onEdit: () => void;
  setPage: Dispatch<SetStateAction<number>>;
}

function ResultsDisplay({
  lang,
  darkMode,
  results,
  page,
  totalPages,
  buddyForm,
  isFinished,
  setCurrentStep,
  setBuddyForm,
  setIsFinished,
  setResults,
  setPage,
  onEdit,
}: IResultsDisplayProps) {
  // HANDLE RESET
  const handleReset = () => {
    setCurrentStep(1);
    setBuddyForm((previous) => ({ ...defaultBuddyForm, userLocation: previous.userLocation }));
    setIsFinished(false);
    setResults([]);
    setPage(1);
  };

  const apiKey = import.meta.env.REACT_APP_TMDB_API_KEY;
  const { status, retry } = useRecommendations(apiKey, isFinished);
  const copy = trad[lang].bingeBuddy;

  if (!isFinished) return null;

  return (
    <div className="flex w-full flex-col items-center">
      <div className="flex w-full flex-wrap items-center gap-2 px-4 sm:justify-end md:px-0">
        <button type="button" onClick={onEdit} className={buddyPrimary(darkMode)}>
          {copy.editSearch}
        </button>
        <button type="button" onClick={handleReset} className={buddySecondary(darkMode)}>
          {copy.newSearch}
        </button>
      </div>
      {status === "ready" && <span role="status" className="sr-only">{lang === "fr" ? `Page ${page} : ${results.length} résultat(s)` : `Page ${page}: ${results.length} result(s)`}</span>}
      <div className="my-4 flex flex-row flex-wrap items-center justify-center gap-3">
        {status === "loading" || status === "idle" ? (
          <p role="status">{copy.loadingResults}</p>
        ) : status === "error" ? (
          <div className="flex flex-col items-center gap-3">
            <p role="alert">{copy.resultsUnavailable}</p>
            <button type="button" className={buddyPrimary(darkMode)} onClick={retry}>
              {copy.retryResults}
            </button>
          </div>
        ) : results.length > 0 ? (
          results.map((result) => (
            <Link
              key={result.id}
              state={{ watchCountry: buddyForm.userLocation }}
              to={
                buddyForm.type === "movie"
                  ? `/movieDetails/${result.id}`
                  : `/tvDetails/${result.id}`
              }
            >
              <LazyImage
                src={
                  result.poster_path
                    ? "https://image.tmdb.org/t/p/w500" + result.poster_path
                    : Poster
                }
                className="h-40 w-[107px] rounded-md md:h-60 md:w-40"
                fallbackSrc={Poster}
                alt={result.title || result.name || result.original_title || result.original_name || (lang === "fr" ? `Fiche du média ${result.id}` : `Media details ${result.id}`)}
              />
            </Link>
          ))
        ) : (
          <p
            className={`italic ${
              darkMode ? "text-gray-300" : "text-smokyBlack"
            }`}
          >
            {trad[lang].bingeBuddy.noResults}
          </p>
        )}
      </div>
      {/* PAGINATION */}
      {status === "ready" && <ResultsPagination
        page={page}
        totalPages={totalPages}
        setPage={setPage}
        darkMode={darkMode}
        lang={lang}
      />}
    </div>
  );
}

export default ResultsDisplay;
