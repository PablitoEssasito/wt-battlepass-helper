import { expect, test } from "vitest";
import { buildForecast, ForecastInput } from "./forecast";
import { buildOffers } from "./offers";

const forecast = (overrides: Partial<ForecastInput> = {}) =>
  buildForecast({
    bpLevel: 60,
    levelProgress: 0,
    loginCount: 30,
    availableSpecialTasks: 20,
    daysRemaining: 36,
    targetLevel: 125,
    ...overrides,
  });

test("without a pass both passes are offered and the cheaper one is marked", () => {
  const [battle, improved] = buildOffers(forecast(), true);

  expect(battle).toMatchObject({ id: "battle", title: "Battle Pass and 28\u00a0levels", cost: 4900, best: false });
  expect(improved).toMatchObject({ id: "improved", title: "Improved Pass and 13\u00a0levels", cost: 4275, best: true });
});

test("the Improved Pass alone covers up to fifteen levels", () => {
  const [battle, improved] = buildOffers(forecast({ targetLevel: 99 }), false);

  expect(battle).toMatchObject({ title: "Battle Pass and 2\u00a0levels", cost: 2150, best: true });
  expect(improved).toMatchObject({ title: "Improved Pass", cost: 2500, best: false, buysLevels: false });
});

test("an owner of a pass is offered levels only", () => {
  const offers = buildOffers(forecast({ passOwned: "battle", targetLevel: 98 }), false);

  expect(offers).toEqual([
    { id: "levels", title: "1\u00a0level", cost: 75, best: true, buysLevels: true },
  ]);
});

test("a reachable reward behind the pass offers only the pass", () => {
  expect(buildOffers(forecast({ targetLevel: 75 }), true)).toMatchObject([{ id: "claim", cost: 2000 }]);
  expect(buildOffers(forecast({ targetLevel: 75 }), false)).toEqual([]);
});

test("nothing is offered to a player at the last level", () => {
  expect(buildOffers(forecast({ bpLevel: 150, targetLevel: 150 }), false)).toEqual([]);
});
