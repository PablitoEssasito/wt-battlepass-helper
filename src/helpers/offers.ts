import { battlepassRules } from "../data/battlepassRules";
import type { Forecast } from "./forecast";
import { count } from "./format";

export type OfferId = "battle" | "improved" | "levels" | "claim";

export interface Offer {
  id: OfferId;
  title: string;
  cost: number;
  /** The cheapest way to the goal, shown at the bridge. */
  best: boolean;
  /** Levels are not on sale from the first day of a season, unlike the passes. */
  buysLevels: boolean;
}

/** What gets the player to the goal: a pass, levels, or only the pass that claims the reward. */
export const buildOffers = (forecast: Forecast, needsPass: boolean): Offer[] => {
  const { levelsToBuy, levelsAfterPass, passOwned, cheaperWithImproved } = forecast;

  if (levelsToBuy > 0 && passOwned === "none") {
    return [
      {
        id: "battle",
        title: `Battle Pass and ${count(levelsToBuy, "level")}`,
        cost: forecast.withBattlePassCost,
        best: !cheaperWithImproved,
        buysLevels: true,
      },
      {
        id: "improved",
        title:
          levelsAfterPass > 0
            ? `Improved Pass and ${count(levelsAfterPass, "level")}`
            : "Improved Pass",
        cost: forecast.withImprovedCost,
        best: cheaperWithImproved,
        buysLevels: levelsAfterPass > 0,
      },
    ];
  }

  if (levelsToBuy > 0) {
    return [
      {
        id: "levels",
        title: count(levelsToBuy, "level"),
        cost: forecast.manualCost,
        best: true,
        buysLevels: true,
      },
    ];
  }

  return needsPass
    ? [
        {
          id: "claim",
          title: "Battle Pass, to claim it",
          cost: battlepassRules.battlePassCost,
          best: true,
          buysLevels: false,
        },
      ]
    : [];
};
