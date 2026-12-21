import { useContext, useState } from "react";
import { Link } from "react-router";
import { ClipboardListIcon } from "@heroicons/react/outline";
import { AppContext } from "../../contexts/AppContext";
import { UserContext } from "../../contexts/UserContext";
import trad from "../../lang/traduction";
import Poster from "../../assets/poster.jpg";
import { useMediaDetails } from "../../hooks/useMediaDetails";
import { useOwnLists } from "../../hooks/useOwnLists";
import type { MediaKind } from "../../domain/bingeBuddy/models";
import { mediaDetailPath, type MediaDetail } from "../../domain/media/details";
import CastCard from "../Cards/CastCard";
import PageLoader from "../Common/PageLoader";
import LazyImage from "../Common/LazyImage";
import TitleWatchProviders from "../Common/TitleWatchProviders";
import AddToList from "../Modals/AddToList";
import CreateListForm from "../Modals/CreateListForm";
import Tabs from "../Navigation/Tabs";
import { MovieInformation, ShowInformation } from "./MediaInformation";

export default function MediaDetailsPage({kind,id,watchCountry}: {kind:MediaKind;id?:string;watchCountry?:string}) {
  const {lang,darkMode} = useContext(AppContext);
  const {user} = useContext(UserContext);
  const {status,details,cast,similar,retry} = useMediaDetails(kind,id,lang);
  const {lists,refetch} = useOwnLists(user?.id);
  const [open,setOpen] = useState(false);
  const [openNewList,setOpenNewList] = useState(false);
  const [contentToList,setContentToList] = useState<MediaDetail>();
  const [dataDisplayed,setDataDisplayed] = useState<"informations"|"cast">("informations");
  const copy = trad[lang].movieDetails;
  const tabs = [
    { name:copy.informations, action:()=>setDataDisplayed("informations"), current:dataDisplayed==="informations" },
    { name:copy.cast, action:()=>setDataDisplayed("cast"), current:dataDisplayed==="cast" },
  ];
  if(status==="loading") return <PageLoader lang={lang} darkMode={darkMode}/>;
  if(status==="error" || !details) {
    return <div className={`flex min-h-screen w-full flex-col items-center justify-center gap-3 px-4 ${darkMode?"bg-darkBg text-gray-300":"bg-myLightGray text-smokyBlack"}`}>
      <p role="alert">{copy.detailsUnavailable}</p>
      <button type="button" className={`rounded-md px-4 py-2 text-sm font-medium hover:bg-primary ${darkMode?"bg-altSecondary text-darkBg":"bg-secondary text-myWhite"}`}
        onClick={retry}>{trad[lang].bingeBuddy.retryResults}</button>
    </div>;
  }
  const visibleSimilar = similar.slice(0,12).filter(item=>kind==="movie"?item.posterPath:item.backdropPath);
  return (
    <div className={`flex h-full min-h-screen w-full flex-col items-center py-16 ${darkMode ? "bg-darkBg" : "bg-myLightGray"}`}>
      <div className="mt-5 mb-8 flex w-full flex-col-reverse gap-4 border-b border-primary px-4 pb-3 sm:mt-8 sm:mb-8 sm:flex-row sm:items-center sm:justify-between sm:gap-0 sm:px-0 sm:pb-5 lg:w-[70%]">
        <h1 className="text-xl font-medium leading-6 text-accentText sm:text-2xl">{details.label}</h1>
        <div className="mt-3 flex flex-row items-center justify-end gap-3 sm:mt-0">
          {!!user?.id && (
            <button type="button" className={`inline-flex items-center gap-2 rounded-md border border-transparent px-2 py-1 text-sm font-medium shadow-sm duration-150 hover:bg-primary focus:outline-none focus:ring-0  focus:ring-offset-0 sm:px-4 sm:py-2 sm:text-base ${darkMode ? "bg-altSecondary text-darkBg" : "bg-secondary text-myWhite"}`}
              onClick={()=>{setContentToList(details);setOpen(true);}}>
              <ClipboardListIcon className="hidden h-5 w-5 sm:flex" aria-hidden="true"/>
              {trad[lang].labels.addToAList}
            </button>
          )}
        </div>
      </div>
      <div className="flex w-full flex-col items-center sm:flex-row sm:items-start lg:w-[70%]">
        <div className="mb-8 flex w-full flex-col items-center sm:mb-0 sm:w-2/5">
          <img src={details.poster_path ? "https://image.tmdb.org/t/p/w500"+details.poster_path : Poster}
            className="w-64 rounded-md md:h-[480px] md:w-80" alt=""/>
          <div className={`mt-3 flex w-80 flex-col items-center rounded-md ${darkMode ? "bg-darkTert text-gray-300" : "bg-[#FBFBFB]"}  p-3`}>
            <h2 className="mb-3 w-full border-b border-primary text-lg font-medium leading-6 text-accentText">{copy.streamingProviders}</h2>
            <TitleWatchProviders key={kind+":"+id} id={id} type={kind} lang={lang} darkMode={darkMode} initialCountry={watchCountry}/>
          </div>
        </div>
        <div className={`flex w-[90%] flex-col items-center gap-5 ${darkMode ? "text-gray-300" : "text-smokyBlack"} sm:ml-5 sm:w-3/5 sm:items-start`}>
          <Tabs tabs={tabs} darkMode={darkMode} lang={lang}/>
          {dataDisplayed==="informations" && <>
            {details.kind==="movie"?<MovieInformation detail={details} lang={lang}/>:<ShowInformation detail={details} lang={lang}/>}
            {(kind==="tv" || details.genres.length>0) && (
              <div className="flex w-full flex-col items-start text-sm sm:text-base">
                <span className="font-bold text-accentText">{copy.genres}:</span>
                <div className="mt-1 flex flex-wrap items-center gap-1 sm:gap-2">
                  {details.genres.map(genre=><span key={"genre-"+genre.id} className={`rounded-full ${darkMode ? "bg-darkTert" : "bg-[#FBFBFB]"} py-1 px-3 text-sm`}>{genre.name}</span>)}
                </div>
              </div>
            )}
            {details.overview && (
              <div className="flex w-full flex-col items-start text-sm sm:text-base">
                <span className="font-bold text-accentText">{kind==="movie"?copy.overview:trad[lang].showDetails.overview}:</span>
                <span className="italic">{details.overview}</span>
              </div>
            )}
            {similar.length>0 && (
              <div className="flex flex-col items-start">
                <span className="text-sm font-bold text-accentText sm:text-base">{copy.recommendations}:</span>
                <div className="flex flex-row flex-wrap items-center gap-3 sm:gap-5">
                  {visibleSimilar.map(item=><Link key={kind+"-"+item.id} to={mediaDetailPath(kind,item.id)} aria-label={item.label || (lang === "fr" ? `Fiche du média ${item.id}` : `Media details ${item.id}`)}>
                    <LazyImage src={item.posterPath?"https://image.tmdb.org/t/p/w500"+item.posterPath:Poster} fallbackSrc={Poster} className="aspect-[2/3] w-24 rounded-md object-cover" alt=""/>
                  </Link>)}
                </div>
              </div>
            )}
          </>}
          {dataDisplayed==="cast" && <ul className="grid grid-cols-2 gap-6 sm:grid-cols-2 md:grid-cols-3">
            {cast.map(actor=><CastCard key={"actor-"+actor.id} id={actor.id} name={actor.name}
              department={actor.department} role={actor.character} imageUrl={actor.profilePath} darkMode={darkMode} lang={lang}/>)}
          </ul>}
        </div>
      </div>
      {!!user?.id && <>
        <AddToList mediaType={kind==="movie"?"movie":"show"} open={open} setOpen={setOpen}
          contentToList={contentToList} contentTitle={contentToList?.label} lang={lang} user={user}
          openNewList={openNewList} setOpenNewList={setOpenNewList} lists={lists} darkMode={darkMode}/>
        <CreateListForm open={open} setOpen={setOpen} openNewList={openNewList}
          setOpenNewList={setOpenNewList} lang={lang} user={user} refetch={refetch} darkMode={darkMode}/>
      </>}
    </div>
  );
}
