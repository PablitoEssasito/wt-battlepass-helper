import type { Dayjs } from "dayjs";
import type { RewardPicture, RewardPlace } from "../data/seasonMilestones";
import { capitalise, oneDecimal, shortDate } from "../helpers/format";
import { dayOfLevel } from "../helpers/seasonPlan";

export interface RoadReward {
  level: number;
  /** Written to follow "the". */
  name: string;
  /** "milestone" is a plain stone for a goal that is not a reward. */
  place: RewardPlace | "milestone";
  picture?: RewardPicture;
  /** False while the player has no pass for it. */
  claimable: boolean;
}

export interface RoadInput {
  width: number;
  today: Dayjs;
  /** Level at the end of each day, today first. */
  plan: number[];
  rewards: RoadReward[];
  target: number;
  /** An offer is picked, so the goal across the river is paid for. */
  bought: boolean;
  /** The goal lies past the season's end, so a price stands at the river. */
  priced: boolean;
  tank: { ratio: number; scale: number };
  pictures: Record<RewardPicture, { ratio: number; scale: number }>;
}

export interface Plate {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Sign extends RoadReward {
  label: string;
  status: string;
  isGoal: boolean;
  /** Across the river: the levels run out before it. */
  far: boolean;
  /** Day it is reached, or null for one across the river. */
  day: number | null;
  x: number;
  /** Where the reward stands. */
  ground: number;
  pictureWidth: number;
  pictureHeight: number;
  plate: Plate;
  /** Room for the number at the start of the plate. */
  levelWidth: number;
  /** Too crowded for the name: the plate shows only the number. */
  compact: boolean;
}

export interface RoadDay {
  day: number;
  x: number;
  y: number;
  date: Dayjs;
}

export type Road = ReturnType<typeof buildRoad>;

/** How much of the far bank a phone shows while the tank waits at the river. */
const PHONE_FAR_VIEW = 172;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

interface Slot {
  want: number;
  low: number;
  high: number;
  size: number;
}

/**
 * Keeps things in a row from covering each other, each as close to its own place as it can be.
 * Returns their left edges, or nothing when they do not fit.
 */
const lineUp = (slots: Slot[], gap: number): number[] | null => {
  const earliest: number[] = [];
  slots.forEach((slot, i) => {
    earliest[i] = Math.max(slot.low, i ? earliest[i - 1] + slots[i - 1].size + gap : -Infinity);
  });
  const latest: number[] = [];
  for (let i = slots.length - 1; i >= 0; i -= 1)
    latest[i] = Math.min(slots[i].high, i < slots.length - 1 ? latest[i + 1] - slots[i].size - gap : Infinity);

  if (slots.some((_, i) => earliest[i] > latest[i] + 0.001)) return null;
  const placed: number[] = [];
  slots.forEach((slot, i) => {
    const after = i ? placed[i - 1] + slots[i - 1].size + gap : -Infinity;
    placed[i] = Math.min(Math.max(slot.want, slot.low, after), latest[i]);
  });
  return placed;
};

/** Every position in the scene for one screen width and one set of player values. */
export const buildRoad = (input: RoadInput) => {
  const { width, today, plan, target, bought, priced, tank, pictures } = input;
  const small = width < 640;
  const height = small ? 574 : 604;
  /** Upper edge of the road at the river. */
  const top = height - 130;
  const roadDepth = 92;
  const lastDay = plan.length - 1;
  const [current, finish] = [plan[0], plan[lastDay]];

  const tankWidth = (small ? 136 : 190) * tank.scale;
  const tankHeight = tankWidth / tank.ratio;
  const rewardWidth = small ? 128 : 160;
  const riverWidth = small ? 102 : 178;
  const farStep = rewardWidth + (small ? 26 : 30);
  const farLead = small ? 12 : 34;
  const moundHeight = small ? 42 : 54;

  const rewards = [...input.rewards].sort((a, b) => a.level - b.level);
  const beyond = rewards.filter((reward) => reward.level > finish + 0.001);
  const goalAt = beyond.findIndex((reward) => reward.level === target);
  const far =
    goalAt === -1
      ? beyond.slice(0, 2)
      : beyond.slice(goalAt, goalAt + (small ? 1 : 2));

  // Days are as wide as the screen allows; what does not fit scrolls with the tank.
  const shoulder = small ? 32 : 58;
  const reached = rewards.filter((reward) => reward.level <= finish + 0.001);
  const behind = reached.filter((reward) => reward.level <= current + 0.001).slice(-1);
  const coming = reached.filter((reward) => reward.level > current + 0.001);
  // Rewards on this side stand next to each other and leave the river bank free.
  const spotGap = rewardWidth * 0.8;
  const firstSpot = small ? 76 : 102;
  const moundFoot = rewardWidth * 0.94;
  const spotsWidth = firstSpot + spotGap * (behind.length + coming.length - 1) + moundFoot;

  const farWidth = riverWidth + shoulder + farStep * far.length + 40;
  const leftRoom = small ? 150 : 206;
  const dayWidth = Math.max(
    small ? 36 : 26,
    Math.min((width - leftRoom - farWidth) / Math.max(lastDay, 1), 60)
  );
  const startX = Math.max(
    leftRoom,
    width - farWidth - lastDay * dayWidth,
    spotsWidth - lastDay * dayWidth - shoulder
  );
  const endX = startX + lastDay * dayWidth + shoulder;
  const farX = endX + riverWidth;
  const world = Math.max(farX + Math.max(farStep * far.length, small ? 190 : 0) + 40, width);
  const riverX = endX + riverWidth / 2;

  // The day after the last one is the far bank, reached over the bridge.
  const lastX = startX + lastDay * dayWidth;
  const crossing = farX + tankWidth * 0.56 - lastX;
  const x = (day: number) =>
    day <= lastDay ? startX + day * dayWidth : lastX + (day - lastDay) * crossing;
  const dayAt = (at: number) =>
    at <= lastX ? (at - startX) / dayWidth : lastDay + (at - lastX) / crossing;
  const y = (at: number) =>
    top +
    (6 * Math.sin(at / 250) + 3.5 * Math.sin(at / 93 + 1)) * clamp((endX - 90 - at) / 220, 0, 1);

  /** Left edge of the view while the tank stands at `day`. */
  const cameraAt = (day: number) => {
    const follow = clamp(x(day) - width * (small ? 0.4 : 0.5), 0, world - width);
    if (!priced) return follow;
    // Near the river the view also takes in the goal on the other side.
    const goalEdge = farX + (small ? PHONE_FAR_VIEW : farStep + 38);
    return follow + Math.max(goalEdge - width - follow, 0) * clamp((day - lastDay + 5) / 4, 0, 1);
  };

  const pricePlate: Plate = {
    left: riverX - (small ? 50 : 69),
    top: top - (small ? 136 : 166),
    width: small ? 100 : 138,
    height: 56,
  };

  const buildSign = (reward: RoadReward, at: number, day: number | null, status: string): Sign => {
    const picture =
      reward.place === "vehicle" && reward.picture ? pictures[reward.picture] : undefined;
    const pictureWidth = picture ? rewardWidth * picture.scale : rewardWidth;
    const pictureHeight = picture
      ? pictureWidth / picture.ratio
      : reward.place === "milestone"
      ? 46
      : rewardWidth * 0.42;
    const pole =
      reward.place === "gate" ? 66 : reward.place === "vehicle" || reward.place === "milestone" ? 54 : 60;
    const label = capitalise(reward.name);
    const ground = y(at) - 24 - moundHeight;
    const levelWidth = String(reward.level).length * 14;
    const textWidth = Math.max(label.length * (small ? 7.6 : 8.1), status.length * (small ? 6.6 : 7));

    return {
      ...reward,
      label,
      status,
      isGoal: reward.level === target,
      far: day === null,
      day,
      x: at,
      ground,
      pictureWidth,
      pictureHeight,
      levelWidth,
      compact: false,
      plate: {
        left: 0,
        top: ground - pictureHeight - pole,
        width: textWidth + levelWidth + 30,
        height: 46,
      },
    };
  };

  const near = [
    ...behind.map((reward) => ({
      reward,
      day: 0,
      want: startX - (small ? 74 : 104),
      status: reward.claimable ? "Yours" : "Needs a pass",
    })),
    ...coming.map((reward) => {
      const day = dayOfLevel(plan, reward.level) ?? lastDay;
      const date = shortDate(today.add(day, "day"));
      return { reward, day, want: x(day), status: reward.claimable ? date : `${date}, needs a pass` };
    }),
  ];
  const spots = lineUp(
    near.map(({ want }) => ({ want, low: firstSpot, high: endX - moundFoot, size: 0 })),
    spotGap
  );
  const nearSigns = near.map(({ reward, day, want, status }, i) =>
    buildSign(reward, spots ? spots[i] : want, day, status)
  );
  const across = far.map((reward, i) =>
    buildSign(
      reward,
      farX + farLead + farStep * (i + 0.5),
      null,
      bought && reward.level === target
        ? "Yours with this buy"
        : `${oneDecimal(reward.level - finish)} short`
    )
  );

  /**
   * One row of plates, each above its own pole. A plate shows only the number until its name
   * turns out to fit; the goal gets the first pick of the room.
   */
  const hang = (signs: Sign[], left: number, right: number) => {
    const place = () =>
      lineUp(
        signs.map(({ x: pole, plate }) => ({
          want: pole - plate.width / 2,
          low: Math.max(pole - plate.width + 18, left),
          high: Math.min(pole - 18, right - plate.width),
          size: plate.width,
        })),
        4
      );
    const fullWidths = signs.map(({ plate }) => plate.width);
    const shrink = (sign: Sign) => {
      sign.compact = true;
      sign.plate.width = sign.levelWidth + 22;
    };
    signs.forEach(shrink);
    const goalFirst = signs.map((_, i) => i).sort((a, b) => Number(signs[b].isGoal) - Number(signs[a].isGoal));
    for (const i of goalFirst) {
      signs[i].compact = false;
      signs[i].plate.width = fullWidths[i];
      if (!place()) shrink(signs[i]);
    }
    const lefts = place();
    signs.forEach((sign, i) => {
      sign.plate.left = lefts ? lefts[i] : sign.x - sign.plate.width / 2;
    });
  };
  hang(nearSigns, 5, priced ? pricePlate.left - 4 : world - 5);
  hang(across, small ? 5 : farX + 5, world - 5);

  // On a phone a long name would leave the screen, so its plate hangs above the price instead.
  if (small && across[0]) {
    const { plate } = across[0];
    const edge = farX + PHONE_FAR_VIEW - 4;
    if (plate.left + plate.width > edge) {
      plate.left = edge - plate.width;
      plate.top = Math.min(plate.top, pricePlate.top - plate.height - 4);
    }
  }

  const days: RoadDay[] = plan.map((_, day) => ({
    day,
    x: x(day),
    y: y(x(day)),
    date: today.add(day, "day"),
  }));

  return {
    width,
    height,
    small,
    world,
    top,
    roadDepth,
    startX,
    endX,
    farX,
    riverX,
    riverWidth,
    moundHeight,
    rewardWidth,
    dayWidth,
    lastDay,
    levels: plan,
    target,
    tankWidth,
    tankHeight,
    days,
    /** On this side of the river, in the order of the road. */
    near: nearSigns,
    across,
    pricePlate: priced ? pricePlate : null,
    x,
    y,
    dayAt,
    cameraAt,
  };
};
