import { KeyboardEvent, PointerEvent, RefCallback, RefObject, useRef } from "react";
import { trackOnce } from "../helpers/analytics";
import { longDate, oneDecimal } from "../helpers/format";
import type { Driver } from "./driver";
import type { Road } from "./road";
import type { Chip, Strip } from "./strip";

const LINE = 62;
const YELLOW = "#f8c630";
const FAR = "#aab4b7";

const pinColor = ({ sign }: Chip) => (sign.isGoal ? YELLOW : sign.far ? FAR : "#fff");

/** The painted line, the river and the pins that tie the signs to their days. */
const Line = ({ strip, paid }: { strip: Strip; paid: boolean }) => {
  const { startX, endX, width, gapWidth, farStart, hasFar, chips, ticks } = strip;
  const inset = gapWidth > 40 ? 17 : 10;
  const wave = (gapWidth - 2 * inset) / 4;
  const ripple = (y: number) => `M${endX + inset} ${y}q${wave} -6 ${wave * 2} 0t${wave * 2} 0`;

  return (
    <svg aria-hidden="true" fill="none">
      <path d={`M${startX - 14} ${LINE}H${endX + 6}`} stroke="#2f373b" strokeWidth="16" strokeLinecap="round" />
      {hasFar && (
        <>
          <path d={`M${farStart - 6} ${LINE}H${width - 4}`} stroke="#2f373b" strokeWidth="16" strokeLinecap="round" />
          <path
            d={`M${farStart + 2} ${LINE}H${width - 6}`}
            stroke="#fff"
            strokeWidth="4"
            strokeDasharray="14 12"
            opacity={paid ? 0.95 : 0.4}
          />
          {paid ? (
            <path d={`M${endX} ${LINE}H${farStart}`} stroke="#d9a35c" strokeWidth="16" strokeDasharray="5 1.5" />
          ) : (
            <path d={ripple(LINE - 5) + ripple(LINE + 5)} stroke="#e59a86" strokeWidth="3.5" />
          )}
        </>
      )}
      <path d={`M${startX} ${LINE}H${endX}`} stroke="#fff" strokeWidth="4" strokeDasharray="14 12" />
      <path d={ticks.map((tick) => `M${tick.x.toFixed(1)} ${LINE + 7}v8`).join("")} stroke="#d5dcde" strokeWidth="2" />
      {chips.map((chip) => {
        const foot = Math.min(Math.max(chip.x, chip.left + 7), chip.left + chip.width - 7);
        return (
          <g key={chip.sign.level}>
            <path d={`M${foot} 37L${chip.x} ${LINE - 3}`} stroke={pinColor(chip)} strokeWidth="3" />
            <circle cx={chip.x} cy={LINE} r="5" fill={pinColor(chip)} />
          </g>
        );
      })}
    </svg>
  );
};

const describeChip = ({ sign }: Chip, road: Road) =>
  sign.day === null
    ? `Drive to the river. ${sign.label} at level ${sign.level} is ${oneDecimal(sign.level - road.levels[road.lastDay])} levels further`
    : `Drive to ${longDate(road.days[sign.day].date)}, ${sign.label} at level ${sign.level}`;

interface Props {
  road: Road | null;
  strip: Strip | null;
  paid: boolean;
  driver: RefObject<Driver | null>;
  lane: RefObject<HTMLDivElement | null>;
  knob: RefCallback<HTMLElement>;
  output: RefCallback<HTMLOutputElement>;
}

/** The whole season as one slider, with rewards above it and levels below. */
function DayStrip({ road, strip, paid, driver, lane, knob, output }: Props) {
  const slide = useRef<{ id: number; shift: number } | null>(null);
  const still = !road || road.lastDay === 0;

  const pullTo = (event: PointerEvent, shift: number) => {
    const left = lane.current?.getBoundingClientRect().left ?? 0;
    if (strip) driver.current?.pullTo(strip.dayAt(event.clientX - left - shift));
  };
  const start = (event: PointerEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    if (event.button || still || !strip || !driver.current || target.closest(".chip")) return;
    const onKnob = target.getAttribute("role") === "slider";
    const left = event.currentTarget.getBoundingClientRect().left;
    // Taking the knob off-centre must not make it jump.
    const shift = onKnob ? event.clientX - left - strip.x(driver.current.knobDay()) : 0;
    slide.current = { id: event.pointerId, shift };
    event.currentTarget.setPointerCapture(event.pointerId);
    driver.current.grab();
    pullTo(event, shift);
    event.currentTarget.querySelector<HTMLElement>("[role=slider]")?.focus({ preventScroll: true });
    trackOnce("strip_used");
  };
  const drag = (event: PointerEvent) => {
    if (slide.current?.id === event.pointerId) pullTo(event, slide.current.shift);
  };
  const drop = (event: PointerEvent) => {
    if (slide.current?.id !== event.pointerId) return;
    slide.current = null;
    driver.current?.release();
  };
  const step = (event: KeyboardEvent) => {
    const days = {
      ArrowLeft: -1,
      ArrowDown: -1,
      ArrowRight: 1,
      ArrowUp: 1,
      PageDown: -7,
      PageUp: 7,
      Home: -Infinity,
      End: Infinity,
    }[event.key];
    if (days === undefined || still) return;
    event.preventDefault();
    driver.current?.stepBy(days);
    trackOnce("strip_used");
  };

  return (
    <div className="strip">
      <div className="strip-head">
        <span id="strip-label">Drive to any day</span>
        <output ref={output} />
      </div>
      <div
        className="lane"
        ref={lane}
        onPointerDown={start}
        onPointerMove={drag}
        onPointerUp={drop}
        onPointerCancel={drop}
      >
        {road && strip && (
          <>
            <Line strip={strip} paid={paid} />
            {strip.chips.map((chip) => (
              <button
                key={chip.sign.level}
                type="button"
                className={`chip${chip.sign.isGoal ? " goal" : ""}${chip.sign.far ? " far" : ""}`}
                style={{ left: chip.left, width: chip.width }}
                aria-label={describeChip(chip, road)}
                onClick={() => {
                  if (chip.sign.day === null) driver.current?.driveToEnd();
                  else driver.current?.driveTo(chip.sign.day);
                  trackOnce("strip_used");
                }}
              >
                <span>
                  <b>{chip.sign.level}</b>
                  {chip.named && chip.sign.label}
                </span>
              </button>
            ))}
            <span className="strip-level first" style={{ left: strip.startX - 14 }}>
              {!road.small && "Level "}
              {oneDecimal(road.levels[0])}
            </span>
            {road.lastDay > 0 && (
              <span className="strip-level last" style={{ left: strip.endX + 8 }}>
                {oneDecimal(road.levels[road.lastDay])}
              </span>
            )}
            {strip.ticks.map(
              (tick) =>
                tick.labelled && (
                  <span key={tick.level} className="strip-level" style={{ left: tick.x }}>
                    {tick.level}
                  </span>
                )
            )}
          </>
        )}
        <div
          className="knob"
          ref={knob}
          role="slider"
          tabIndex={0}
          aria-labelledby="strip-label"
          aria-valuemin={0}
          aria-valuemax={road?.lastDay ?? 0}
          aria-valuenow={0}
          aria-disabled={still}
          onKeyDown={step}
        />
      </div>
    </div>
  );
}

export default DayStrip;
