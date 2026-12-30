import type { Road, Sign } from "./road";

export interface Chip {
  sign: Sign;
  /** Point on the strip the chip belongs to. */
  x: number;
  left: number;
  width: number;
  /** Room for the name; without it only the level fits. */
  named: boolean;
}

export type Strip = ReturnType<typeof buildStrip>;

const PADDING = 18;
const GAP = 4;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

const chipWidth = (sign: Sign, named: boolean) => {
  const level = String(sign.level).length * 11;
  return named ? sign.label.length * 8 + level + 28 : Math.max(level + 18, 44);
};

/** The whole road on one line: days, the river, and the first rewards behind it. */
export const buildStrip = (road: Road, width: number) => {
  const { lastDay, levels, target, near, across, small } = road;
  const hasFar = across.length > 0;
  const gapWidth = hasFar ? (small ? 30 : 54) : 0;
  const farWidth = hasFar ? (small ? 66 : Math.min(width * 0.24, 280)) : 0;
  /** Where the season ends. */
  const endX = hasFar ? width - farWidth - gapWidth : width - PADDING;
  const farAt = (index: number) => endX + gapWidth + ((index + 0.5) * farWidth) / across.length;
  const bankX = hasFar ? farAt(0) : endX;

  const x = (day: number) => {
    if (day > lastDay) return endX + (day - lastDay) * (bankX - endX);
    return lastDay > 0 ? PADDING + ((endX - PADDING) * day) / lastDay : PADDING;
  };
  const dayAt = (at: number) => {
    if (at > endX && bankX > endX) return lastDay + clamp((at - endX) / (bankX - endX), 0, 1);
    return clamp((at - PADDING) / (endX - PADDING), 0, 1) * lastDay;
  };

  const stops = [
    ...near
      .filter((sign) => sign.level > levels[0] + 0.001)
      .map((sign) => ({ sign, x: x(sign.day ?? lastDay) })),
    ...across.map((sign, index) => ({ sign, x: farAt(index) })),
  ];
  // Left to right first, then back from the right edge, so no chip leaves the strip.
  const place = (named: Set<number>) => {
    let edge = -Infinity;
    const placed = stops.map((stop, index) => {
      const chip = chipWidth(stop.sign, named.has(index));
      const left = Math.max(clamp(stop.x - chip / 2, 0, width - chip), edge + GAP);
      edge = left + chip;
      return { left, width: chip };
    });
    edge = width + GAP;
    for (const chip of [...placed].reverse()) {
      chip.left = Math.min(chip.left, edge - GAP - chip.width);
      edge = chip.left;
    }
    return placed;
  };

  // The goal gets its name first, then the others while every chip still sits over its mark.
  let named = new Set<number>();
  const order = stops.map((_, index) => index);
  order.sort((a, b) => Number(stops[b].sign.level === target) - Number(stops[a].sign.level === target));
  for (const index of order) {
    const attempt = new Set([...named, index]);
    const fits = place(attempt).every(
      (chip, at) =>
        chip.left >= 0 && Math.abs(chip.left + chip.width / 2 - stops[at].x) < chip.width / 2 - 8
    );
    if (fits) named = attempt;
  }
  const chips: Chip[] = place(named).map((chip, index) => ({
    ...stops[index],
    ...chip,
    named: named.has(index),
  }));

  // Level marks at a round step that leaves them room.
  const [first, last] = [levels[0], levels[lastDay]];
  const wanted = (last - first) / Math.max((endX - PADDING) / 58, 1);
  const every = [5, 10, 20, 50].find((step) => step >= wanted) ?? 50;
  const ticks: { level: number; x: number; labelled: boolean }[] = [];
  for (let level = Math.floor(first / every + 1) * every; level < last; level += every) {
    const day = levels.findIndex((reached) => reached >= level);
    const before = levels[day - 1];
    const at = x(day - 1 + (level - before) / (levels[day] - before));
    ticks.push({
      level,
      x: at,
      labelled: at > PADDING + (small ? 62 : 78) && at < endX - 46,
    });
  }

  return { width, startX: PADDING, endX, gapWidth, farStart: endX + gapWidth, hasFar, chips, ticks, x, dayAt };
};
