import dayjs, { Dayjs } from "dayjs";
import { battlepassRules } from "../data/battlepassRules";
import { buildForecast, ForecastInput } from "./forecast";

// No season is this long. It keeps a mistyped year from drawing tens of thousands of days.
const LONGEST_PLAN = 300;
const TOLERANCE = 0.001;

/** Today's tasks count as already done, so the count runs from tomorrow to the last day inclusive. */
export const daysUntil = (end: Dayjs, today: Dayjs) => {
  const days = end.startOf("day").diff(today.startOf("day"), "day");
  return Number.isFinite(days) ? Math.min(Math.max(days, 0), LONGEST_PLAN) : 0;
};

/** The level at the end of day 0 (today) to the last day, playing everything. */
export const buildPlan = (input: ForecastInput): number[] => {
  const total = input.daysRemaining;
  const special = buildForecast(input).contributions.special;

  return Array.from({ length: total + 1 }, (_, day) => {
    const { current, logins, easy, medium } = buildForecast({
      ...input,
      daysRemaining: day,
    }).contributions;
    // Special tasks can be done on any day, so they are spread evenly.
    const share = total > 0 ? (special * day) / total : 0;
    return Math.min(
      current + logins + easy + medium + share,
      battlepassRules.maxLevel
    );
  });
};

export const dayOfLevel = (plan: number[], level: number) => {
  const day = plan.findIndex((reached) => reached >= level - TOLERANCE);
  return day === -1 ? null : day;
};

/** How many of the remaining days can go unplayed with the level still in reach. */
export const daysToSpare = (input: ForecastInput, level: number) => {
  let spare = 0;
  while (
    spare < input.daysRemaining &&
    buildForecast({ ...input, daysRemaining: input.daysRemaining - spare - 1 })
      .possibleLevelsAllTasks >=
      level - TOLERANCE
  ) {
    spare += 1;
  }
  return spare;
};

export const levelsOnSaleFrom = (end: Dayjs) =>
  dayjs(end).subtract(
    battlepassRules.totalDays - battlepassRules.levelsOnSaleAfterDays,
    "day"
  );
