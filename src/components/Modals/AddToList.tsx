import type { ListMediaType } from "../../utils/listMediaIdentity";
import { contentForList, ListOption, ListSelectionContent, toggleListSelection } from "../../domain/lists/selection";
import type { AppLanguage } from "../../lang/traduction";
import type { Dispatch, SetStateAction } from "react";
import { Fragment, useEffect, useRef, useState } from "react";
import { Dialog, Transition } from "@headlessui/react";
import { ClipboardListIcon } from "@heroicons/react/outline";
import trad from "../../lang/traduction";
import axios from "axios";
import { toast } from "react-toastify";

type Props = {
  open:boolean;
  setOpen:Dispatch<SetStateAction<boolean>>;
  contentToList?:ListSelectionContent;
  mediaType:ListMediaType;
  contentTitle?:string;
  lang:AppLanguage;
  user?:{id:number}; // retained for existing call sites
  openNewList?:boolean;
  setOpenNewList:Dispatch<SetStateAction<boolean>>;
  lists:ListOption[];
  darkMode:boolean;
};

function AddToList({open,setOpen,contentToList,mediaType,contentTitle,lang,user,setOpenNewList,lists,darkMode}: Props) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const [selectedList, setSelectedList] = useState<number[]>([]);
  useEffect(()=>setSelectedList([]),[user?.id]);

  // HANDLE CLOSE MODAL
  const handleClose = () => {
    setSelectedList([]);
    setOpen(false);
  };

  // HANDLE OPEN SECOND MODAL
  const handleOpenNewList = () => {
    handleClose();
    setTimeout(() => {
      setOpenNewList(true);
    }, 500);
  };

  // FOR EACH LIST, ADD CONTENT TO LIST
  const handleAddContentToList = async (listId:number) => {
    try {
      if (!contentToList || !contentTitle) throw new Error("Missing media");
      await axios.put(`${import.meta.env.REACT_APP_API_URL}/${listId}/content`,
        contentForList(mediaType, contentToList, contentTitle));
      toast.success(`${trad[lang].toasts.success.contentAddedToList}`, {
        position: "top-right",
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: false,
        theme: darkMode ? "dark" : "light",
      });
    } catch (error) {
      toast.error(`${trad[lang].toasts.error.contentAddedToListError}`, {
        position: "top-right",
        autoClose: 5000,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: false,
        theme: darkMode ? "dark" : "light",
      });
    }
  };

  // HANDLE ADD CONTENT TO LIST
  const handleAddContent = () => {
    const available = new Set(lists.map(list=>list.id));
    const validSelection = selectedList.filter(id=>available.has(id));
    if (validSelection.length === 0) return;
    validSelection.forEach(list => { void handleAddContentToList(list); });
    handleClose();
  };

  return (
    <Transition.Root show={open} as={Fragment}>
      <Dialog
        as="div"
        className="fixed inset-0 z-10 overflow-y-auto"
        initialFocus={cancelButtonRef}
        onClose={handleClose}
      >
        <div className="flex min-h-screen flex-col items-center justify-end pt-4 text-center sm:block sm:p-0">
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <Dialog.Overlay
              className={`fixed inset-0 bg-opacity-75 transition-opacity ${
                darkMode ? "bg-gray-900" : "bg-gray-500"
              }`}
            />
          </Transition.Child>

          {/* This element is to trick the browser into centering the modal contents. */}
          <span
            className="hidden sm:inline-block sm:h-screen sm:align-middle"
            aria-hidden="true"
          >
            &#8203;
          </span>
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
            enterTo="opacity-100 translate-y-0 sm:scale-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100 translate-y-0 sm:scale-100"
            leaveTo="opacity-0 translate-y-4 sm:translate-y-0 sm:scale-95"
          >
            <div
              className={`relative inline-block max-h-[95%] w-full transform overflow-hidden rounded-lg px-4 pt-5 pb-4 text-left shadow-xl transition-all sm:my-8 sm:w-full sm:max-w-lg sm:p-6 sm:align-middle ${
                darkMode ? "bg-darkTert" : "bg-myWhite"
              }`}
            >
              <div>
                <div className="mx-auto hidden h-12 w-12 items-center justify-center rounded-full bg-primary sm:flex">
                  <ClipboardListIcon
                    className={`h-6 w-6 ${
                      darkMode ? "text-darkQuin" : "text-myWhite"
                    }`}
                    aria-hidden="true"
                  />
                </div>
                <div className="mt-3 text-center sm:mt-5">
                  <Dialog.Title
                    as="h3"
                    className={`font-medium leading-6 sm:text-lg ${
                      darkMode ? "text-gray-300" : "text-gray-900"
                    }`}
                  >
                    {trad[lang].modals.add} : {contentTitle}
                  </Dialog.Title>
                  <div className="my-4 h-[1px] w-full bg-gray-200"></div>
                  <div className="mt-2">
                    <fieldset>
                      <legend className="sr-only">{trad[lang].modals.lists}</legend>
                      <div className="flex w-full flex-row items-center justify-between">
                        <span aria-hidden="true"
                          className={`w-full text-left text-lg font-medium ${
                            darkMode ? "text-gray-300" : "text-gray-900"
                          }`}
                        >
                          {trad[lang].modals.lists} :
                        </span>
                        <button
                          onClick={() => handleOpenNewList()}
                          className={`whitespace-nowrap rounded-md border px-3 py-2 text-sm ${
                            darkMode
                              ? "border-altSecondary bg-darkTert text-altSecondary"
                              : "border-secondary bg-myWhite text-secondary"
                          } duration-150 hover:border-primary hover:text-accentText sm:px-4 sm:text-base`}
                        >
                          {trad[lang].modals.createNewList}
                        </button>
                      </div>

                      <div className="card mt-4 max-h-[208px] divide-y divide-gray-200 overflow-y-scroll border-t border-b border-gray-200">
                        {lists.map((item) => (
                          <div
                            key={item.id}
                            className="relative flex items-start py-4 "
                          >
                            <div className="min-w-0 flex-1 text-sm">
                              <label
                                htmlFor={`item-${item.id}`}
                                className={`select-none font-medium ${
                                  darkMode ? "text-gray-300" : "text-gray-700"
                                }`}
                              >
                                {item.title}
                              </label>
                            </div>
                            <div className="ml-3 flex h-5 items-center">
                              <input
                                id={`item-${item.id}`}
                                name={`item-${item.id}`}
                                type="checkbox"
                                className={`mr-4 h-4 w-4 rounded-sm focus:ring-0 focus:ring-offset-0 ${
                                  darkMode
                                    ? "border-altSecondary bg-darkQuin text-accentText"
                                    : "border-secondary bg-myWhite text-accentText"
                                }}`}
                                checked={selectedList.includes(item.id)}
                                onChange={event => {
                                  const checked=event.target.checked;
                                  setSelectedList(previous=>toggleListSelection(previous,item.id,checked));
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </fieldset>
                  </div>
                </div>
              </div>
              <div className="mt-5 sm:mt-6 sm:grid sm:grid-flow-row-dense sm:grid-cols-2 sm:gap-3">
                <button
                  type="button"
                  className={`inline-flex w-full justify-center rounded-md border border-transparent px-4 py-2 text-sm font-medium shadow-sm hover:bg-primary focus:outline-none  focus:ring-0 focus:ring-offset-0 sm:col-start-2 sm:text-base ${
                    darkMode
                      ? "bg-altSecondary text-darkTert"
                      : "bg-secondary text-myWhite"
                  }`}
                  onClick={() => handleAddContent()}
                >
                  {trad[lang].modals.add}
                </button>
                <button
                  type="button"
                  className={`mt-3 inline-flex w-full justify-center rounded-md border px-4 py-2 text-sm font-medium shadow-sm focus:outline-none  focus:ring-0 focus:ring-offset-0 sm:col-start-1 sm:mt-0 sm:text-base ${
                    darkMode
                      ? "border-altSecondary bg-darkTert text-altSecondary hover:bg-darkSec"
                      : "border-secondary bg-myWhite text-secondary hover:bg-gray-100"
                  }`}
                  onClick={() => handleClose()}
                  ref={cancelButtonRef}
                >
                  {trad[lang].modals.cancel}
                </button>
              </div>
            </div>
          </Transition.Child>
        </div>
      </Dialog>
    </Transition.Root>
  );
}

export default AddToList;
