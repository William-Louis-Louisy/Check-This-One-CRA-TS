import { useContext, useEffect, useRef, useState } from "react";
import trad from "../lang/traduction";
import { AppContext, IBuddyForm } from "../contexts/AppContext";
import StepsDisplay from "../components/BingeBuddy/StepsDisplay";
import ResultsDisplay from "../components/BingeBuddy/ResultsDisplay";
import BuddyBot from "../components/BingeBuddy/BuddyBot";

function BingeBuddy() {
  const {
    lang,
    darkMode,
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
    setTotalResults,
    buddyForm,
    setBuddyForm,
  } = useContext(AppContext);

  const lastView = useRef({ currentStep, isFinished, page });
  useEffect(() => {
    const previous = lastView.current;
    lastView.current = { currentStep, isFinished, page };
    if (previous.currentStep === currentStep && previous.isFinished === isFinished && previous.page === page) return;
    // Keep focus on the edit selector while selecting with the keyboard.
    if (!isFinished && document.activeElement?.tagName === "SELECT") return;
    document.getElementById(isFinished ? "buddy-results-heading" : "buddy-step-heading")?.focus({ preventScroll: true });
    document.getElementById(isFinished ? "buddy-results-heading" : "buddy-step-heading")?.scrollIntoView?.({block:"nearest"});
  }, [currentStep, isFinished, page]);

  const [beforeEdit, setBeforeEdit] = useState<IBuddyForm>();
  const startSearch = () => {
    const { start, end } = buddyForm.runtime;
    if (buddyForm.confirmProviders || !buddyForm.type || (start !== null && end !== null && start > end)) return;
    setBeforeEdit(undefined);
    setResults([]);
    setTotalPages(0);
    setTotalResults(0);
    setPage(1);
    setCurrentStep(0);
    setIsFinished(true);
  };

  return (
    <div
      style={{ colorScheme: darkMode ? "dark" : "light" }}
      className={`flex h-full min-h-screen flex-col items-center ${
        darkMode ? "bg-darkBg text-gray-300" : "bg-myLightGray text-smokyBlack"
      } py-16 `}
    >
      <div className="relative w-full border-b border-primary px-4 py-5 sm:flex sm:items-center sm:justify-between lg:w-[70%] lg:px-0">
        {/* TITLE */}
        <h1 className="text-lg font-medium leading-6 text-accentText">
          {trad[lang].pageTitles.bingeBuddy}
        </h1>

        {currentStep !== 1 && (
          <img
            id="floating-bot"
            className="absolute right-4 top-1 aspect-square h-16 w-16"
            src="https://ucarecdn.com/8e0be7eb-743d-4b8e-8bb0-dfe9a8f7b4ba/bingeBuddy.png"
            alt=""
          />
        )}
      </div>

      <div className="flex w-full flex-col items-center pb-5 lg:mt-0 lg:w-[70%] lg:px-0">
        <div className="w-full">
          {/* BUDDY BOT */}
          <BuddyBot />

          {/* STEPS */}
          <StepsDisplay
            lang={lang}
            darkMode={darkMode}
            buddyForm={buddyForm}
            setBuddyForm={setBuddyForm}
            currentStep={currentStep}
            setCurrentStep={setCurrentStep}
            onSearch={startSearch}
            onCancelEdit={beforeEdit ? () => {
              setBuddyForm(beforeEdit);
              setBeforeEdit(undefined);
              setCurrentStep(0);
              setIsFinished(true);
            } : undefined}
          />
        </div>

        {/* RESULTS */}
        <ResultsDisplay
          lang={lang}
          darkMode={darkMode}
          results={results}
          setResults={setResults}
          setCurrentStep={setCurrentStep}
          isFinished={isFinished}
          setIsFinished={setIsFinished}
          page={page}
          setPage={setPage}
          totalPages={totalPages}
          buddyForm={buddyForm}
          setBuddyForm={setBuddyForm}
          onEdit={() => {
            setBeforeEdit(buddyForm);
            setCurrentStep(5);
            setIsFinished(false);
          }}
        />
      </div>
    </div>
  );
}

export default BingeBuddy;
