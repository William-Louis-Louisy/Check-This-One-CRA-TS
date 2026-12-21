import type { ChangeEvent, Dispatch, SetStateAction } from "react";
import type { AppLanguage } from "../../lang/traduction";
import { appendTag, ListTag } from "../../domain/lists/selection";
import axios from "axios";
import { toast } from "react-toastify";
import trad from "../../lang/traduction";
import { tagsList } from "../../utils/TagsList";
import { Fragment, useRef, useState } from "react";
import { Dialog, Transition } from "@headlessui/react";
import { ClipboardListIcon, XIcon } from "@heroicons/react/outline";

type Props = {
  openNewList:boolean; setOpenNewList:Dispatch<SetStateAction<boolean>>;
  lang:AppLanguage; user:{id:number};
  open:boolean; setOpen:Dispatch<SetStateAction<boolean>>;
  refetch?:()=>void | Promise<void>; darkMode:boolean;
};
type NewListForm={title:string;description:string;tags:ListTag[]};
function CreateListForm({openNewList,setOpenNewList,lang,user,setOpen,refetch,darkMode}:Props) {
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const [newListForm, setNewListForm] = useState<NewListForm>({title:"",description:"",tags:[]});

  // ON CLOSE MODAL
  const onClose = () => {
    setNewListForm({
      title: "",
      description: "",
      tags: [],
    });
    setOpenNewList(false);
  };

  // OPEN SECOND MODAL
  const openSecondModal = () => {
    onClose();
    setTimeout(() => {
      setOpen(true);
    }, 500);
  };

  // POST NEW LIST
  const postNewList = async () => {
    try {
      await axios.post(
        `${import.meta.env.REACT_APP_API_URL}/list/create/${user?.id}`,
        newListForm
      );
      toast.success(`${trad[lang].toasts.success.listCreated}`, {
        position: "top-right",
        autoClose: 2500,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: false,
        theme: darkMode ? "dark" : "light",
      });
      openSecondModal();
      refetch?.();
    } catch (error) {
      toast.error(`${trad[lang].toasts.error.listCreatedError}`, {
        position: "top-right",
        autoClose: 2500,
        hideProgressBar: false,
        closeOnClick: true,
        pauseOnHover: false,
        theme: darkMode ? "dark" : "light",
      });
    }
  };

  const handleTagSelect = (event: ChangeEvent<HTMLSelectElement>) => {
    const tag = tagsList.find(item=>item.name === event.target.value);
    setNewListForm(previous=>({...previous,tags:appendTag(previous.tags,tag)}));
  };

  return (
    <Transition.Root show={openNewList} as={Fragment}>
      <Dialog
        as="div"
        className="fixed inset-0 z-10 overflow-y-auto"
        initialFocus={cancelButtonRef}
        onClose={onClose}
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
              className={`relative mt-16 inline-block max-h-[95%] w-full transform overflow-hidden rounded-lg px-4 pt-5 pb-4 text-left shadow-xl transition-all sm:w-full sm:max-w-lg sm:p-6 sm:align-middle ${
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
                    {trad[lang].listEdition.createANewList}
                  </Dialog.Title>
                  <div className="mt-2">
                    <fieldset>
                      {/* NEW LIST FORM */}
                      <div
                        className={`mt-4 flex flex-col gap-4 border p-4 ${
                          darkMode ? "border-gray-400" : "border-gray-200"
                        }`}
                      >
                        {/* List title */}
                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor="listTitle"
                            className={`w-full text-left text-sm font-medium ${
                              darkMode ? "text-gray-300" : "text-gray-700"
                            }`}
                          >
                            {trad[lang].listEdition.listName} *
                          </label>
                          <div className="mt-1">
                            <input
                              type="text"
                              name="listTitle"
                              id="listTitle"
                              className={`block w-full rounded-md border-gray-300 shadow-sm focus:border-primary focus:ring-0 sm:text-sm ${
                                darkMode
                                  ? "bg-darkQuin text-gray-300"
                                  : "bg-myWhite text-smokyBlack"
                              }`}
                              onChange={(e) =>
                                setNewListForm({
                                  ...newListForm,
                                  title: e.target.value,
                                })
                              }
                            />
                          </div>
                        </div>

                        {/* List description */}
                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor="description"
                            className={`w-full text-left text-sm font-medium ${
                              darkMode ? "text-gray-300" : "text-gray-700"
                            }`}
                          >
                            {trad[lang].listEdition.listDescription} *
                          </label>
                          <div className="mt-1">
                            <textarea
                              rows={4}
                              name="description"
                              id="description"
                              className={`block w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-primary focus:ring-0 sm:text-base ${
                                darkMode
                                  ? "bg-darkQuin text-gray-300"
                                  : "bg-myWhite text-smokyBlack"
                              }`}
                              defaultValue={""}
                              onChange={(e) =>
                                setNewListForm({
                                  ...newListForm,
                                  description: e.target.value,
                                })
                              }
                            />
                          </div>
                        </div>

                        {/* Tag select */}
                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor="select"
                            className={`w-full text-left text-sm font-medium ${
                              darkMode ? "text-gray-300" : "text-gray-700"
                            }`}
                          >
                            {trad[lang].listEdition.listTags}
                          </label>
                          <div className="mt-1">
                            <select
                              name="select"
                              id="select"
                              className={`block w-full rounded-md border-gray-300 text-sm shadow-sm focus:border-primary focus:ring-0 sm:text-base ${
                                darkMode
                                  ? "bg-darkQuin text-gray-300"
                                  : "bg-myWhite text-smokyBlack"
                              }`}
                              defaultValue={""}
                              onChange={(e) => handleTagSelect(e)}
                            >
                              <option>
                                {trad[lang].placeholders.chooseATag}
                              </option>
                              {tagsList.map((tag) => {
                                return (
                                  <option key={tag.name} value={tag.name}>
                                    {lang === "en" ? tag.name : tag.name_fr}
                                  </option>
                                );
                              })}
                            </select>
                          </div>

                          {newListForm.tags && newListForm.tags.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-2">
                              {newListForm.tags.map((tag) => {
                                return (
                                  <div
                                    key={tag.name}
                                    className={`flex items-center gap-2 rounded-md px-2 py-1 ${
                                      darkMode
                                        ? "bg-darkQuin text-gray-300"
                                        : "bg-gray-100 text-smokyBlack"
                                    }`}
                                  >
                                    <span className="text-sm">
                                      {lang === "en" ? tag.name : tag.name_fr}
                                    </span>
                                    <button
                                      type="button"
                                      className="text-gray-400 hover:text-gray-500"
                                      onClick={() => {
                                        setNewListForm({
                                          ...newListForm,
                                          tags: newListForm.tags.filter(
                                            (item) => item !== tag
                                          ),
                                        });
                                      }}
                                    >
                                      <XIcon className="h-4 w-4" />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        {/* Required fields */}
                        <span className="text-sm italic text-altRed">
                          {trad[lang].labels.requiredFields}
                        </span>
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
                  onClick={() => postNewList()}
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
                  onClick={() => onClose()}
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

export default CreateListForm;
