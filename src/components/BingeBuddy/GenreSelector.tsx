import { Dispatch, SetStateAction } from "react";
import { IBuddyForm } from "../../contexts/AppContext";
import trad from "../../lang/traduction";
import { handleLang } from "../../utils/RequestLanguageHandler";
import useGenres from "../../hooks/useGenres";
import AnswerItem from "./AnswerItem";

interface IGenreSelectorProps {
  lang: string;
  darkMode: boolean;
  currentStep: number;
  buddyForm: IBuddyForm;
  setBuddyForm: Dispatch<SetStateAction<IBuddyForm>>;
}

function GenreSelector({
  lang,
  darkMode,
  buddyForm,
  currentStep,
  setBuddyForm,
}: IGenreSelectorProps) {
  const { genres, isLoading } = useGenres(
    currentStep === 4 ? buddyForm.type : "",
    import.meta.env.REACT_APP_TMDB_API_KEY,
    handleLang(lang)
  );

  if (currentStep !== 4) return null;
  const copy = trad[lang].bingeBuddy;

  return (
    <>
      {/* STEP 4 */}
      {/* Step Question */}
      <h4 className="text-lg font-medium text-primary">
        {trad[lang].bingeBuddy.steps.step4}
      </h4>

      {isLoading && <p role="status">{copy.loadingGenres}</p>}
      <div className="flex flex-row flex-wrap items-center justify-center gap-4">
        {genres?.map((genre) => (
          <AnswerItem
            key={genre.id}
            propertyId={genre.id}
            property={genre.name}
            formKey="genre"
            form={buddyForm}
            setForm={setBuddyForm}
            darkMode={darkMode}
            condition={buddyForm.genre.includes(genre.id)}
            label={genre.name}
          />
        ))}
        {buddyForm.type === "tv" && (
          <AnswerItem property="romanceSelection" propertyId="romanceSelection" formKey="romanceSelection"
            form={buddyForm} setForm={setBuddyForm} darkMode={darkMode}
            condition={Boolean(buddyForm.romanceSelection)} label={copy.romanceSelection} />
        )}
      </div>
      {buddyForm.type === "tv" && buddyForm.romanceSelection && (
        <p className="text-center text-sm">{copy.romanceSelectionHelp}</p>
      )}
    </>
  );
}

export default GenreSelector;
