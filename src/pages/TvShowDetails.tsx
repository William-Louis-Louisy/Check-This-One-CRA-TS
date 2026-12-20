import { listMediaScope } from "../utils/listMediaIdentity";
import { ClipboardListIcon } from "@heroicons/react/outline";
import axios from "axios";
import React, { useCallback, useContext, useState, useEffect } from "react";
import { Link, useLocation, useParams } from "react-router";
import CastCard from "../components/Cards/CastCard";
import PageLoader from "../components/Common/PageLoader";
import AddToList from "../components/Modals/AddToList";
import CreateListForm from "../components/Modals/CreateListForm";
import Tabs from "../components/Navigation/Tabs";
import { AppContext } from "../contexts/AppContext";
import { UserContext } from "../contexts/UserContext";
import trad from "../lang/traduction";
import TitleWatchProviders from "../components/Common/TitleWatchProviders";
import { IShowDetails } from "../types/ShowDetails";
import { ISuggestedShow } from "../types/SuggestedShow";
import { formatDateUsToFr } from "../utils/DateFormater";
import { handleLang } from "../utils/RequestLanguageHandler";

function TvShowDetails() {
  // GET MOVIE ID FROM URL
  const tvParam = useParams().tvShowId;
  const watchCountry = useLocation().state?.watchCountry;
  // GET LANG FROM CONTEXT
  const { lang, darkMode } = useContext(AppContext);
  // GET USER FROM CONTEXT
  const { user } = useContext(UserContext);
  // STATES
  const [lists, setLists] = useState([]);
  const [open, setOpen] = useState(false);
  const [, setListsCount] = useState<number>(0);
  const [show, setShow] = useState<IShowDetails>();
  const [contentToList, setContentToList] = useState();
  const [contentTitle, setContentTitle] = useState("");
  const [openNewList, setOpenNewList] = useState(false);
  const [similarShows, setSimilarShows] = useState<ISuggestedShow[]>([]);
  const [loading, setLoading] = useState(true);
  const [cast, setCast] = useState([]);
  const [dataDisplayed, setDataDisplayed] = useState("informations");

  // TABS
  const tabs = [
    {
      name: trad[lang].movieDetails.informations,
      action: () => setDataDisplayed("informations"),
      current: dataDisplayed === "informations",
    },
    {
      name: trad[lang].movieDetails.cast,
      action: () => setDataDisplayed("cast"),
      current: dataDisplayed === "cast",
    },
  ];

  // GET SHOW BY ID
  const getShow = useCallback(async () => {
    if (tvParam) {
      try {
        const data = await axios.get(
          `${import.meta.env.REACT_APP_TMDB_SHOWS_URL}/${
            tvParam
          }?api_key=${import.meta.env.REACT_APP_TMDB_API_KEY}&language=${handleLang(
            lang
          )}`
        );
        setShow(data.data);
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    }
  }, [tvParam, lang]);

  // GET ALL LISTS COUNT THAT CONTAIN A PROVIDER ID
  const getListsCount = useCallback(async () => {
    if (tvParam) {
      try {
        const data = await axios.get(
          `${import.meta.env.REACT_APP_API_URL}/lists/getCountByProviderId/${encodeURIComponent(tvParam)}`,
          { params: listMediaScope("show") }
        );
        setListsCount(data.data.count);
      } catch (error) {
        console.error(error);
      }
    }
  }, [tvParam]);

  // GET SIMILAR SHOWS BY SHOW ID
  const getSimilarMovies = useCallback(async () => {
    if (tvParam) {
      try {
        const data = await axios.get(
          `${import.meta.env.REACT_APP_TMDB_SHOWS_URL}/${
            tvParam
          }/similar?api_key=${
            import.meta.env.REACT_APP_TMDB_API_KEY
          }&language=${handleLang(lang)}&page=1`
        );
        setSimilarShows(data.data.results);
      } catch (error) {
        console.error(error);
      }
    }
  }, [tvParam, lang]);

  // GET CAST BY SHOW ID
  const getCast = useCallback(async () => {
    if (tvParam) {
      try {
        const data = await axios.get(
          `${import.meta.env.REACT_APP_TMDB_SHOWS_URL}/${
            tvParam
          }/credits?api_key=${
            import.meta.env.REACT_APP_TMDB_API_KEY
          }&language=${handleLang(lang)}`
        );
        setCast(data.data.cast);
      } catch (error) {
        console.error(error);
      }
    }
  }, [tvParam, lang]);

  useEffect(() => {
    getShow();
    getSimilarMovies();
    getListsCount();
    getCast();
  }, [getShow, getListsCount, getSimilarMovies, getCast]);

  // GET LISTS BY USER ID
  const getLists = useCallback(async () => {
    try {
      const data = await axios.get(
        `${import.meta.env.REACT_APP_API_URL}/lists/getByUserId/${user?.id}?paginate=false`
      );
      setLists(data.data.results);
    } catch (error) {
      console.error(error);
    }
  }, [user?.id]);
  useEffect(() => {
    if (user?.id) getLists();
  }, [getLists, user?.id]);

  // ADD SHOW TO LIST
  const handleAddToList = (content) => {
    setOpen(true);
    setContentToList(content);
    setContentTitle(content.name);
  };

  if (loading) return <PageLoader lang={lang} darkMode={darkMode} />;

  return (
    <div
      className={`flex h-full min-h-screen w-full flex-col items-center py-16 ${
        darkMode ? "bg-darkBg" : "bg-myLightGray"
      }`}
    >
      {/*----- PAGE HEADING -----*/}
      <div className="mt-5 mb-8 flex w-full flex-col-reverse gap-4 border-b border-primary px-4 pb-3 sm:mt-8 sm:mb-8 sm:flex-row sm:items-center sm:justify-between sm:gap-0 sm:px-0 sm:pb-5 lg:w-[70%]">
        {/* TITLE */}
        <h3 className="text-xl font-medium leading-6 text-primary sm:text-2xl">
          {show?.name}
        </h3>
        <div className="mt-3 flex flex-row items-center justify-end gap-3 sm:mt-0">
          {/* LISTS COUNT */}
          {/* {listsCount > 0 && (
            <Link
              to="#"
              className="rounded-md border border-secondary px-2 py-1 sm:px-4 sm:py-2"
            >
              <span className="flex flex-row items-center gap-2 text-sm font-medium text-secondary">
                <EyeIcon
                  className="hidden h-5 w-5 sm:flex"
                  aria-hidden="true"
                />
                {trad[lang].movieDetails.thisMovieappearsIn} {listsCount}{" "}
                {listsCount > 1
                  ? trad[lang].global.lists
                  : trad[lang].global.list}
              </span>
            </Link>
          )} */}

          {/* ADD TO LIST BUTTON */}
          {user?.id && (
            <button
              className={`inline-flex items-center gap-2 rounded-md border border-transparent px-2 py-1 text-sm font-medium shadow-sm duration-150 hover:bg-primary focus:outline-none focus:ring-0  focus:ring-offset-0 sm:px-4 sm:py-2 sm:text-base ${
                darkMode
                  ? "bg-altSecondary text-darkBg"
                  : "bg-secondary text-myWhite"
              }`}
              onClick={() => handleAddToList(show)}
            >
              <ClipboardListIcon
                className="hidden h-5 w-5 sm:flex"
                aria-hidden="true"
              />
              {trad[lang].labels.addToAList}
            </button>
          )}
        </div>
      </div>

      {/*----- SHOW DETAILS -----*/}
      <div className="flex w-full flex-col items-center sm:flex-row sm:items-start lg:w-[70%]">
        <div className="mb-8 flex w-full flex-col items-center sm:mb-0 sm:w-2/5">
          {/* SHOW POSTER */}
          <img
            src={
              show?.poster_path
                ? "https://image.tmdb.org/t/p/w500" + show.poster_path
                : "/src/assets/poster.jpg"
            }
            className="w-64 rounded-md md:h-[480px] md:w-80"
            alt=""
          />

          {/* WATCH PROVIDERS */}
          <div
            className={`mt-3 flex w-80 flex-col items-center rounded-md ${
              darkMode ? "bg-darkTert text-gray-300" : "bg-[#FBFBFB]"
            }  p-3`}
          >
            {/* Title */}
            <h5 className="mb-3 w-full border-b border-primary text-lg font-medium leading-6 text-primary">
              {trad[lang].movieDetails.streamingProviders}
            </h5>
            <TitleWatchProviders key={tvParam} id={tvParam} type="tv" lang={lang}
              darkMode={darkMode} initialCountry={watchCountry} />
          </div>
        </div>

        {/* SHOW INFORMATIONS */}
        <div
          className={`flex w-[90%] flex-col items-center gap-5 ${
            darkMode ? "text-gray-300" : "text-smokyBlack"
          } sm:ml-5 sm:w-3/5 sm:items-start`}
        >
          {/* Tabs */}
          <Tabs tabs={tabs} darkMode={darkMode} />
          {/* Main Informations */}
          {dataDisplayed === "informations" && (
            <>
              <div className="grid w-full grid-cols-2 grid-rows-2 gap-x-5 gap-y-1 text-sm sm:text-base">
                {/* Original title */}
                <span className="info-div1 font-bold text-primary">
                  {trad[lang].showDetails.originalName}:
                </span>
                <span className="info-div2">{show?.original_name}</span>

                {/* Release date */}
                {show?.first_air_date && (
                  <>
                    <span className="info-div3 font-bold text-primary">
                      {trad[lang].showDetails.firstAirDate}:
                    </span>
                    <span className="info-div4">
                      {lang === "fr"
                        ? formatDateUsToFr(show?.first_air_date)
                        : show?.first_air_date}
                    </span>
                  </>
                )}
              </div>

              <div className="grid w-full grid-cols-2 grid-rows-3 gap-x-5 gap-y-1 text-sm sm:text-base">
                {/* Runtime */}
                {show?.episode_run_time?.length > 0 && show?.episode_run_time && (
                  <>
                    <span className="info-div1 font-bold text-primary">
                      {trad[lang].showDetails.episodeRunTime}:
                    </span>
                    <span className="info-div2">
                      {show?.episode_run_time[0]} min
                    </span>
                  </>
                )}

                {/* Number of episodes */}
                {show?.number_of_episodes && (
                  <>
                    <span className="info-div3 font-bold text-primary">
                      {trad[lang].showDetails.numberOfEpisodes}:
                    </span>
                    <span className="info-div4">
                      {show?.number_of_episodes}
                    </span>
                  </>
                )}

                {/* Number of seasons */}
                {show?.number_of_seasons && (
                  <>
                    <span className="info-div5 font-bold text-primary">
                      {trad[lang].showDetails.numberOfSeasons}:
                    </span>
                    <span className="info-div6">{show?.number_of_seasons}</span>
                  </>
                )}
              </div>

              {/* Genres */}
              {show?.genres && (
                <div className="flex w-full flex-col items-start text-sm sm:text-base">
                  <span className="font-bold text-primary">
                    {trad[lang].movieDetails.genres}:
                  </span>

                  <div className="mt-1 flex flex-wrap items-center gap-1 sm:gap-2">
                    {show?.genres.map((genre) => (
                      <span
                        className={`rounded-full ${
                          darkMode ? "bg-darkTert" : "bg-[#FBFBFB]"
                        } py-1 px-3 text-sm`}
                        key={`genre-${genre.id}`}
                      >
                        {genre.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Overview */}
              {show?.overview && (
                <div className="flex w-full flex-col items-start text-sm sm:text-base">
                  <span className="font-bold text-primary">
                    {trad[lang].showDetails.overview}:
                  </span>
                  <span className="italic">{show?.overview}</span>
                </div>
              )}

              {/* Similar Shows */}
              {similarShows && similarShows.length > 0 && (
                <div className="flex flex-col items-start">
                  <span className="text-sm font-bold text-primary sm:text-base">
                    {trad[lang].movieDetails.recommendations}:
                  </span>
                  <div className="flex flex-row flex-wrap items-center gap-3 sm:gap-5">
                    {similarShows?.slice(0, 12).map(
                      (show) =>
                        show?.backdrop_path && (
                          <Link
                            to={`/tvDetails/${show.id}`}
                            key={`similar-show-${show.id}`}
                          >
                            <img
                              src={
                                show?.poster_path
                                  ? "https://image.tmdb.org/t/p/w500" +
                                    show.poster_path
                                  : "/src/assets/poster.jpg"
                              }
                              className="w-24 rounded-md"
                              alt=""
                            />
                          </Link>
                        )
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Cast */}
          {dataDisplayed === "cast" && (
            <ul className="grid grid-cols-2 gap-6 sm:grid-cols-2 md:grid-cols-3">
              {cast.map((actor) => (
                <CastCard
                  key={`actor-${actor.id}`}
                  id={actor.id}
                  name={actor.name}
                  department={actor.known_for_department}
                  role={actor.character}
                  imageUrl={actor.profile_path}
                  darkMode={darkMode}
                />
              ))}
            </ul>
          )}
        </div>
      </div>
      {/* ADD TO LIST MODAL */}
      {user?.id && (
        <AddToList mediaType="show"
          open={open}
          setOpen={setOpen}
          contentToList={contentToList}
          contentTitle={contentTitle}
          lang={lang}
          user={user}
          openNewList={openNewList}
          setOpenNewList={setOpenNewList}
          lists={lists}
          darkMode={darkMode}
        />
      )}

      {/* CREATE NEW LIST */}
      {user?.id && (
        <CreateListForm
          open={open}
          setOpen={setOpen}
          openNewList={openNewList}
          setOpenNewList={setOpenNewList}
          lang={lang}
          user={user}
          refetch={getLists}
          darkMode={darkMode}
        />
      )}
    </div>
  );
}

export default TvShowDetails;
