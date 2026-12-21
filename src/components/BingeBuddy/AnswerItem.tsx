import type { Dispatch, SetStateAction } from "react";
import type { IconType } from "react-icons";
import { applyBuddyAnswer, BuddyAnswer, BuddyForm } from "../../domain/bingeBuddy/models";

type AnswerItemProps = BuddyAnswer & {
  label: string;
  darkMode: boolean;
  setForm: Dispatch<SetStateAction<BuddyForm>>;
  picture?: string;
  icon?: IconType;
  condition: boolean;
};

function AnswerItem(props: AnswerItemProps) {
  const { propertyId, label, darkMode, setForm, picture, icon: Icon, condition } = props;
  const handleAnswer = () => setForm(previous => applyBuddyAnswer(previous, props));

  return (
    <button
      type="button"
      aria-pressed={condition}
      onClick={handleAnswer}
      className={`flex aspect-square cursor-pointer select-none flex-col items-center justify-center gap-2 rounded-md p-4 text-center text-sm ${
        !picture ? "h-24 w-24" : "h-32 w-32"
      } ${
        condition
          ? darkMode
            ? "cto-answer-selected bg-darkSec text-accentText"
            : "cto-answer-selected bg-myLightGray text-accentText"
          : darkMode
          ? "bg-darkSec text-altSecondary"
          : "bg-myLightGray text-secondary"
      }`}
    >
      {picture && (
        <img
          key={`provider-${propertyId}`}
          src={"https://image.tmdb.org/t/p/w500" + picture}
          className={`h-10 rounded-md ${
            condition && "border-2 border-primary"
          }`}
          alt=""
        />
      )}
      {Icon && <Icon aria-hidden="true" className="h-5 w-5 lg:h-7 lg:w-7" />}
      <span>{label}</span>
    </button>
  );
}

export default AnswerItem;
