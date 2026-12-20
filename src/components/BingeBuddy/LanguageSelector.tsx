import trad from "../../lang/traduction";
import { Dispatch, SetStateAction } from "react";
import { languages } from "../../utils/BingeBuddy";
import { IBuddyForm } from "../../contexts/AppContext";
import AnswerItem from "./AnswerItem";

interface ILanguageSelectorProps {
  lang: string;
  darkMode: boolean;
  currentStep: number;
  buddyForm: IBuddyForm;
  setBuddyForm: Dispatch<SetStateAction<IBuddyForm>>;
}

function LanguageSelector({
  lang,
  darkMode,
  buddyForm,
  currentStep,
  setBuddyForm,
}: ILanguageSelectorProps) {
  if (currentStep !== 3) return null;

  return (
    <>
      <h4 className="text-lg font-medium text-primary">
        {trad[lang].bingeBuddy.steps.step3}
      </h4>

      <p className="text-center text-sm" id="buddy-language-help">{trad[lang].bingeBuddy.languageHelp}</p>
      <fieldset aria-describedby="buddy-language-help" className="flex w-full flex-wrap justify-center gap-4">
        <legend className="sr-only">{trad[lang].bingeBuddy.criterionLanguage}</legend>
        {languages.map((language) => (
          <AnswerItem
            key={language.value}
            property={language}
            propertyId={language.value}
            label={lang === "fr" ? language.name_fr : language.name_en}
            darkMode={darkMode}
            form={buddyForm}
            setForm={setBuddyForm}
            condition={buddyForm.languages.includes(language.value)}
            formKey="languages"
          />
        ))}
      </fieldset>
    </>
  );
}

export default LanguageSelector;
