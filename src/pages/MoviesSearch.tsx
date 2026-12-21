import { useCatalogueSearch } from "../hooks/useCatalogueSearch";
import { useOwnLists } from "../hooks/useOwnLists";
import trad from "../lang/traduction";
import { SearchIcon } from "@heroicons/react/solid";
import { AppContext } from "../contexts/AppContext";
import MovieCard from "../components/Cards/MovieCard";
import { UserContext } from "../contexts/UserContext";
import AddToList from "../components/Modals/AddToList";
import { useContext, useState } from "react";
import CreateListForm from "../components/Modals/CreateListForm";
import { XIcon } from "@heroicons/react/outline";
import PageLoader from "../components/Common/PageLoader";
import { scrollToTop } from "../utils/UsefullFunctions";

function MoviesSearch() {
  const { lang, darkMode } = useContext(AppContext);
  const { user } = useContext(UserContext);
  const { lists: lists, refetch: getLists } = useOwnLists(user?.id);
  const [open, setOpen] = useState(false);
  const [contentToList, setContentToList] = useState<{id:number;poster_path:string|null}>();
  const [contentTitle, setContentTitle] = useState("");
  const [openNewList, setOpenNewList] = useState(false);

  const { query, setQuery, page, setPage, pending, initialLoading: loading, providerError, items: moviesData, totalPages } = useCatalogueSearch("movie", lang);

  const handleAddToList = (content) => {
    setOpen(true);
    setContentToList(content);
    setContentTitle(content.title);
  };



  if (loading) {
    return <PageLoader lang={lang} darkMode={darkMode} />;
  }

  return (
    <div
      className={`flex h-full min-h-screen flex-col items-center ${
        darkMode ? "bg-darkBg" : "bg-myLightGray"
      } py-16`}
    >
      {/*----- PAGE HEADING -----*/}
      <div className="mt-8 w-full border-b border-primary px-4 pb-5 sm:flex sm:items-center sm:justify-between lg:w-[70%] lg:px-0">
        {/* TITLE */}
        <h3 className="text-lg font-medium leading-6 text-accentText">
          {trad[lang].pageTitles.moviesSearch}
        </h3>
        <div className="mt-3 sm:mt-0 sm:ml-4">
          {/* SEARCH BAR */}
          <div className="flex w-full items-center justify-center sm:px-2 md:w-[400px] lg:justify-end">
            <div className="w-full max-w-lg lg:max-w-xl">
              <label htmlFor="search" className="sr-only">
                {trad[lang].placeholders.searchMovies}
              </label>
              <div className="relative">
                <span aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3"
                >
                  <SearchIcon
                    className="h-5 w-5 text-myGray"
                    aria-hidden="true"
                  />
                </span>
                <input
                  id="search"
                  name="search"
                  className={`block w-full rounded-md border border-myGray ${
                    darkMode
                      ? "bg-darkQuin text-gray-300 focus:border-darkTert"
                      : "bg-myWhite focus:border-myGray"
                  } py-2 pl-10 pr-3 leading-5 placeholder-myGray focus:outline-none focus:ring-0 sm:text-sm`}
                  placeholder={trad[lang].placeholders.searchMovies}
                  type="text"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                <button
                  className="absolute inset-y-0 right-0 flex cursor-pointer items-center pr-3"
                  type="button" aria-label={lang === "fr" ? "Effacer la recherche" : "Clear search"}
                  onClick={() => setQuery("")}
                >
                  <XIcon className="h-5 w-5 text-myGray" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RESULTS */}
      {pending && <p role="status" className={darkMode ? "text-gray-300" : "text-gray-700"}>{trad[lang].global.loading}</p>}
      {providerError && (
        <p role="status">{lang === "fr" ? "La recherche est momentanément indisponible." : "Search is temporarily unavailable."}</p>
      )}
      {moviesData.length > 0 ? (
        <div className="flex w-full flex-col items-center gap-8 sm:my-12 md:flex-row md:flex-wrap md:justify-center md:gap-10 lg:w-3/5 lg:min-w-[900px]">
          {moviesData?.map((movie) => (
            <MovieCard
              key={movie.id}
              movie={movie}
              lang={lang}
              user={user}
              darkMode={darkMode}
              handleAddToList={handleAddToList}
            />
          ))}
        </div>
      ) : !providerError && !pending ? (
        <p
          className={`${
            darkMode ? "text-gray-300" : "text-gray-700"
          } text-lg font-medium`}
        >
          {trad[lang].global.noResults}
        </p>
      ) : null}

      {/* PAGINATION */}
      {(page > 1 || totalPages > 1) && (
        <div className="flex w-full flex-row items-center justify-between lg:w-3/5">
          {/* Previous button */}
          <button
            disabled={pending || page === 1}
            className={`${
              pending || page === 1
                ? "cursor-not-allowed text-gray-300"
                : darkMode
                ? "text-altSecondary hover:text-accentText"
                : "text-secondary hover:text-accentText"
            } ${
              darkMode ? "bg-darkTert" : "bg-myWhite"
            } rounded-l-md px-4 py-2 focus:outline-none focus:ring-0 focus:ring-transparent focus:ring-offset-0`}
            onClick={() => {setPage(page - 1); scrollToTop();}}
          >
            {trad[lang].global.previous}
          </button>

          <span
            className={`${
              darkMode
                ? "bg-darkTert text-altSecondary"
                : "bg-myWhite text-secondary"
            } h-10 border-t border-b px-4 py-2`}
          >
            {page}
          </span>

          {/* Next button */}
          <button
            disabled={pending || page >= totalPages}
            className={`${
              pending || page >= totalPages
                ? "cursor-not-allowed text-gray-300"
                : darkMode
                ? "text-altSecondary hover:text-accentText"
                : "text-secondary hover:text-accentText"
            } ${
              darkMode ? "bg-darkTert" : "bg-myWhite"
            } rounded-r-md px-4 py-2 focus:outline-none focus:ring-0 focus:ring-transparent focus:ring-offset-0`}
            onClick={() => {
              setPage(page + 1);
              scrollToTop();
            }}
          >
            {trad[lang].global.next}
          </button>
        </div>
      )}

      {/* ADD TO LIST MODAL */}
      {user?.id && (
        <AddToList mediaType="movie"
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

export default MoviesSearch;
