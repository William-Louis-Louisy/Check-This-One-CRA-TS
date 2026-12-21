import type { AppLanguage } from "../../lang/traduction";
import trad from "../../lang/traduction";
import type { MovieDetail, ShowDetail } from "../../domain/media/details";
import { formatDateUsToFr } from "../../utils/DateFormater";

type DisplayProps<T> = { detail: T; lang: AppLanguage };

export function MovieInformation({detail, lang}: DisplayProps<MovieDetail>) {
  return <>
              {/* -------- */}
              <div className="info-parent text-sm sm:text-base">
                {/* Original title */}
                <div className="info-div1">
                  <span className="font-bold text-accentText">
                    {trad[lang].movieDetails.originalTitle}:
                  </span>
                </div>
                <div className="info-div2">{detail.originalLabel}</div>

                {/* Release date */}
                <div className="info-div3">
                  <span className="font-bold text-accentText">
                    {trad[lang].movieDetails.releaseDate}:
                  </span>
                </div>
                <div className="info-div4">
                  {lang === "fr"
                    ? detail.releaseDate ? formatDateUsToFr(detail.releaseDate) : ""
                    : detail.releaseDate}
                </div>

                {/* Runtime */}
                <div className="info-div5">
                  <span className="font-bold text-accentText">
                    {trad[lang].movieDetails.runtime}:
                  </span>
                </div>
                <div className="info-div6">{detail.runtime !== null ? detail.runtime + " min" : ""}</div>

                {/* Production country */}
                {detail.productionCountry && (
                  <>
                    <div className="info-div7">
                      <span className="font-bold text-accentText">
                        {trad[lang].movieDetails.productionCountry}:
                      </span>
                    </div>
                    <div className="info-div8">
                      {detail.productionCountry}
                    </div>
                  </>
                )}
              </div>
              {/* -------- */}

  </>;
}

export function ShowInformation({detail, lang}: DisplayProps<ShowDetail>) {
  return <>
              <div className="grid w-full grid-cols-2 grid-rows-2 gap-x-5 gap-y-1 text-sm sm:text-base">
                {/* Original title */}
                <span className="info-div1 font-bold text-accentText">
                  {trad[lang].showDetails.originalName}:
                </span>
                <span className="info-div2">{detail.originalLabel}</span>

                {/* Release date */}
                {detail.firstAirDate && (
                  <>
                    <span className="info-div3 font-bold text-accentText">
                      {trad[lang].showDetails.firstAirDate}:
                    </span>
                    <span className="info-div4">
                      {lang === "fr"
                        ? formatDateUsToFr(detail.firstAirDate)
                        : detail.firstAirDate}
                    </span>
                  </>
                )}
              </div>

              <div className="grid w-full grid-cols-2 grid-rows-3 gap-x-5 gap-y-1 text-sm sm:text-base">
                {/* Runtime */}
                {detail.episodeRuntime !== null && (
                  <>
                    <span className="info-div1 font-bold text-accentText">
                      {trad[lang].showDetails.episodeRunTime}:
                    </span>
                    <span className="info-div2">
                      {detail.episodeRuntime} min
                    </span>
                  </>
                )}

                {/* Number of episodes */}
                {Boolean(detail.numberOfEpisodes) && (
                  <>
                    <span className="info-div3 font-bold text-accentText">
                      {trad[lang].showDetails.numberOfEpisodes}:
                    </span>
                    <span className="info-div4">
                      {detail.numberOfEpisodes}
                    </span>
                  </>
                )}

                {/* Number of seasons */}
                {Boolean(detail.numberOfSeasons) && (
                  <>
                    <span className="info-div5 font-bold text-accentText">
                      {trad[lang].showDetails.numberOfSeasons}:
                    </span>
                    <span className="info-div6">{detail.numberOfSeasons}</span>
                  </>
                )}
              </div>

  </>;
}
