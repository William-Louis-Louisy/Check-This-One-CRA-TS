import { MoonIcon, SunIcon } from "@heroicons/react/outline";
import { useContext } from "react";
import { AppContext } from "../../contexts/AppContext";

function DarkModeToggle() {
  const { darkMode, setDarkMode, storeDarkMode, lang } = useContext(AppContext);
  return (
    <div className="ml-6 flex flex-col items-center justify-center rounded-full p-1 shadow-inner">
      {!darkMode ? (
        <button type="button" aria-pressed={darkMode} aria-label={lang === "fr" ? "Mode sombre" : "Dark mode"}
          onClick={() => {
            setDarkMode(true);
            storeDarkMode(true);
          }}
        >
          <SunIcon className="h-6 w-6 text-primary" />
        </button>
      ) : (
        <button type="button" aria-pressed={darkMode} aria-label={lang === "fr" ? "Mode sombre" : "Dark mode"}
          onClick={() => {
            setDarkMode(false);
            storeDarkMode(false);
          }}
        >
          <MoonIcon className="h-6 w-6 text-[#fff6cc]" />
        </button>
      )}
    </div>
  );
}

export default DarkModeToggle;
