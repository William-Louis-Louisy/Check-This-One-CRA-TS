import type { AppLanguage } from "../../lang/traduction";
import { Dispatch, SetStateAction, useState } from "react";
import { IBuddyForm } from "../../contexts/AppContext";
import trad from "../../lang/traduction";
import { buddySelect } from "./actionStyles";

interface Props {
  lang: AppLanguage;
  darkMode: boolean;
  buddyForm: IBuddyForm;
  setBuddyForm: Dispatch<SetStateAction<IBuddyForm>>;
  currentStep: number;
}

function RuntimeFields({ lang, darkMode, buddyForm, setBuddyForm }: Omit<Props, "currentStep">) {
  const tv = buddyForm.type === "tv";
  const copy = trad[lang].bingeBuddy;
  const presets = [
    { label: copy.durationNone, start: null, end: null },
    { label: tv ? copy.durationShort30 : copy.durationShort90, start: null, end: tv ? 30 : 90 },
    { label: tv ? copy.durationShort60 : copy.durationShort120, start: null, end: tv ? 60 : 120 },
    { label: tv ? copy.durationLong60 : copy.durationLong120, start: tv ? 61 : 121, end: null },
  ];
  const runtime = buddyForm.runtime;
  const matched = presets.findIndex(p => p.start === runtime.start && p.end === runtime.end);
  const [custom, setCustom] = useState(matched < 0);
  const invalid = runtime.start !== null && runtime.end !== null && runtime.start > runtime.end;

  return (
    <>
      <h2 id="buddy-step-heading" tabIndex={-1} className="text-lg font-medium text-accentText">{copy.steps[tv ? "step7" : "step6"]}</h2>
      {tv && <p className="text-center text-sm">{copy.durationEpisodeNote}</p>}
      <label className="w-full max-w-sm text-sm font-medium">
        {copy.durationLabel}
        <select className={buddySelect(darkMode)} value={custom ? "custom" : matched} onChange={event => {
          if (event.target.value === "custom") {
            setCustom(true);
          } else {
            const { start, end } = presets[Number(event.target.value)];
            setCustom(false);
            setBuddyForm(previous => ({ ...previous, runtime: { start, end } }));
          }
        }}>
          {presets.map(({ label }, index) => <option key={label} value={index}>{label}</option>)}
          <option value="custom">{copy.durationCustom}</option>
        </select>
      </label>
      {custom && (
        <div className="grid w-full max-w-sm grid-cols-2 gap-3">
          {(["start", "end"] as const).map(key => (
            <label key={key} className="min-w-0 text-sm font-medium">
              {key === "start" ? copy.durationMin : copy.durationMax}
              <input type="number" inputMode="numeric" min={1} max={1440} step={1}
                aria-invalid={invalid} aria-describedby={invalid ? "buddy-duration-error" : undefined}
                className={buddySelect(darkMode)} value={runtime[key] ?? ""}
                onChange={event => {
                  const value = event.target.valueAsNumber;
                  const minutes = Number.isFinite(value) ? Math.min(1440, Math.max(1, Math.trunc(value))) : null;
                  setBuddyForm(previous => ({ ...previous, runtime: { ...previous.runtime, [key]: minutes } }));
                }} />
            </label>
          ))}
          {invalid && <p id="buddy-duration-error" role="alert" className="col-span-2 text-sm font-medium">{copy.durationInvalid}</p>}
        </div>
      )}
    </>
  );
}

export default function RuntimeSelector({ currentStep, ...props }: Props) {
  if (currentStep !== (props.buddyForm.type === "tv" ? 7 : 6)) return null;
  return <RuntimeFields key={props.buddyForm.type} {...props} />;
}
