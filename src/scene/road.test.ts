import dayjs from "dayjs";
import { describe, expect, test } from "vitest";
import { seasonMilestones } from "../data/seasonMilestones";
import { buildForecast, ForecastInput } from "../helpers/forecast";
import { buildPlan } from "../helpers/seasonPlan";
import { buildRoad, Plate, RoadReward } from "./road";
import { buildStrip } from "./strip";
import { rewardPictures, tanks } from "./vehicles";

const today = dayjs("2026-12-30");
const states: Record<string, Partial<ForecastInput> & { pass?: boolean; bought?: boolean }> = {
  "the example": {},
  "a reward in reach": { bpLevel: 60 },
  "a goal far away": { targetLevel: 150 },
  "a paid goal": { targetLevel: 125, bought: true },
  "a custom goal between rewards": { targetLevel: 103 },
  "a custom goal in reach": { bpLevel: 60, targetLevel: 70 },
  "many rewards in reach": { bpLevel: 48, levelProgress: 0, availableSpecialTasks: 200 },
  "everything reached": { bpLevel: 150, levelProgress: 0, targetLevel: 150 },
  "a new player": { bpLevel: 0, levelProgress: 0, loginCount: 0, daysRemaining: 91 },
  "neighbours in reach": { bpLevel: 95, targetLevel: 125, availableSpecialTasks: 60 },
  "all rewards within a day": { bpLevel: 48, availableSpecialTasks: 200, daysRemaining: 1 },
  "a reward at the river bank": { bpLevel: 80, targetLevel: 125 },
  "the last day": { daysRemaining: 0 },
  "one day left": { daysRemaining: 1, bpLevel: 74, levelProgress: 5 },
  "the longest plan": { daysRemaining: 300, bpLevel: 0 },
};

const build = (width: number, state: (typeof states)[string]) => {
  const { pass = false, bought = false, ...overrides } = state;
  const input: ForecastInput = {
    bpLevel: 52,
    levelProgress: 4,
    loginCount: 66,
    availableSpecialTasks: 3,
    daysRemaining: 21,
    targetLevel: 75,
    ...overrides,
  };
  const target = input.targetLevel!;
  const rewards: RoadReward[] = seasonMilestones.map((milestone) => ({
    ...milestone,
    claimable: pass || !milestone.needsPass,
  }));
  if (!rewards.some((reward) => reward.level === target))
    rewards.push({ level: target, name: "your goal", place: "milestone", claimable: true });

  return buildRoad({
    width,
    today,
    plan: buildPlan(input),
    rewards,
    target,
    bought,
    priced: buildForecast(input).levelsToBuy > 0,
    tank: tanks.t34,
    pictures: rewardPictures,
  });
};

const overlaps = (a: Plate, b: Plate) =>
  a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height;

const pairs = <T,>(items: T[]) => items.flatMap((a, i) => items.slice(i + 1).map((b) => [a, b] as const));

for (const width of [360, 390, 768, 1000, 1440, 1920]) {
  describe(`at ${width} px`, () => {
    for (const [name, state] of Object.entries(states)) {
      test(name, () => {
        const road = build(width, state);
        const signs = [...road.near, ...road.across];
        const plates = signs.map((sign) => sign.plate);
        if (road.pricePlate) plates.push(road.pricePlate);

        for (const { x, plate } of signs) {
          // The pole has to end under its own plate, and no plate may climb into the headline.
          expect(x).toBeGreaterThan(plate.left);
          expect(x).toBeLessThan(plate.left + plate.width);
          expect(plate.top).toBeGreaterThan(road.small ? 238 : 250);
        }
        for (const [a, b] of pairs(road.near)) expect(b.x - a.x).toBeGreaterThan(road.rewardWidth * 0.79);
        for (const { x } of road.near) expect(x).toBeLessThan(road.endX);
        if (name !== "all rewards within a day")
          expect(signs.some((sign) => sign.isGoal && sign.compact)).toBe(false);

        for (const [a, b] of pairs(plates)) expect(overlaps(a, b)).toBe(false);
        for (const plate of plates) {
          expect(plate.left).toBeGreaterThanOrEqual(0);
          expect(plate.left + plate.width).toBeLessThanOrEqual(road.world);
        }
        for (const day of [0, road.lastDay / 2, road.lastDay, road.lastDay + 0.5, road.lastDay + 1]) {
          expect(road.dayAt(road.x(day))).toBeCloseTo(day, 6);
          expect(road.cameraAt(day)).toBeGreaterThanOrEqual(0);
          expect(road.cameraAt(day)).toBeLessThanOrEqual(road.world - road.width + 0.001);
        }

        const gutter = Math.min(Math.max(16, width * 0.034), 52);
        const strip = buildStrip(road, width - 2 * gutter);
        for (const [a, b] of pairs(strip.chips)) {
          expect(Math.max(a.left, b.left)).toBeGreaterThanOrEqual(Math.min(a.left + a.width, b.left + b.width) - 0.001);
        }
        for (const chip of strip.chips) {
          expect(chip.left).toBeGreaterThanOrEqual(-0.001);
          expect(chip.left + chip.width).toBeLessThanOrEqual(strip.width + 0.001);
        }
        if (road.lastDay > 0) {
          for (const day of [0, road.lastDay / 3, road.lastDay])
            expect(strip.dayAt(strip.x(day))).toBeCloseTo(day, 6);
        }

        const numbers = JSON.stringify({ ...road, days: road.days.map((day) => [day.x, day.y]), strip });
        // JSON turns NaN and Infinity into null; only `day` of a sign across the river may be null.
        expect(numbers.replace(/"day":null/g, "").replace(/"pricePlate":null/g, "")).not.toContain("null");
      });
    }
  });
}

test("the goal is always on the road or across the river", () => {
  for (const width of [390, 1440]) {
    for (const state of Object.values(states)) {
      const road = build(width, state);
      const signs = [...road.near, ...road.across];
      expect(signs.filter((sign) => sign.isGoal)).toHaveLength(1);
    }
  }
});
