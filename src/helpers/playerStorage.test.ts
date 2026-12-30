import dayjs from "dayjs";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { season } from "../data/season";
import { buildForecast } from "./forecast";
import { exampleValues, loadPlayer, loadTank, PlayerValues, savePlayer, saveTank } from "./playerStorage";
import { daysUntil } from "./seasonPlan";

const today = dayjs("2026-12-30T10:00:00");
const values: PlayerValues = {
  bpLevel: 61,
  levelProgress: 7,
  loginCount: 70,
  availableSpecialTasks: 5,
  targetLevel: 100,
  passOwned: "battle",
  endDate: "2027-01-20",
};

let store: Record<string, string>;
beforeEach(() => {
  store = {};
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, value: string) => {
      store[key] = value;
    },
  });
});
afterEach(() => vi.unstubAllGlobals());

test("saved values come back with the day they were typed", () => {
  savePlayer(values, today);
  const loaded = loadPlayer(today.add(5, "day"));

  expect(loaded.values).toEqual(values);
  expect(loaded.numbersFrom?.format("YYYY-MM-DD")).toBe("2026-12-30");
});

test("values from another season are dropped, the tank stays", () => {
  savePlayer(values, today);
  saveTank("m4");
  store["wtbp-player"] = store["wtbp-player"].replace(`"season":${season.number}`, `"season":${season.number - 1}`);

  expect(loadPlayer(today).numbersFrom).toBeNull();
  expect(loadTank()).toBe("m4");
});

describe("anything unusable falls back to the example", () => {
  const broken: Record<string, string> = {
    "not JSON": "{oops",
    "not an object": "12",
    "no values": JSON.stringify({ season: season.number }),
    "a level past the end": JSON.stringify({ season: season.number, values: { ...values, bpLevel: 151 } }),
    "a text instead of a number": JSON.stringify({ season: season.number, values: { ...values, loginCount: "70" } }),
    "an unknown pass": JSON.stringify({ season: season.number, values: { ...values, passOwned: "gold" } }),
    "a broken date": JSON.stringify({ season: season.number, values: { ...values, endDate: "soon" } }),
  };

  for (const [name, content] of Object.entries(broken)) {
    test(name, () => {
      store["wtbp-player"] = content;
      expect(loadPlayer(today)).toEqual({ values: exampleValues(today), numbersFrom: null });
    });
  }

  test("blocked storage", () => {
    const blocked = () => {
      throw new Error("blocked");
    };
    vi.stubGlobal("localStorage", { getItem: blocked, setItem: blocked });

    expect(loadPlayer(today).numbersFrom).toBeNull();
    expect(() => savePlayer(values, today)).not.toThrow();
    expect(loadTank()).toBeNull();
    expect(() => saveTank("m4")).not.toThrow();
  });
});

test("the example player is believable on every day of the season", () => {
  const end = dayjs(season.endDate);
  for (let left = 91; left >= 0; left -= 1) {
    const day = end.subtract(left, "day");
    const example = exampleValues(day);
    const forecast = buildForecast({ ...example, daysRemaining: daysUntil(end, day) });

    expect(example.loginCount).toBeLessThanOrEqual(91 - left);
    expect(example.levelProgress).toBeLessThan(10);
    expect(forecast.hasInputConflict).toBe(false);
  }
});
