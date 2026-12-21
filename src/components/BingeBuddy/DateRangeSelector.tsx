import type { AppLanguage } from "../../lang/traduction";
import React from "react";
import trad from "../../lang/traduction";
import PeriodInputs from "../Common/PeriodInputs";

interface IDateRangeSelectorProps {
  lang: AppLanguage;
  darkMode: boolean;
  currentStep: number;
}

function DateRangeSelector({
  lang,
  darkMode,
  currentStep,
}: IDateRangeSelectorProps) {
  if (currentStep !== 5) return null;

  return (
    <>
      {/* STEP 5 */}
      {/* Step Question */}
      <h2 id="buddy-step-heading" tabIndex={-1} className="text-lg font-medium text-accentText">
        {trad[lang].bingeBuddy.steps.step5}
      </h2>

      {/* Answer choices */}
      <PeriodInputs lang={lang} darkMode={darkMode} />
    </>
  );
}

export default DateRangeSelector;
