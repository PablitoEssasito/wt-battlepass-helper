import dayjs, { Dayjs } from "dayjs";
import { useEffect, useLayoutEffect, useState } from "react";
import ForecastPanel from "./components/ForecastPanel";
import PlayerFields from "./components/PlayerFields";
import Rules from "./components/Rules";
import SiteFooter from "./components/SiteFooter";
import { season } from "./data/season";
import { seasonMilestones } from "./data/seasonMilestones";
import { track, trackOnce } from "./helpers/analytics";
import { buildForecast } from "./helpers/forecast";
import { count, longDate } from "./helpers/format";
import { buildOffers, Offer, OfferId } from "./helpers/offers";
import { loadPlayer, loadTank, PlayerValues, savePlayer, saveTank } from "./helpers/playerStorage";
import { buildPlan, dayOfLevel, daysToSpare, daysUntil, levelsOnSaleFrom } from "./helpers/seasonPlan";
import { summarize } from "./helpers/summary";
import type { RoadReward } from "./scene/road";
import SeasonRoad from "./scene/SeasonRoad";
import { isTank, TankId } from "./scene/vehicles";

/** An end date this far past the known one means the player is already planning the next season. */
const NEXT_SEASON_AFTER = 30;

const isReward = (level: number) => seasonMilestones.some((reward) => reward.level === level);

const describeSeason = (end: Dayjs, today: Dayjs, isNext: boolean) => {
  const name = isNext ? "Next season" : `Season ${season.number}, ${season.name}`;
  if (today.isAfter(end, "day")) return `${name}. Ended on ${longDate(end)}`;
  const days = end.startOf("day").diff(today.startOf("day"), "day");
  return days === 0 ? `${name}. Last day` : `${name}. ${count(days, "day")} left`;
};

function App() {
  const today = dayjs();
  const [loaded] = useState(() => loadPlayer(today));
  const [values, setValues] = useState(loaded.values);
  const [numbersFrom, setNumbersFrom] = useState(loaded.numbersFrom);
  const [customGoal, setCustomGoal] = useState(() => !isReward(loaded.values.targetLevel));
  const [boughtId, setBoughtId] = useState<OfferId | null>(null);
  const [tankId, setTankId] = useState<TankId>(() => {
    const saved = loadTank();
    return isTank(saved) ? saved : "t34";
  });

  // index.html hides the example player from someone with saved values until this point.
  useLayoutEffect(() => document.documentElement.classList.remove("returning"), []);
  useEffect(() => {
    if (numbersFrom) savePlayer(values, numbersFrom);
  }, [values, numbersFrom]);

  const end = dayjs(values.endDate);
  const ended = today.isAfter(end, "day");
  const isNextSeason = end.diff(dayjs(season.endDate), "day") > NEXT_SEASON_AFTER;
  const daysRemaining = daysUntil(end, today);
  const input = { ...values, daysRemaining };
  const forecast = buildForecast(input);
  const { targetLevel } = forecast;
  const plan = buildPlan(input);
  const goalDay = dayOfLevel(plan, targetLevel);

  const rewards: RoadReward[] = seasonMilestones.map((reward) => ({
    level: reward.level,
    place: reward.place,
    // Another season has other vehicles, so only the lasting names and drawings are safe.
    name: isNextSeason ? reward.generalName : reward.name,
    picture: isNextSeason ? undefined : reward.picture,
    claimable: !reward.needsPass || values.passOwned !== "none",
  }));
  const goal = rewards.find((reward) => reward.level === targetLevel);
  if (!goal) rewards.push({ level: targetLevel, name: "your goal", place: "milestone", claimable: true });
  const needsPass = goal !== undefined && !customGoal && !goal.claimable;

  const offers = ended ? [] : buildOffers(forecast, needsPass);
  const hasGap = !ended && forecast.levelsToBuy > 0;
  const bought = hasGap ? offers.find((offer) => offer.id === boughtId) ?? null : null;
  // A purchase ends with the gap it closed; it must not come back with the next gap.
  if (boughtId && !bought) setBoughtId(null);

  const summary = summarize({
    forecast,
    goalName: goal && !customGoal ? goal.name : null,
    needsPass,
    today,
    end,
    daysRemaining,
    goalDay,
    daysToSpare: daysToSpare(input, targetLevel),
    bought,
    levelsOnSaleFrom: levelsOnSaleFrom(end),
  });

  const daysOld = numbersFrom ? today.startOf("day").diff(numbersFrom.startOf("day"), "day") : 0;
  const note = ended
    ? null
    : !numbersFrom
    ? "Example player. Enter your own numbers."
    : daysOld > 0
    ? `Saved ${count(daysOld, "day")} ago. Update your level and logins.`
    : null;

  const change = (next: Partial<PlayerValues>) => {
    setValues({ ...values, ...next });
    if ("bpLevel" in next || "levelProgress" in next || "loginCount" in next) {
      setNumbersFrom(today);
      trackOnce("calculator_used");
    }
  };
  const pickGoal = (level: number, custom: boolean, via: "field" | "sign") => {
    setCustomGoal(custom);
    if (level === targetLevel) return;
    setValues({ ...values, targetLevel: level });
    track("goal_set", { goal: custom ? "custom" : String(level), via });
  };
  const toggleOffer = (offer: Offer, via: "sign" | "list") => {
    const picking = bought?.id !== offer.id;
    setBoughtId(picking ? offer.id : null);
    if (picking) track("bridge_built", { offer: offer.id, via });
  };
  const bridgeOffer = hasGap ? bought ?? offers.find((offer) => offer.best) ?? null : null;

  return (
    <>
      <SeasonRoad
        today={today}
        plan={plan}
        rewards={rewards}
        target={targetLevel}
        trip={JSON.stringify([values, bought?.id])}
        destination={summary.state === "onTime" && goalDay !== null ? goalDay : daysRemaining}
        offer={bridgeOffer}
        bought={bought !== null}
        onToggleOffer={() => bridgeOffer && toggleOffer(bridgeOffer, "sign")}
        onPickGoal={(level) => pickGoal(level, !isReward(level), "sign")}
        tankId={tankId}
        onPickTank={(tank) => {
          setTankId(tank);
          saveTank(tank);
          track("tank_picked", { tank });
        }}
      >
        <header>
          <h1>War Thunder Battle Pass Calculator</h1>
          <p>{describeSeason(end, today, isNextSeason)}</p>
        </header>
        <div className="answer" aria-live="polite">
          <p className="headline">
            {summary.before}
            <span className={summary.name.length < 17 ? "nowrap" : undefined}>{summary.name}</span>
            {summary.after}
          </p>
          <p>{summary.support}</p>
        </div>
      </SeasonRoad>
      <main>
        <div className="panel">
          <PlayerFields
            values={values}
            rewards={rewards.filter((reward) => reward.place !== "milestone")}
            customGoal={customGoal}
            note={note}
            conflict={
              forecast.hasInputConflict
                ? `Your logins${forecast.passPoints > 0 ? " and Improved Pass" : ""} alone give more than this level. Check the numbers.`
                : null
            }
            ended={ended}
            onChange={change}
            onGoal={(level, custom) => pickGoal(level, custom, "field")}
          />
          <ForecastPanel
            contributions={forecast.contributions}
            seasonOver={daysRemaining === 0}
            pace={summary.pace}
            offers={offers}
            selectable={hasGap}
            picked={bought?.id ?? null}
            onToggleOffer={(offer) => toggleOffer(offer, "list")}
          />
        </div>
        <Rules />
      </main>
      <SiteFooter />
    </>
  );
}

export default App;
