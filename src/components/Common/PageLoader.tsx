import type { AppLanguage } from "../../lang/traduction";
import { CircularProgress } from "@mui/material";
import React from "react";
import trad from "../../lang/traduction";

function PageLoader({ lang, darkMode }: { lang: AppLanguage; darkMode: boolean }) {
  return (
    <div role="status" aria-live="polite"
      className={`flex h-screen w-full items-center justify-center py-16 ${
        darkMode ? "bg-darkBg" : "bg-myLightGray"
      }`}
    >
      <div className="flex animate-pulse flex-col items-center gap-2 ">
        <CircularProgress aria-hidden="true" />
        <p className={`font-bold uppercase ${darkMode ? "text-altSecondary" : "text-secondary"}`}>
          {trad[lang].global.loading}
        </p>
      </div>
    </div>
  );
}

export default PageLoader;
