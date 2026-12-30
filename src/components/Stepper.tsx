import { useId, useState } from "react";
import { setNumberInput } from "../helpers/setNumberInput";

interface Props {
  label: string;
  value: number;
  limits: readonly [min: number, max: number];
  onChange: (value: number) => void;
}

/** A number with buttons on both sides. */
function Stepper({ label, value, limits: [min, max], onChange }: Props) {
  const id = useId();
  // The field may stand empty while someone types; the last number stays in use until then.
  const [empty, setEmpty] = useState(false);
  const change = (next: number) => {
    setEmpty(false);
    if (next !== value) onChange(next);
  };

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <div className="stepper">
        <button type="button" aria-label={`${label}, one less`} disabled={value <= min} onClick={() => change(value - 1)}>
          &minus;
        </button>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={min}
          max={max}
          value={empty ? "" : String(value)}
          onFocus={(event) => event.target.select()}
          onChange={(event) =>
            event.target.value === "" ? setEmpty(true) : setNumberInput(change, event.target.value, min, max)
          }
          onBlur={() => setEmpty(false)}
        />
        <button type="button" aria-label={`${label}, one more`} disabled={value >= max} onClick={() => change(value + 1)}>
          +
        </button>
      </div>
    </div>
  );
}

export default Stepper;
