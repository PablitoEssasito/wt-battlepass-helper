import dayjs from "dayjs";
import { describe, expect, test } from "vitest";
import { buildForecast, ForecastInput } from "./forecast";
import { buildPlan, dayOfLevel, daysToSpare, daysUntil, levelsOnSaleFrom } from "./seasonPlan";

const input = (overrides: Partial<ForecastInput> = {}): ForecastInput => ({
  bpLevel: 52,
  levelProgress: 4,
  loginCount: 66,
  availableSpecialTasks: 3,
  daysRemaining: 21,
  ...overrides,
});

describe("the day plan", () => {
  for (const bpLevel of [0, 52, 149]) {
    for (const availableSpecialTasks of [0, 3, 200]) {
      test(`starts at the current level and ends on the forecast (level ${bpLevel}, ${availableSpecialTasks} special tasks)`, () => {
        const seed = input({ bpLevel, availableSpecialTasks });
        const forecast = buildForecast(seed);
        const plan = buildPlan(seed);

        expect(plan).toHaveLength(22);
        expect(plan[0]).toBeCloseTo(forecast.currentLevel, 5);
        expect(plan[21]).toBeCloseTo(forecast.possibleLevelsAllTasks, 5);
        plan.slice(1).forEach((level, day) => expect(level).toBeGreaterThanOrEqual(plan[day]));
      });
    }
  }

  test("has a single entry when no days are left", () => {
    expect(buildPlan(input({ daysRemaining: 0 }))).toEqual([52.4]);
  });
});

describe("the day a level is reached", () => {
  test("is the first day at or above it", () => {
    const plan = buildPlan(input({ availableSpecialTasks: 30 }));
    const day = dayOfLevel(plan, 75);

    expect(day).not.toBeNull();
    expect(plan[day!]).toBeGreaterThanOrEqual(75);
    expect(plan[day! - 1]).toBeLessThan(75);
  });

  test("is today for a level already reached and null for one out of reach", () => {
    const plan = buildPlan(input());

    expect(dayOfLevel(plan, 51)).toBe(0);
    expect(dayOfLevel(plan, 150)).toBeNull();
  });
});

test("the spare days are the most that can be skipped", () => {
  const seed = input({ bpLevel: 60 });
  const spare = daysToSpare(seed, 70);
  const finish = (skipped: number) =>
    buildForecast({ ...seed, daysRemaining: seed.daysRemaining - skipped }).possibleLevelsAllTasks;

  expect(spare).toBeGreaterThan(0);
  expect(finish(spare)).toBeGreaterThanOrEqual(70);
  expect(finish(spare + 1)).toBeLessThan(70);
  expect(daysToSpare(seed, 150)).toBe(0);
});

test("levels go on sale 28 days into a 91 day season", () => {
  expect(levelsOnSaleFrom(dayjs("2027-01-20")).format("YYYY-MM-DD")).toBe("2026-11-18");
});

test("counts the days left, never below zero and never past the longest plan", () => {
  const today = dayjs("2026-12-30T21:15:00");

  expect(daysUntil(dayjs("2027-01-20"), today)).toBe(21);
  expect(daysUntil(dayjs("2026-12-30"), today)).toBe(0);
  expect(daysUntil(dayjs("2026-12-01"), today)).toBe(0);
  expect(daysUntil(dayjs("2062-01-20"), today)).toBe(300);
  expect(daysUntil(dayjs("not a date"), today)).toBe(0);
});
