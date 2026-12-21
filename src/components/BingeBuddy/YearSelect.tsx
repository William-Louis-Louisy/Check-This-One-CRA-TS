import type { ChangeEventHandler } from "react";
import { buddySelect } from "./actionStyles";

interface IYearSelectProps {
  darkMode: boolean;
  value: number;
  onChange: ChangeEventHandler<HTMLSelectElement>;
  min: number;
  max: number;
}

function YearSelect({ darkMode, value, onChange, min, max }: IYearSelectProps) {
  const years = [];
  for (let year = min; year <= max; year++) {
    years.push(
      <option key={year} value={year}>
        {year}
      </option>
    );
  }

  return (
    <select
      value={value}
      onChange={onChange}
      className={buddySelect(darkMode)}
    >
      {years}
    </select>
  );
}

export default YearSelect;
