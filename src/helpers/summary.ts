import type { Dayjs } from "dayjs";
import type { Forecast } from "./forecast";
import { capitalise, count, goldenEagles, longDate, oneDecimal } from "./format";
import type { Offer } from "./offers";

export type SummaryState = "ended" | "reached" | "bought" | "short" | "onTime";

export interface SummaryInput {
  forecast: Forecast;
  /** Reward name that reads well after "the", or null for a level without a reward. */
  goalName: string | null;
  /** The goal is a reward the player cannot claim without a pass. */
  needsPass: boolean;
  today: Dayjs;
  end: Dayjs;
  daysRemaining: number;
  /** The day the goal is reached, counted from today, or null when it is out of reach. */
  goalDay: number | null;
  daysToSpare: number;
  /** The offer the player picked to close the gap. */
  bought: Offer | null;
  levelsOnSaleFrom: Dayjs;
}

export interface Summary {
  state: SummaryState;
  /** The main sentence in three parts, so the name can stay on one line. */
  before: string;
  name: string;
  after: string;
  support: string;
  pace: string;
}

const paceSentence = ({ forecast, daysRemaining }: SummaryInput) => {
  const { tempoState, dailyTaskCeiling, maxPointsPerDay } = forecast;
  // The need rounds up and the ceiling down, so the two never look equal when they are not.
  const needed = (Math.ceil(forecast.requiredPointsPerDay * 10 - 0.001) / 10).toFixed(1);
  const ceiling = (Math.floor(maxPointsPerDay * 10 + 0.001) / 10).toFixed(1);

  if (tempoState === "reached") return "Nothing left to grind for it.";
  if (tempoState === "logins") return "Daily logins alone get you there. Tasks are optional.";
  if (daysRemaining === 0) return "No days are left for tasks.";
  if (tempoState === "comfortable")
    return `You need ${needed} points a day from tasks. Easy and medium tasks give ${dailyTaskCeiling}.`;
  if (tempoState === "tight")
    return `You need ${needed} points a day. Easy and medium tasks give ${dailyTaskCeiling}, special tasks have to cover the rest.`;
  return `You need ${needed} points a day from tasks. The most you can make is ${ceiling}.`;
};

export const summarize = (input: SummaryInput): Summary => {
  const { forecast, goalName, needsPass, today, end, daysRemaining, bought } = input;
  const { targetLevel, currentLevel, possibleLevelsAllTasks } = forecast;
  const name = goalName ?? `level\u00a0${targetLevel}`;
  const the = goalName ? "the " : "";
  const finish = oneDecimal(possibleLevelsAllTasks);
  const reached = forecast.tempoState === "reached";
  const pace =
    paceSentence(input) + (needsPass && !reached ? ` The ${name} also needs a pass.` : "");

  if (today.isAfter(end, "day")) {
    return {
      state: "ended",
      before: "This season has ended",
      name: "",
      after: "",
      support: `You finished at level ${oneDecimal(currentLevel)}. For the next season, enter its end date under More.`,
      pace: "",
    };
  }

  if (reached) {
    const seasonEnd =
      daysRemaining > 0
        ? `The season ends at level ${finish}.`
        : `The season ends today at level ${finish}.`;
    const own = goalName !== null && !needsPass;
    return {
      state: "reached",
      before: own ? "The " : `You have reached ${the}`,
      name,
      after: own ? " is already yours" : "",
      support: `${needsPass ? "A Battle Pass claims it. " : ""}${seasonEnd}`,
      pace,
    };
  }

  if (bought) {
    const { levelsOnSaleFrom } = input;
    const wait =
      bought.buysLevels && today.isBefore(levelsOnSaleFrom, "day")
        ? ` Levels go on sale on ${longDate(levelsOnSaleFrom)}.`
        : "";
    const item = bought.id === "levels" ? bought.title : `the ${bought.title}`;
    return {
      state: "bought",
      before: `${goldenEagles(bought.cost)} takes you to ${the}`,
      name,
      after: "",
      support: `Buy ${item} ${daysRemaining > 0 ? `before ${longDate(end)}` : "today"}.${wait}`,
      pace,
    };
  }

  if (input.goalDay === null) {
    const missing = oneDecimal(targetLevel - possibleLevelsAllTasks);
    return {
      state: "short",
      before:
        daysRemaining > 0
          ? `You stop ${missing}\u00a0levels before ${the}`
          : `The season ends today, ${missing}\u00a0levels before ${the}`,
      name,
      after: "",
      support:
        daysRemaining > 0
          ? `The season ends on ${longDate(end)} at level ${finish}.`
          : `You finish at level ${finish}.`,
      pace,
    };
  }

  return {
    state: "onTime",
    before: `You reach ${the}`,
    name,
    after: ` on\u00a0${longDate(today.add(input.goalDay, "day"))}`,
    support: `The season ends at level ${finish}.${
      input.daysToSpare > 0
        ? ` You can skip ${count(input.daysToSpare, "day")} and still make it.`
        : ""
    }`,
    pace,
  };
};

export const sentence = ({ before, name, after }: Summary) => capitalise(before + name + after);
