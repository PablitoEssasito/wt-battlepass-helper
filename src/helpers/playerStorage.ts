import dayjs, { Dayjs } from "dayjs";
import { battlepassRules } from "../data/battlepassRules";
import { season } from "../data/season";
import { seasonMilestones } from "../data/seasonMilestones";
import type { PassOwned } from "./forecast";
import { daysUntil } from "./seasonPlan";

export interface PlayerValues {
  bpLevel: number;
  levelProgress: number;
  loginCount: number;
  availableSpecialTasks: number;
  targetLevel: number;
  passOwned: PassOwned;
  /** YYYY-MM-DD */
  endDate: string;
}

export interface LoadedPlayer {
  values: PlayerValues;
  /** The day the player last typed their numbers, or null for the example player. */
  numbersFrom: Dayjs | null;
}

export const limits = {
  bpLevel: [0, battlepassRules.maxLevel],
  levelProgress: [0, 9],
  loginCount: [0, battlepassRules.totalDays],
  availableSpecialTasks: [0, 999],
  targetLevel: [1, battlepassRules.maxLevel],
} as const;

// The bombing calculator shares this origin and its storage, hence the prefix.
// index.html looks for the same key to hide the example player from someone who has values saved.
const PLAYER_KEY = "wtbp-player";
const TANK_KEY = "wtbp-tank";

const mainReward =
  seasonMilestones.find((milestone) => milestone.primary)?.level ?? battlepassRules.maxLevel;

/** Someone at 90% of an even pace to the main reward, so the example stays believable all season. */
export const exampleValues = (today: Dayjs): PlayerValues => {
  const { totalDays } = battlepassRules;
  const played = totalDays - Math.min(daysUntil(dayjs(season.endDate), today), totalDays);
  const points = Math.round((mainReward * 10 * 0.9 * played) / totalDays);

  return {
    bpLevel: Math.floor(points / 10),
    levelProgress: points % 10,
    loginCount: Math.round(played * 0.95),
    availableSpecialTasks: 3,
    targetLevel: mainReward,
    passOwned: "none",
    endDate: season.endDate,
  };
};

const readValues = (saved: unknown): PlayerValues | null => {
  if (typeof saved !== "object" || saved === null) return null;
  const { passOwned, endDate, ...numbers } = saved as Record<string, unknown>;

  const inLimits = Object.entries(limits).every(([key, [min, max]]) => {
    const value = numbers[key];
    return Number.isInteger(value) && (value as number) >= min && (value as number) <= max;
  });
  const passKnown = passOwned === "none" || passOwned === "battle" || passOwned === "improved";
  const dateKnown = typeof endDate === "string" && dayjs(endDate).isValid();

  return inLimits && passKnown && dateKnown ? (saved as PlayerValues) : null;
};

export const loadPlayer = (today: Dayjs): LoadedPlayer => {
  try {
    const saved = JSON.parse(localStorage.getItem(PLAYER_KEY) ?? "null");
    const values = saved?.season === season.number ? readValues(saved.values) : null;
    if (values) {
      const savedOn = dayjs(saved.numbersFrom);
      return { values, numbersFrom: savedOn.isValid() ? savedOn : today };
    }
  } catch {
    // Storage can be blocked and its content edited; the example covers both.
  }
  return { values: exampleValues(today), numbersFrom: null };
};

export const savePlayer = (values: PlayerValues, numbersFrom: Dayjs) => {
  try {
    const saved = { season: season.number, numbersFrom: numbersFrom.format("YYYY-MM-DD"), values };
    localStorage.setItem(PLAYER_KEY, JSON.stringify(saved));
  } catch {
    // Without storage the calculator still works, it only forgets.
  }
};

export const loadTank = () => {
  try {
    return localStorage.getItem(TANK_KEY);
  } catch {
    return null;
  }
};

export const saveTank = (id: string) => {
  try {
    localStorage.setItem(TANK_KEY, id);
  } catch {
    // Same as above.
  }
};
