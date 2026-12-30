import dayjs from "dayjs";
import { battlepassRules } from "../data/battlepassRules";
import { season } from "../data/season";
import { seasonMilestones } from "../data/seasonMilestones";
import { capitalise, count, goldenEagles, longDate } from "../helpers/format";
import { pointsFromChallenges } from "../helpers/pointsFromChallenges";
import { levelsOnSaleFrom } from "../helpers/seasonPlan";

const rules = battlepassRules;
const end = dayjs(season.endDate);
const start = end.subtract(rules.totalDays, "day");
const improvedLevels = rules.premiumPoints / 10;

const loginSteps = rules.loginBrackets.map((lastDay, index) => ({
  days: `${index ? rules.loginBrackets[index - 1] + 1 : 1} to ${lastDay}`,
  points: index + 1,
}));

const priceSteps = rules.levelPriceTiers.map(({ boughtBelow, price }, index) => {
  const from = index ? rules.levelPriceTiers[index - 1].boughtBelow + 1 : 1;
  return {
    levels: Number.isFinite(boughtBelow) ? `${from} to ${boughtBelow}` : `${from} and up`,
    price,
  };
});

const coupons = seasonMilestones.filter((reward) => reward.place === "crates");

/** The rules behind the numbers, for players and for search engines. Every figure comes from src/data. */
function Rules() {
  return (
    <section className="rules" aria-labelledby="rules-heading">
      <h2 id="rules-heading">How the War Thunder Battle Pass works</h2>

      <div>
        <h3>How many points is a Battle Pass level?</h3>
        <p>
          Every level takes 10 progress points. The last reward of the season stands at level{" "}
          {rules.maxLevel}, so it takes {(rules.maxLevel * 10).toLocaleString("en-US")} points.
        </p>
      </div>

      <div>
        <h3>How many points can you get in a day?</h3>
        <p>
          An easy task gives {rules.easyTaskPoints} points and a medium one {rules.mediumTaskPoints}. A
          special task gives {rules.specialTaskPoints} and has no daily limit. Logging in is worth more the
          more days you have logged in this season:
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">Login day</th>
              <th scope="col">Points</th>
            </tr>
          </thead>
          <tbody>
            {loginSteps.map((step) => (
              <tr key={step.days}>
                <td>{step.days}</td>
                <td>{step.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Challenges add {rules.challengePoints} points each, {pointsFromChallenges(rules.challengeBonusAfter)}{" "}
          for all {rules.challengeBonusAfter}. This WT BP calculator does not predict them. Finish one, type in
          your new level, and the forecast follows.
        </p>
      </div>

      <div>
        <h3>When does Season {season.number} end?</h3>
        <p>
          Season {season.number}, {season.name}, began on {start.format("D MMMM YYYY")} and ends on{" "}
          {end.format("D MMMM YYYY")}. To plan a season this page does not know yet, type its end date into
          the calculator under More.
        </p>
      </div>

      <div>
        <h3>What are the Season {season.number} rewards?</h3>
        <table>
          <thead>
            <tr>
              <th scope="col">Level</th>
              <th scope="col">Reward</th>
              <th scope="col">Pass</th>
            </tr>
          </thead>
          <tbody>
            {seasonMilestones.map((reward) => (
              <tr key={reward.level}>
                <td>{reward.level}</td>
                <td>{capitalise(reward.name)}</td>
                <td>{reward.needsPass ? "Needed" : "Free"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {coupons.length === 2 && (
          <p>
            The upgrade coupons at levels {coupons[0].level} and {coupons[1].level} together pay for the next
            Battle Pass.
          </p>
        )}
      </div>

      <div>
        <h3>What does it cost to buy levels?</h3>
        <p>
          The Battle Pass costs {goldenEagles(rules.battlePassCost)}. The Improved Pass costs{" "}
          {goldenEagles(rules.improvedPassCost)} and adds {count(improvedLevels, "level")} at once. Single
          levels go on sale {rules.levelsOnSaleAfterDays} days into the season, on {longDate(levelsOnSaleFrom(end))},
          and get more expensive as you buy:
        </p>
        <table>
          <thead>
            <tr>
              <th scope="col">Bought level</th>
              <th scope="col">Price each</th>
            </tr>
          </thead>
          <tbody>
            {priceSteps.map((step) => (
              <tr key={step.levels}>
                <td>{step.levels}</td>
                <td>{goldenEagles(step.price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          The {improvedLevels} levels of the Improved Pass count as bought, so the next one costs{" "}
          {goldenEagles(rules.levelPriceTiers[1].price)}.
        </p>
      </div>
    </section>
  );
}

export default Rules;
