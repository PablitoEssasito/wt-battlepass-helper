import { capitalise, longDate, oneDecimal } from "../helpers/format";
import type { Road } from "./road";
import type { Strip } from "./strip";

/** Everything that moves. React draws these elements, only the driver positions them. */
export interface DriverElements {
  back: SVGSVGElement;
  hills: SVGSVGElement;
  front: SVGSVGElement;
  tank: HTMLButtonElement;
  number: HTMLElement;
  tag: HTMLElement;
  knob: HTMLElement;
  output: HTMLOutputElement;
  picker: HTMLElement;
}

export type Driver = ReturnType<typeof createDriver>;

/** How quickly the tank catches up with the knob, in milliseconds. */
const CATCH_UP = 45;
const ARRIVED = 0.004;

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
const move = (x: number, y = 0) => `translate3d(${x}px,${y}px,0)`;

/**
 * Moves the tank, the camera and the knob without going through React.
 * Positions are counted in days from today; the day after the last one is the far bank.
 */
export const createDriver = (elements: Partial<DriverElements>, onIdle: () => void) => {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let road: Road | null = null;
  let strip: Strip | null = null;
  let tank = 0;
  let knob = 0;
  let aim = 0;
  let held = false;
  let frame = 0;
  let bridgeOpen = false;
  let shown: number | null = null;

  const limit = () => (road?.lastDay ?? 0) + (bridgeOpen ? 1 : 0);

  const describe = (day: number, across: boolean) => {
    if (!road) return;
    const level = across ? Math.max(road.target, road.levels[road.lastDay]) : road.levels[day];
    const place = across ? "past the bridge" : day === 0 ? "today" : longDate(road.days[day].date);
    const text = `${capitalise(place)}, level ${oneDecimal(level)}`;

    if (elements.number) elements.number.textContent = String(Math.floor(level));
    if (elements.tag) elements.tag.textContent = `Level ${oneDecimal(level)}`;
    if (elements.output) elements.output.textContent = text;
    if (elements.knob) {
      elements.knob.setAttribute("aria-valuenow", String(across ? road.lastDay + 1 : day));
      elements.knob.setAttribute("aria-valuemax", String(limit()));
      elements.knob.setAttribute("aria-valuetext", text);
    }
    elements.front?.querySelectorAll<SVGElement>("[data-day]").forEach((mark) => {
      mark.classList.toggle("now", !across && Number(mark.dataset.day) === day);
    });
    // The level tag passes over the month names, so they step back while it does.
    elements.front?.querySelectorAll<SVGElement>("[data-month]").forEach((label) => {
      const month = Number(label.dataset.month);
      const gap = road!.x(month) - road!.x(day);
      const covered = month === 0 ? gap > -72 : gap > -122 && gap < 62;
      label.style.opacity = covered && !across ? "0" : "1";
    });
  };

  const place = () => {
    if (!road || !strip) return;
    const { small, width, tankWidth, tankHeight, lastDay } = road;
    const camera = road.cameraAt(tank);
    const at = road.x(tank);
    const ground = road.y(at);
    const tilt = Math.atan((road.y(at + 30) - road.y(at - 30)) / 60);

    if (elements.back) elements.back.style.transform = move(-camera);
    if (elements.hills) elements.hills.style.transform = move(-camera * 0.45);
    if (elements.front) elements.front.style.transform = move(-camera);
    if (elements.tank)
      elements.tank.style.transform = `${move(at - camera - tankWidth * 0.46, ground + 9 - tankHeight)} rotate(${tilt}rad)`;
    if (elements.tag)
      elements.tag.style.transform = move(clamp(at - camera - 50, 4, width - 108), ground + (small ? 67 : 70));
    if (elements.knob) elements.knob.style.transform = move(strip.x(knob));
    if (elements.picker) {
      const { offsetWidth, offsetHeight } = elements.picker;
      elements.picker.style.left = `${clamp(at - camera - offsetWidth / 2, 6, width - offsetWidth - 6)}px`;
      elements.picker.style.top = `${ground - tankHeight - 12 - offsetHeight}px`;
    }

    const across = tank > lastDay + 0.5;
    const day = clamp(Math.round(tank), 0, lastDay);
    const next = across ? -1 : day;
    if (next !== shown) {
      shown = next;
      describe(day, across);
    }
  };

  const stop = () => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  const settle = (day: number) => {
    tank = knob = aim = day;
    place();
    onIdle();
  };

  /** One steady drive to a day, the way the tank answers a change of values. */
  const driveTo = (day: number) => {
    stop();
    held = false;
    aim = clamp(day, 0, limit());
    if (!road) return;
    const [from, to] = [tank, aim];
    const distance = Math.abs(road.x(to) - road.x(from));
    if (reducedMotion.matches || distance < 1) return settle(to);

    const duration = clamp(320 + distance * 1.7, 320, 1900);
    const start = performance.now();
    const step = (now: number) => {
      const done = clamp((now - start) / duration, 0, 1);
      const eased = done < 0.5 ? 2 * done * done : 1 - (2 - 2 * done) ** 2 / 2;
      if (done === 1) {
        frame = 0;
        return settle(to);
      }
      tank = knob = from + (to - from) * eased;
      place();
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };

  /** The knob goes straight to the aim while held; the tank follows within a few frames. */
  const chase = () => {
    if (frame) return;
    let last = performance.now();
    const step = (now: number) => {
      const elapsed = clamp(now - last, 0, 50);
      last = now;
      const share = reducedMotion.matches ? 1 : 1 - Math.exp(-elapsed / CATCH_UP);
      tank += (aim - tank) * share;
      knob = held ? aim : knob + (aim - knob) * share;
      if (!held && Math.abs(aim - tank) < ARRIVED && Math.abs(aim - knob) < ARRIVED) {
        frame = 0;
        return settle(aim);
      }
      place();
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
  };

  return {
    /** Call after every drawing of the scene. */
    setRoad(nextRoad: Road, nextStrip: Strip) {
      road = nextRoad;
      strip = nextStrip;
      shown = null;
      if (!frame && !held) tank = knob = aim = Math.min(tank, limit());
      place();
    },
    setBridgeOpen(open: boolean) {
      bridgeOpen = open;
      shown = null;
    },
    place,
    driveTo,
    driveToEnd: () => driveTo(limit()),
    /** Takes the tank in hand and tells where it stands. */
    grab() {
      stop();
      held = true;
      aim = tank;
      return tank;
    },
    pullTo(day: number) {
      aim = clamp(day, 0, limit());
      knob = aim;
      if (elements.knob && strip) elements.knob.style.transform = move(strip.x(knob));
      chase();
    },
    release() {
      held = false;
      aim = Math.round(aim);
      chase();
    },
    stepBy(days: number) {
      stop();
      aim = clamp(Math.round(aim) + days, 0, limit());
      chase();
    },
    knobDay: () => knob,
    stop,
  };
};
