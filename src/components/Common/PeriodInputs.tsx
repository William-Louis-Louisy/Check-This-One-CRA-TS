import type { AppLanguage } from "../../lang/traduction";
import trad from "../../lang/traduction";
import { AppContext } from "../../contexts/AppContext";
import { useContext } from "react";
import YearSelect from "../BingeBuddy/YearSelect";
import { buddySelect } from "../BingeBuddy/actionStyles";

type PeriodMode = "all" | "current" | "custom";

function PeriodInputs({ lang, darkMode }: { lang: AppLanguage; darkMode: boolean }) {
  const year = new Date().getFullYear();
  const { buddyForm, setBuddyForm } = useContext(AppContext);
  const { start, end } = buddyForm.period;
  const minYear = start ? Number(start.slice(0, 4)) : 1950;
  const maxYear = end ? Number(end.slice(0, 4)) : year;
  const mode = buddyForm.periodMode ?? (start || end ? "custom" : "all");
  const copy = trad[lang].bingeBuddy;

  const setPeriod = (periodMode: PeriodMode, min: number, max: number) => {
    const period = periodMode === "all" ? { start: "", end: "" } : {
      start: `${min}-01-01`, end: `${max}-12-31`,
    };
    setBuddyForm(previous => ({ ...previous, period, periodMode }));
  };

  return (
    <div className={`w-full max-w-sm space-y-3 ${darkMode ? "text-gray-300" : "text-smokyBlack"}`}>
      <label className="block text-sm font-medium">
        {copy.periodLabel}
        <select value={mode} className={buddySelect(darkMode)}
          onChange={event => {
            const value = event.target.value as PeriodMode;
            setPeriod(value, value === "current" ? year : minYear, value === "current" ? year : maxYear);
          }}>
          <option value="all">{copy.allYears}</option>
          <option value="current">{copy.currentYear} ({year})</option>
          <option value="custom">{copy.customPeriod}</option>
        </select>
      </label>
      {mode === "custom" && <div className="grid grid-cols-2 gap-3 text-sm">
        <label>{copy.fromYear}
          <YearSelect darkMode={darkMode} value={minYear} min={1950} max={maxYear}
            onChange={(event) => setPeriod("custom", Number(event.target.value), maxYear)} />
        </label>
        <label>{copy.toYear}
          <YearSelect darkMode={darkMode} value={maxYear} min={minYear} max={year}
            onChange={(event) => setPeriod("custom", minYear, Number(event.target.value))} />
        </label>
      </div>}
    </div>
  );
}

export default PeriodInputs;
