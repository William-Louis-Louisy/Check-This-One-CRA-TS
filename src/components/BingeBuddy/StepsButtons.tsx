import type { AppLanguage } from "../../lang/traduction";
import { Dispatch, SetStateAction } from "react";
import type { IBuddyForm } from "../../contexts/AppContext";
import trad from "../../lang/traduction";
import { buddyPrimary, buddySecondary } from "./actionStyles";

interface IStepsButtonsProps {
  lang: AppLanguage;
  darkMode: boolean;
  currentStep: number;
  setCurrentStep: Dispatch<SetStateAction<number>>;
  buddyForm: IBuddyForm;
  onSearch: () => void;
  onCancelEdit?: () => void;
}

function StepsButtons({ lang, darkMode, currentStep, buddyForm, setCurrentStep, onSearch, onCancelEdit }: IStepsButtonsProps) {
  const copy = trad[lang].bingeBuddy;
  const last = currentStep === (buddyForm.type === "tv" ? 7 : 6);
  const { start, end } = buddyForm.runtime;
  const invalidDuration = start !== null && end !== null && start > end;
  const blocked = invalidDuration || !buddyForm.type || Boolean(buddyForm.confirmProviders && (onCancelEdit || currentStep === 2));
  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-2 border-t border-myGray/40 pt-3">
      {onCancelEdit ? (
        <button type="button" className={buddySecondary(darkMode)} onClick={onCancelEdit}>{copy.cancel}</button>
      ) : currentStep > 1 ? (
        <button type="button" className={buddySecondary(darkMode)}
          onClick={() => setCurrentStep(currentStep === 7 ? 5 : currentStep - 1)}>{copy.previous}</button>
      ) : null}
      <button type="button" disabled={blocked}
        className={`ml-auto ${buddyPrimary(darkMode)}`}
        onClick={() => {
          if (onCancelEdit || last) onSearch();
          else setCurrentStep(currentStep === 5 && buddyForm.type === "tv" ? 7 : currentStep + 1);
        }}>
        {onCancelEdit ? copy.applySearch : last ? copy.finish : copy.next}
      </button>
      {onCancelEdit && buddyForm.confirmProviders && currentStep !== 2 && (
        <p role="status" className={`w-full text-sm ${darkMode ? "text-gray-300" : "text-smokyBlack"}`}>
          {copy.reviewPlatforms}
        </p>
      )}
    </div>
  );
}

export default StepsButtons;
