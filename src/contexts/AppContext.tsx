import type { AppLanguage } from "../lang/traduction";
import {
  createContext,
  Dispatch,
  SetStateAction,
  useEffect,
  useState,
} from "react";

import { BuddyForm, defaultBuddyForm } from "../domain/bingeBuddy/models";
import type { DiscoveryTitle } from "../domain/bingeBuddy/discovery";
export type IBuddyForm = BuddyForm;
export { defaultBuddyForm };

type AppContextType = {
  loading: boolean;
  setLoading: Dispatch<SetStateAction<boolean>>;
  lang: AppLanguage;
  storeLang: (value: AppLanguage) => void;
  darkMode: boolean;
  setDarkMode: Dispatch<SetStateAction<boolean>>;
  storeDarkMode: (value: boolean) => void;
  results: DiscoveryTitle[];
  setResults: Dispatch<SetStateAction<DiscoveryTitle[]>>;
  currentStep: number;
  setCurrentStep: Dispatch<SetStateAction<number>>;
  isFinished: boolean;
  setIsFinished: Dispatch<SetStateAction<boolean>>;
  page: number;
  setPage: Dispatch<SetStateAction<number>>;
  totalPages: number;
  setTotalPages: Dispatch<SetStateAction<number>>;
  buddyForm: IBuddyForm;
  setBuddyForm: Dispatch<SetStateAction<IBuddyForm>>;
  totalResults: number;
  setTotalResults: Dispatch<SetStateAction<number>>;
};

export const AppContext = createContext<AppContextType>(null);

const AppProvider = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [lang, setLang] = useState<AppLanguage>("fr");
  const [isDarkMode, setIsDarkMode] = useState<boolean>(false);
  const [darkMode, setDarkMode] = useState<boolean>(isDarkMode);

  // BINGE BUDDY STATES
  const [buddyForm, setBuddyForm] = useState(defaultBuddyForm);
  const [results, setResults] = useState<DiscoveryTitle[]>([]);
  const [currentStep, setCurrentStep] = useState(1);
  const [isFinished, setIsFinished] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [totalResults, setTotalResults] = useState(0);

  // Keep the document's accessibility language and theme in sync with CTO.
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dataset.ctoTheme = darkMode ? "dark" : "light";
  }, [lang, darkMode]);

  // CHECK IF DARK MODE IS ENABLED IN BROWSER
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    setIsDarkMode(mediaQuery.matches);

    // LISTEN FOR CHANGES IN DARK MODE
    const handleChange = (e: MediaQueryListEvent) => {
      setIsDarkMode(e.matches);
    };
    mediaQuery.addEventListener("change", handleChange);

    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  // STOCK LANG IN ASYNC STORAGE
  const storeLang = async (value: AppLanguage) => {
    try {
      await localStorage.setItem("lang", value);
      setLang(value);
    } catch (error) {
      console.error(error);
      console.error("Erreur lors du changement de langue");
    }
  };

  // STOCK DARK MODE IN ASYNC STORAGE
  const storeDarkMode = async (value: boolean) => {
    try {
      await localStorage.setItem("darkMode", JSON.stringify(value));
      setDarkMode(value);
    } catch (error) {
      console.error(error);
    }
  };

  // GET LANG FROM ASYNC STORAGE
  useEffect(() => {
    const getLang = async () => {
      try {
        const storedLang = await localStorage.getItem("lang");
        if (storedLang === "fr" || storedLang === "en") setLang(storedLang);
      } catch (error) {
        console.error(error);
      }
    };
    getLang();
  }, []);

  // GET DARK MODE FROM ASYNC STORAGE
  useEffect(() => {
    const getDarkMode = async () => {
      try {
        const storedDarkMode = await localStorage.getItem("darkMode");
        storedDarkMode && setDarkMode(JSON.parse(storedDarkMode));
      } catch (error) {
        console.error(error);
      }
    };
    getDarkMode();
  }, []);

  return (
    <AppContext.Provider
      value={{
        loading,
        setLoading,
        lang,
        storeLang,
        darkMode,
        setDarkMode,
        storeDarkMode,
        results,
        setResults,
        currentStep,
        setCurrentStep,
        isFinished,
        setIsFinished,
        page,
        setPage,
        totalPages,
        setTotalPages,
        buddyForm,
        setBuddyForm,
        totalResults,
        setTotalResults,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export default AppProvider;
