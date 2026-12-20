const focus = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export const buddyPrimary = (darkMode: boolean) =>
  `min-h-[44px] rounded-md px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${focus} ${darkMode ? "bg-altSecondary text-darkBg" : "bg-secondary text-myWhite"}`;

export const buddySecondary = (darkMode: boolean) =>
  `min-h-[44px] rounded-md px-3 py-2 text-sm font-medium underline underline-offset-4 ${focus} ${darkMode ? "text-gray-300 hover:text-altSecondary" : "text-secondary hover:text-smokyBlack"}`;

export const buddySelect = (darkMode: boolean) =>
  `mt-1 block min-h-[44px] w-full rounded-md border-myGray text-base focus:border-primary focus:ring-0 sm:text-sm ${darkMode ? "bg-darkQuin text-gray-300" : "bg-myWhite text-smokyBlack"}`;
