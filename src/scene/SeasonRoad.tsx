import { MouseEvent, PointerEvent, ReactNode, useLayoutEffect, useRef, useState } from "react";
import type { Offer } from "../helpers/offers";
import { Deck, PriceSign, Rails } from "./Bridge";
import DayStrip from "./DayStrip";
import type { DriverElements } from "./driver";
import { Days, Ground, Hills, Sky } from "./Landscape";
import RewardSign from "./RewardSign";
import { buildRoad, RoadInput } from "./road";
import { buildStrip } from "./strip";
import TankPicker from "./TankPicker";
import { useJourney } from "./useJourney";
import { rewardPictures, TankId, tanks } from "./vehicles";

interface Props extends Pick<RoadInput, "today" | "plan" | "rewards" | "target"> {
  /** Heading and main sentence, laid over the sky. */
  children: ReactNode;
  /** Changes with everything the tank should react to. */
  trip: string;
  destination: number;
  /** The way across the river, if the goal lies behind it. */
  offer: Offer | null;
  bought: boolean;
  onToggleOffer: () => void;
  onPickGoal: (level: number) => void;
  tankId: TankId;
  onPickTank: (tank: TankId) => void;
}

/** Below this a press is a click, above it a drag. */
const DRAG_START = 7;

function SeasonRoad(props: Props) {
  const { offer, bought, tankId, today, plan, rewards, target } = props;
  const [widths, setWidths] = useState<{ scene: number; lane: number } | null>(null);
  const [picking, setPicking] = useState(false);
  const scene = useRef<HTMLElement>(null);
  const lane = useRef<HTMLDivElement>(null);
  const tankButton = useRef<HTMLButtonElement>(null);
  const grab = useRef<{ id: number; from: number; at: number; dragging: boolean } | null>(null);
  const dragged = useRef(false);

  useLayoutEffect(() => {
    const measure = () => {
      const next = { scene: scene.current!.clientWidth, lane: lane.current!.clientWidth };
      setWidths((now) => (now?.scene === next.scene && now.lane === next.lane ? now : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(scene.current!);
    return () => observer.disconnect();
  }, []);

  const tank = tanks[tankId];
  const road =
    widths &&
    buildRoad({
      width: widths.scene,
      today,
      plan,
      rewards,
      target,
      bought,
      priced: offer !== null,
      tank,
      pictures: rewardPictures,
    });
  const strip = road && widths && buildStrip(road, widths.lane);
  const { phase, elements, driver } = useJourney({
    drawing: road && strip && { road, strip },
    trip: props.trip,
    destination: props.destination,
    bought,
  });
  // Refs that hand the moving elements to the driver.
  const [refs] = useState(() => {
    const keep =
      <K extends keyof DriverElements>(key: K) =>
      (element: DriverElements[K] | null) => {
        elements[key] = element ?? undefined;
      };
    return {
      back: keep("back"),
      hills: keep("hills"),
      front: keep("front"),
      tank: (element: HTMLButtonElement | null) => {
        tankButton.current = element;
        keep("tank")(element);
      },
      number: keep("number"),
      tag: keep("tag"),
      knob: keep("knob"),
      output: keep("output"),
      picker: (element: HTMLElement | null) => {
        keep("picker")(element);
        driver.current?.place();
      },
    };
  });

  const closePicker = () => {
    setPicking(false);
    tankButton.current?.focus({ preventScroll: true });
  };

  // Dragging works anywhere in the scene and always the same way: right is forward.
  const press = (event: PointerEvent) => {
    dragged.current = false;
    if (event.button || !road || (event.target as Element).closest(".tank-picker")) return;
    grab.current = { id: event.pointerId, from: event.clientX, at: 0, dragging: false };
  };
  const drag = (event: PointerEvent<HTMLElement>) => {
    const held = grab.current;
    if (!held || held.id !== event.pointerId || !road || !driver.current) return;
    const distance = event.clientX - held.from;
    if (!held.dragging) {
      if (Math.abs(distance) < DRAG_START) return;
      held.dragging = true;
      held.at = road.x(driver.current.grab());
      dragged.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      setPicking(false);
    }
    driver.current.pullTo(road.dayAt(held.at + distance));
  };
  const letGo = (event: PointerEvent) => {
    if (grab.current?.id !== event.pointerId) return;
    if (grab.current.dragging) driver.current?.release();
    grab.current = null;
  };
  const click = (event: MouseEvent) => {
    if (dragged.current) {
      dragged.current = false;
      event.stopPropagation();
    } else if (picking && !(event.target as Element).closest(".tank-picker, .tank")) {
      setPicking(false);
    }
  };

  return (
    <>
      <section
        className="scene"
        aria-label="The road to the end of the season"
        ref={scene}
        style={road ? { height: road.height } : undefined}
        onPointerDown={press}
        onPointerMove={drag}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        onClickCapture={click}
      >
        {road && (
          <>
            <Sky road={road} layer={refs.back} />
            <Hills road={road} layer={refs.hills} />
            <svg
              ref={refs.front}
              className="layer"
              viewBox={`0 0 ${road.world} ${road.height}`}
              width={road.world}
              height={road.height}
            >
              <Ground road={road} />
              <Rails road={road} mended={phase !== "none"} />
              {[...road.near, ...road.across].map((sign) => (
                <RewardSign key={sign.level} sign={sign} road={road} onPick={props.onPickGoal} />
              ))}
              <Days road={road} />
              {phase !== "none" && <Deck road={road} phase={phase} />}
              {offer && (
                <PriceSign
                  road={road}
                  offer={offer}
                  picked={bought}
                  bridged={phase !== "none"}
                  onToggle={props.onToggleOffer}
                />
              )}
            </svg>
            <div className="level-tag" ref={refs.tag} aria-hidden="true" />
            <button
              type="button"
              className="tank"
              ref={refs.tank}
              aria-label={`Your tank, ${tank.name}. Choose another`}
              aria-expanded={picking}
              style={{ width: road.tankWidth, height: road.tankHeight }}
              onClick={() => setPicking(!picking)}
            >
              <img src={tank.src} alt="" draggable={false} width={road.tankWidth} height={road.tankHeight} />
              <b
                ref={refs.number}
                style={{
                  left: `${tank.number.left}%`,
                  top: `${tank.number.top}%`,
                  fontSize: road.small ? 11.3 : 15.8,
                }}
              />
            </button>
          </>
        )}
        {props.children}
        {road && picking && (
          <TankPicker
            chosen={tankId}
            place={refs.picker}
            onClose={closePicker}
            onPick={(id) => {
              props.onPickTank(id);
              closePicker();
            }}
          />
        )}
      </section>
      <DayStrip
        road={road}
        strip={strip}
        paid={bought}
        driver={driver}
        lane={lane}
        knob={refs.knob}
        output={refs.output}
      />
    </>
  );
}

export default SeasonRoad;
