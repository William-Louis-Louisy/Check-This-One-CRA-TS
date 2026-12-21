import type { AppLanguage } from "../../lang/traduction";
import trad from "../../lang/traduction";
import { Dispatch, SetStateAction } from "react";
import { IBuddyForm } from "../../contexts/AppContext";
import useWatchProviders from "../../hooks/useWatchProviders";
import { handleLang } from "../../utils/RequestLanguageHandler";
import { watchRegionsFr } from "../../utils/WatchProviderRegions";
import AnswerItem from "./AnswerItem";
import { buddySecondary, buddySelect } from "./actionStyles";

interface IProviderSelectorProps {
  lang: AppLanguage;
  darkMode: boolean;
  currentStep: number;
  buddyForm: IBuddyForm;
  setBuddyForm: Dispatch<SetStateAction<IBuddyForm>>;
}

function ProviderSelector({
  lang,
  darkMode,
  buddyForm,
  currentStep,
  setBuddyForm,
}: IProviderSelectorProps) {
  const copy = trad[lang].bingeBuddy;
  const { providers, isLoading, error, retry } = useWatchProviders(
    currentStep === 2 ? buddyForm.type : "",
    buddyForm.userLocation,
    import.meta.env.REACT_APP_TMDB_API_KEY,
    handleLang(lang)
  );

  if (currentStep !== 2) return null;

  return (
    <>
      <h2 id="buddy-step-heading" tabIndex={-1} className="w-full font-medium text-accentText md:text-center">
        {trad[lang].bingeBuddy.steps.step2}
      </h2>

      <select
        id="location"
        name="location"
        className={`${buddySelect(darkMode)} max-w-sm`}
        aria-label={copy.steps.step2}
        value={buddyForm.userLocation}
        onChange={(event) => {
          const userLocation = event.target.value;
          setBuddyForm((previous) => ({
            ...previous,
            userLocation,
            watchProvider: [],
            confirmProviders: previous.confirmProviders || previous.watchProvider.length > 0,
          }));
        }}
      >
        {watchRegionsFr.map((region) => (
          <option key={region.iso_3166_1} value={region.iso_3166_1}>
            {lang === "fr" ? region.native_name : region.english_name}
          </option>
        ))}
      </select>

      <h2 className="font-medium text-accentText">
        {trad[lang].bingeBuddy.steps.step2bis}
      </h2>

      {buddyForm.confirmProviders && <p role="status" className={`text-sm ${darkMode ? "text-gray-300" : "text-smokyBlack"}`}>{copy.confirmProviders}</p>}
      {(buddyForm.confirmProviders || buddyForm.watchProvider.length > 0) ? (
        <button type="button" className={buddySecondary(darkMode)}
          onClick={() => setBuddyForm((previous) => ({ ...previous, watchProvider: [], confirmProviders: false }))}>
          {copy.anyProvider}
        </button>
      ) : <p className={`text-sm ${darkMode ? "text-gray-300" : "text-smokyBlack"}`}>{copy.anyProviderSelected}</p>}
      {isLoading && <p role="status">{copy.providersLoading}</p>}
      {error && <div role="alert">
        {copy.providersUnavailable}{" "}
        <button type="button" className="underline" onClick={retry}>{copy.retryResults}</button>
      </div>}
      {!isLoading && !error && !providers.length && <p>{copy.providersEmpty}</p>}
      {/* Answer choices */}
      <div className="card flex w-full flex-row gap-4 overflow-y-hidden overflow-x-auto [&>button]:shrink-0 md:max-h-80 md:flex-wrap md:items-center md:justify-center md:overflow-auto">
        {providers.map((provider) => {
          return (
            <AnswerItem
              key={`provider-${provider.provider_id}`}
              propertyId={provider.provider_id}
              setForm={setBuddyForm}
              formKey="watchProvider"
              darkMode={darkMode}
              condition={buddyForm.watchProvider.includes(provider.provider_id)}
              picture={provider.logo_path || undefined}
              label={provider.provider_name}
            />
          );
        })}
      </div>
    </>
  );
}

export default ProviderSelector;
