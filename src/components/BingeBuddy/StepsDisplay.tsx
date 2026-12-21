import type { AppLanguage } from "../../lang/traduction";
import React, { Dispatch, SetStateAction } from "react";
import { IBuddyForm } from "../../contexts/AppContext";
import RuntimeSelector from "./RuntimeSelector";
import DateRangeSelector from "./DateRangeSelector";
import GenreSelector from "./GenreSelector";
import LanguageSelector from "./LanguageSelector";
import ProviderSelector from "./ProviderSelector";
import TypeSelector from "./TypeSelector";
import StepsButtons from "./StepsButtons";
import trad from "../../lang/traduction";
import { buddySelect } from "./actionStyles";

interface IStepsDisplayProps {
  lang: AppLanguage;
  darkMode: boolean;
  buddyForm: IBuddyForm;
  setBuddyForm: Dispatch<SetStateAction<IBuddyForm>>;
  currentStep: number;
  onSearch: () => void;
  onCancelEdit?: () => void;
  setCurrentStep: Dispatch<SetStateAction<number>>;
}

function StepsDisplay({
  lang,
  darkMode,
  buddyForm,
  setBuddyForm,
  currentStep,
  setCurrentStep,
  onSearch,
  onCancelEdit,
}: IStepsDisplayProps) {
  const copy = trad[lang].bingeBuddy;
  const runtimeStep = buddyForm.type === "tv" ? 7 : 6;
  if (currentStep === 0) return null;

  return (
    <div
      className={`flex min-w-0 flex-col items-center gap-5 px-4 pb-4 pt-6 lg:my-0 lg:rounded-md ${
        darkMode ? "bg-darkQuar text-gray-300" : "bg-myWhite text-smokyBlack"
      }`}
    >
      {onCancelEdit && (
        <label className={`w-full max-w-sm text-sm font-medium ${darkMode ? "text-gray-300" : "text-smokyBlack"}`}>
          {copy.editCriterion}
          <select value={currentStep} className={buddySelect(darkMode)}
            onChange={event => setCurrentStep(Number(event.target.value))}>
            {[[1, copy.criterionType], [2, copy.criterionProviders], [3, copy.criterionLanguage],
              [4, copy.criterionGenres], [5, copy.periodLabel], [runtimeStep, copy.criterionRuntime]].map(([step, label]) => (
              <option key={step} value={step}>{label}</option>
            ))}
          </select>
        </label>
      )}
      <TypeSelector
        lang={lang}
        darkMode={darkMode}
        buddyForm={buddyForm}
        currentStep={currentStep}
        setBuddyForm={setBuddyForm}
      />

      <ProviderSelector
        lang={lang}
        darkMode={darkMode}
        buddyForm={buddyForm}
        currentStep={currentStep}
        setBuddyForm={setBuddyForm}
      />

      <LanguageSelector
        lang={lang}
        darkMode={darkMode}
        buddyForm={buddyForm}
        currentStep={currentStep}
        setBuddyForm={setBuddyForm}
      />

      <GenreSelector
        lang={lang}
        darkMode={darkMode}
        buddyForm={buddyForm}
        currentStep={currentStep}
        setBuddyForm={setBuddyForm}
      />

      <DateRangeSelector
        lang={lang}
        darkMode={darkMode}
        currentStep={currentStep}
      />

      <RuntimeSelector
        lang={lang}
        darkMode={darkMode}
        buddyForm={buddyForm}
        setBuddyForm={setBuddyForm}
        currentStep={currentStep}
      />

      <StepsButtons
        lang={lang}
        darkMode={darkMode}
        buddyForm={buddyForm}
        currentStep={currentStep}
        setCurrentStep={setCurrentStep}
        onSearch={onSearch}
        onCancelEdit={onCancelEdit}
      />
    </div>
  );
}

export default StepsDisplay;
