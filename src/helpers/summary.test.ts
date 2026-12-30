import dayjs from "dayjs";
import { describe, expect, test } from "vitest";
import { buildForecast, ForecastInput } from "./forecast";
import { buildOffers, OfferId } from "./offers";
import { buildPlan, dayOfLevel, daysToSpare, daysUntil, levelsOnSaleFrom } from "./seasonPlan";
import { sentence, summarize } from "./summary";

const summary = (
  overrides: Partial<ForecastInput> = {},
  goal: { name?: string | null; needsPass?: boolean; buy?: OfferId; today?: string } = {}
) => {
  const today = dayjs(goal.today ?? "2026-12-30");
  const end = dayjs("2027-01-20");
  const daysRemaining = daysUntil(end, today);
  const input: ForecastInput = {
    bpLevel: 52,
    levelProgress: 4,
    loginCount: 66,
    availableSpecialTasks: 3,
    targetLevel: 75,
    ...overrides,
    daysRemaining,
  };
  const forecast = buildForecast(input);
  const needsPass = goal.needsPass ?? false;
  const result = summarize({
    forecast,
    goalName: goal.name === undefined ? "Jagdpanther G2" : goal.name,
    needsPass,
    today,
    end,
    daysRemaining,
    goalDay: dayOfLevel(buildPlan(input), forecast.targetLevel),
    daysToSpare: daysToSpare(input, forecast.targetLevel),
    bought: buildOffers(forecast, needsPass).find((offer) => offer.id === goal.buy) ?? null,
    levelsOnSaleFrom: levelsOnSaleFrom(end),
  });
  return { ...result, text: sentence(result).replace(/\u00a0/g, " "), support: result.support.replace(/\u00a0/g, " ") };
};

describe("the main sentence", () => {
  test("names the date when the goal is in reach", () => {
    const result = summary({ bpLevel: 60 });

    expect(result.state).toBe("onTime");
    expect(result.text).toMatch(/^You reach the Jagdpanther G2 on \d+ January$/);
    expect(result.support).toMatch(/^The season ends at level \d+\.\d\. You can skip \d+ days? and still make it\.$/);
  });

  test("names the missing levels when it is not", () => {
    const result = summary({ targetLevel: 100 }, { name: "loading screen" });

    expect(result.state).toBe("short");
    expect(result.text).toMatch(/^You stop \d+\.\d levels before the loading screen$/);
    expect(result.support).toMatch(/^The season ends on 20 January at level \d+\.\d\.$/);
  });

  test("names the price once an offer is picked", () => {
    const result = summary({ targetLevel: 100 }, { name: "loading screen", buy: "improved" });

    expect(result.state).toBe("bought");
    expect(result.text).toMatch(/^\d,\d{3} GE takes you to the loading screen$/);
    expect(result.support).toMatch(/^Buy the Improved Pass and \d+ levels before 20 January\.$/);
  });

  test("tells a pass owner to buy levels without an article", () => {
    const result = summary({ targetLevel: 100, passOwned: "battle" }, { name: "loading screen", buy: "levels" });

    expect(result.support).toMatch(/^Buy \d+ levels before 20 January\.$/);
  });

  test("says when levels go on sale while they are not sold yet", () => {
    const early = summary({ bpLevel: 0, loginCount: 0, availableSpecialTasks: 0, targetLevel: 150 }, { buy: "battle", today: "2026-10-22" });

    expect(early.support).toContain("Levels go on sale on 18 November.");
  });

  test("a reached reward is yours, or waits for a pass", () => {
    expect(summary({ bpLevel: 80 }).text).toBe("The Jagdpanther G2 is already yours");
    const waiting = summary({ bpLevel: 80 }, { needsPass: true });
    expect(waiting.text).toBe("You have reached the Jagdpanther G2");
    expect(waiting.support).toMatch(/^A Battle Pass claims it\. The season ends at level/);
  });

  test("works for a level without a reward", () => {
    expect(summary({ bpLevel: 60, targetLevel: 70 }, { name: null }).text).toMatch(/^You reach level 70 on /);
    expect(summary({ bpLevel: 70, targetLevel: 70 }, { name: null }).text).toBe("You have reached level 70");
    expect(summary({ targetLevel: 140 }, { name: null }).text).toMatch(/^You stop \d+\.\d levels before level 140$/);
  });

  test("handles the last level", () => {
    const result = summary({ bpLevel: 150, levelProgress: 0, targetLevel: 150 }, { name: "Steel Fury title" });

    expect(result.text).toBe("The Steel Fury title is already yours");
    expect(result.support).toBe("The season ends at level 150.0.");
  });

  test("handles the last day and the days after it", () => {
    const last = summary({}, { today: "2027-01-20" });
    expect(last.text).toBe("The season ends today, 22.6 levels before the Jagdpanther G2");
    expect(last.support).toBe("You finish at level 52.4.");
    expect(last.pace).toBe("No days are left for tasks.");

    const after = summary({}, { today: "2027-01-21" });
    expect(after.state).toBe("ended");
    expect(after.text).toBe("This season has ended");
    expect(after.support).toContain("enter its end date under More");
  });
});

describe("the pace sentence", () => {
  test("follows the tempo", () => {
    expect(summary({ bpLevel: 80 }).pace).toBe("Nothing left to grind for it.");
    expect(summary({ bpLevel: 74, levelProgress: 9 }).pace).toBe("Daily logins alone get you there. Tasks are optional.");
    expect(summary({ bpLevel: 60 }).pace).toMatch(/^You need \d\.\d points a day from tasks\. Easy and medium tasks give 5\.$/);
    expect(summary({ targetLevel: 150 }).pace).toMatch(/The most you can make is \d\.\d\.$/);
  });

  test("never shows a need equal to the ceiling when it is above it", () => {
    // One point short: 21 days of 5.7 points and a need that is only slightly higher.
    for (let levelProgress = 0; levelProgress < 10; levelProgress += 1) {
      for (let bpLevel = 50; bpLevel < 60; bpLevel += 1) {
        const { state, pace } = summary({ bpLevel, levelProgress });
        const [need, most] = [...pace.matchAll(/\d+\.\d/g)].map(Number);
        if (state === "short") expect(need).toBeGreaterThan(most);
      }
    }
  });

  test("adds that the reward needs a pass", () => {
    expect(summary({ bpLevel: 60 }, { needsPass: true }).pace).toContain("The Jagdpanther G2 also needs a pass.");
  });
});
