import axios from "axios";
import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  HeartIcon,
  PencilAltIcon,
  TrashIcon,
} from "@heroicons/react/solid";
import Slider from "../Common/Slider";
import ContentCard from "../Cards/ContentCard";
import { typeToIcon } from "../../utils/TypeToIcon";
import { toast } from "react-toastify";
import trad from "../../lang/traduction";
import { Link, useLocation } from "react-router";
import CreatorDisplayCard from "../Modals/CreatorDisplayCard";
import DeleteConfirmation from "../Modals/DeleteConfirmation";
import LikesModal from "../Modals/LikesModal";
import ActionPannelMobile from "../Common/ActionPannelMobile";
import { ICreator } from "../../types/List";
import { ShareIcon } from "@heroicons/react/outline";
import ShareModal from "../Modals/ShareModal";

interface IListToDelete {
  id: number;
}

function ListDisplay({ list, lang, user, refetch, darkMode }) {
  // PATH NAME
  const location = useLocation();
  const pathName = location.pathname;

  // LIST CREATOR
  const [creator, setCreator] = useState<ICreator>();
  const [creatorModal, setCreatorModal] = useState(false);

  // DELETE LIST MODAL
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [listToDelete, setListToDelete] = useState<IListToDelete>();

  // LIKES MODAL
  const [openLikesModal, setOpenLikesModal] = useState(false);

  // SHARE MODAL
  const [openShareModal, setOpenShareModal] = useState(false);
  const creatorId = list?.creator_id;

  // HANDLE DELETE LIST
  const handleDeleteList = async () => {
    if (user) {
      try {
        await axios.delete(`${import.meta.env.REACT_APP_API_URL}/list/${list?.id}`);
        toast.success(`${trad[lang].toasts.success.listDeleted}`, {
          position: "top-right",
          autoClose: 2500,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: false,
          theme: darkMode ? "dark" : "light",
        });
      } catch (error) {
        console.error(error);
        toast.error(`${trad[lang].toasts.listDeletedError}`, {
          position: "top-right",
          autoClose: 2500,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: false,
          theme: darkMode ? "dark" : "light",
        });
      } finally {
        refetch();
      }
    }
  };

  // GET USER BY ID
  const getUserById = useCallback(async () => {
    if (creatorId) {
      try {
        const data = await axios.get(
          `${import.meta.env.REACT_APP_API_URL}/user/${creatorId}`
        );
        setCreator(data.data.user);
      } catch (error) {
        console.error(error);
      }
    }
  }, [creatorId]);

  // LIST LIKES MANAGEMENT
  const handleLikes = async () => {
    if (user) {
      try {
        await axios.put(
          `${import.meta.env.REACT_APP_API_URL}/list/${list?.id}/like/${user}`
        );
        refetch();
      } catch (error) {
        console.error(error);
      }
    }
  };

  useEffect(() => {
    getUserById();
  }, [getUserById]);

  // OPEN MODAL
  const openModal = (id: IListToDelete) => {
    setListToDelete(id);
    setOpenDeleteModal(true);
  };

  // HANDLE OPEN LIKES MODAL
  const handleOpenLikesModal = (list) => {
    if (list.liked_by.length > 0) {
      setOpenLikesModal(true);
    }
  };

  // CHECK IF USER LIKED THE LIST
  const isLiked = list?.liked_by?.find((userLike) => userLike.id === user);

  return (
    <div
      className={`flex w-full flex-col sm:rounded-md ${
        darkMode ? "bg-darkQuin" : "bg-myWhite"
      } pl-3 pr-3 pb-3 pt-3 shadow-md sm:pt-6 md:mx-4`}
    >
      {/* HEADING */}
      <div className="flex flex-row items-center justify-between sm:ml-6 sm:mr-3">
        {/* Title */}
        <Link
          to={`/listDetails/${list.id}`}
          className={`flex flex-row items-center gap-2 duration-150 hover:text-primary sm:gap-4 ${
            darkMode ? "text-altSecondary" : "text-secondary"
          }`}
        >
          <div>{typeToIcon(list.type)}</div>
          <h4 className="truncate text-base">{list.title}</h4>
        </Link>

        {/* Creator */}
        <div className="flex flex-row items-center">
          {pathName !== "/userLists" && creator && (
            <span className="flex flex-row items-center gap-3">
              <button
                onClick={() => setCreatorModal(true)}
                className={`flex flex-row items-center text-sm duration-150 hover:text-primary ${
                  darkMode ? "text-altSecondary" : "text-secondary"
                }`}
              >
                {creator.avatar ? (
                  <img
                    className="h-6 w-6 rounded-full object-cover sm:h-8 sm:w-8"
                    src={creator.avatar}
                    alt=""
                  />
                ) : (
                  creator?.user_name && (
                    <div className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-secondary text-sm sm:h-8 sm:w-8 sm:text-base">
                      <p className="text-center text-xl text-myWhite">
                        {creator?.user_name[0].toUpperCase()}
                      </p>
                    </div>
                  )
                )}
              </button>
            </span>
          )}

          {/* Creator action pannel */}
          {user === list.creator_id && (
            <>
              <ActionPannelMobile
                link={`/listEdition/${list.id}`}
                action={() => openModal(list.id)}
                linkLabel={trad[lang].labels.editList}
                actionLabel={trad[lang].labels.deleteList}
                linkIcon={<PencilAltIcon className="h-4 w-4" />}
                actionIcon={<TrashIcon className="h-4 w-4 text-red-600" />}
                darkMode={darkMode}
              />
            </>
          )}
        </div>
      </div>
      <p
        className={`my-4 text-sm italic ${
          darkMode ? "text-gray-300" : "text-myBlack"
        } sm:ml-8`}
      >
        "{list.description}"
      </p>

      {/* SLIDER */}
      <Slider
        content={list.content.map((c: any, index: number) => (
          <ContentCard
            key={`card-${index}`}
            data={c}
            lang={lang}
            userId={user}
            refetch={refetch}
          />
        ))}
        sliderId={list.id}
        leftButton={
          <ChevronLeftIcon
            className={`h-8 ${
              darkMode ? "text-altSecondary" : "text-secondary"
            }`}
          />
        }
        rightButton={
          <ChevronRightIcon
            className={`h-8 ${
              darkMode ? "text-altSecondary" : "text-secondary"
            }`}
          />
        }
        leftStepValue={200}
        rightStepValue={200}
      />

      {/* SOCIAL */}
      <div className="flex w-full flex-row items-center justify-between pt-3 sm:px-4 sm:py-3">
        {/* Likes */}
        <div className="flex flex-row items-center gap-2">
          <button type="button" className="" onClick={() => handleLikes()}>
            <HeartIcon
              className={`h-w-6 w-6 ${
                isLiked ? "text-red-600" : "text-myGray"
              } ${list.liked_by ? "" : "text-red-600"}`}
            />
          </button>
          <button
            className="-mb-[2px]"
            type="button"
            onClick={() => handleOpenLikesModal(list)}
          >
            <p
              className={`text-sm font-medium ${
                darkMode ? "text-gray-300" : "text-myBlack"
              }`}
            >
              {list.likes} {trad[lang].global.likes}
            </p>
          </button>
        </div>

        <div className="flex flex-row items-center gap-6">
          {/* Tags */}
          <div className="flex flex-row items-center gap-2">
            {list.tags &&
              list.tags.length > 0 &&
              list.tags.slice(0, 1).map((tag: any, index: number) => (
                <div
                  key={tag.name}
                  className={`flex items-center gap-2 rounded-md px-2 py-1 ${
                    darkMode
                      ? "bg-darkSec text-gray-300"
                      : "bg-gray-100 text-smokyBlack"
                  }`}
                >
                  <span className="text-sm">
                    {lang === "en" ? tag.name : tag.name_fr}
                  </span>
                </div>
              ))}
          </div>

          {/* Share */}
          <div className="flex flex-row items-center gap-2">
            <button
              type="button"
              className="flex flex-row items-center gap-2"
              onClick={() => setOpenShareModal(true)}
            >
              <ShareIcon
                className={`h-6 w-6 duration-150 hover:text-primary ${
                  darkMode ? "text-altSecondary" : "text-secondary"
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* CREATOR MODAL */}
      {creator && (
        <CreatorDisplayCard
          open={creatorModal}
          setOpen={setCreatorModal}
          creator={creator}
          lang={lang}
          darkMode={darkMode}
        />
      )}

      {/* DELETE CONFIRMATION MODAL */}
      <DeleteConfirmation
        open={openDeleteModal}
        setOpen={setOpenDeleteModal}
        action={handleDeleteList}
        elementToDelete={listToDelete}
        label={trad[lang].listEdition.deleteList}
        description={trad[lang].listEdition.deleteListConfirmation}
        cancelLabel={trad[lang].listEdition.cancel}
        confirmLabel={trad[lang].listEdition.delete}
        darkMode={darkMode}
      />

      {/* LIKES MODAL */}
      <LikesModal
        lang={lang}
        likes={list.liked_by}
        open={openLikesModal}
        setOpen={setOpenLikesModal}
        darkMode={darkMode}
      />

      {/* SHARE MODAL */}
      <ShareModal
        lang={lang}
        open={openShareModal}
        setOpen={setOpenShareModal}
        darkMode={darkMode}
        qrCode={list.qrCodeDataURL}
        listData={list}
      />
    </div>
  );
}

export default ListDisplay;
