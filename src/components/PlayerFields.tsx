import dayjs from "dayjs";
import { useId, useState } from "react";
import { season } from "../data/season";
import { track } from "../helpers/analytics";
import { capitalise, longDate } from "../helpers/format";
import type { PassOwned } from "../helpers/forecast";
import { limits, PlayerValues } from "../helpers/playerStorage";
import Stepper from "./Stepper";

const passes: { id: PassOwned; label: string }[] = [
  { id: "none", label: "None" },
  { id: "battle", label: "Battle" },
  { id: "improved", label: "Improved" },
];

interface Props {
  values: PlayerValues;
  rewards: { level: number; name: string }[];
  /** The goal is typed as a level instead of picked from the rewards. */
  customGoal: boolean;
  /** Who the numbers belong to: the example player, or this one some days ago. */
  note: string | null;
  conflict: string | null;
  /** The season is over, so the end date is what needs changing. */
  ended: boolean;
  onChange: (change: Partial<PlayerValues>) => void;
  onGoal: (level: number, custom: boolean) => void;
}

function PlayerFields({ values, rewards, customGoal, note, conflict, ended, onChange, onGoal }: Props) {
  const id = useId();
  const [more, setMore] = useState(ended);
  const official = dayjs(season.endDate);

  return (
    <section aria-label="Your season so far">
      {note && <p className="note">{note}</p>}
      <div className="fields">
        <div className="field goal">
          <label htmlFor={`${id}-goal`}>Your goal</label>
          <select
            id={`${id}-goal`}
            value={customGoal ? "custom" : values.targetLevel}
            onChange={(event) =>
              event.target.value === "custom"
                ? onGoal(values.targetLevel, true)
                : onGoal(Number(event.target.value), false)
            }
          >
            {rewards.map(({ level, name }) => (
              <option key={level} value={level}>
                {level} {capitalise(name)}
              </option>
            ))}
            <option value="custom">Another level</option>
          </select>
        </div>
        {customGoal && (
          <Stepper
            label="Level you want"
            value={values.targetLevel}
            limits={limits.targetLevel}
            onChange={(level) => onGoal(level, true)}
          />
        )}
        <Stepper label="Your level" value={values.bpLevel} limits={limits.bpLevel} onChange={(bpLevel) => onChange({ bpLevel })} />
        <Stepper label="Points into it" value={values.levelProgress} limits={limits.levelProgress} onChange={(levelProgress) => onChange({ levelProgress })} />
        <Stepper label="Days logged in" value={values.loginCount} limits={limits.loginCount} onChange={(loginCount) => onChange({ loginCount })} />
      </div>
      {conflict && <p className="conflict">{conflict}</p>}
      <button
        type="button"
        className="toggle"
        aria-expanded={more}
        aria-controls={`${id}-more`}
        onClick={() => {
          if (!more) track("more_opened");
          setMore(!more);
        }}
      >
        {more ? "Less" : "More: special tasks, pass, end date"}
      </button>
      <div className="fields more" id={`${id}-more`} hidden={!more}>
        <Stepper
          label="Special tasks left"
          value={values.availableSpecialTasks}
          limits={limits.availableSpecialTasks}
          onChange={(availableSpecialTasks) => onChange({ availableSpecialTasks })}
        />
        <div className="field">
          <label htmlFor={`${id}-end`}>Season ends</label>
          <input
            id={`${id}-end`}
            className="date"
            type="date"
            lang="en-GB"
            value={values.endDate}
            onChange={(event) => event.target.value && onChange({ endDate: event.target.value })}
          />
          {values.endDate !== season.endDate && (
            <button type="button" className="text-button" onClick={() => onChange({ endDate: season.endDate })}>
              Back to {longDate(official)}
            </button>
          )}
        </div>
        <div className="field pass" role="group" aria-labelledby={`${id}-pass`}>
          <span className="label" id={`${id}-pass`}>
            Pass you own
          </span>
          <div className="choice">
            {passes.map((pass) => (
              <button
                key={pass.id}
                type="button"
                aria-pressed={pass.id === values.passOwned}
                onClick={() => onChange({ passOwned: pass.id })}
              >
                {pass.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export default PlayerFields;
