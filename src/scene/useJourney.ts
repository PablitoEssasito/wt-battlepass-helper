import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createDriver, Driver, DriverElements } from "./driver";
import type { Road } from "./road";
import type { Strip } from "./strip";

export type BridgePhase = "none" | "building" | "built" | "falling";

/** The tank waits this long, until the last plank is down. */
const BUILD_TIME = 1700;
const FALL_TIME = 720;

interface Journey {
  /** Null until the width of the screen is known. */
  drawing: { road: Road; strip: Strip } | null;
  /** Changes whenever the player changes something the tank should answer. */
  trip: string;
  /** The day to drive to, unless the goal is paid for. */
  destination: number;
  bought: boolean;
}

/** Decides when the bridge stands and where the tank goes. The driver does the moving. */
export const useJourney = ({ drawing, trip, destination, bought }: Journey) => {
  const [phase, setPhase] = useState<BridgePhase>("none");
  const elements = useRef<Partial<DriverElements>>({});
  const driver = useRef<Driver | null>(null);
  const builtAt = useRef(0);
  const latest = useRef({ phase, bought, destination });
  const drawn = drawing !== null;

  useLayoutEffect(() => {
    latest.current = { phase, bought, destination };
  });

  /** Once the tank is back and nothing is paid for, the planks go down. */
  const takeBridgeDown = useCallback(() => {
    if (latest.current.bought || latest.current.phase === "none") return;
    setPhase("falling");
  }, []);

  useLayoutEffect(() => {
    const created = createDriver(elements.current, takeBridgeDown);
    driver.current = created;
    return () => created.stop();
  }, [takeBridgeDown]);

  useLayoutEffect(() => {
    if (drawing) driver.current?.setRoad(drawing.road, drawing.strip);
  });

  useEffect(() => {
    if (phase !== "falling") return;
    const timer = setTimeout(() => setPhase("none"), FALL_TIME);
    return () => clearTimeout(timer);
  }, [phase]);

  useEffect(() => {
    const tank = driver.current;
    if (!drawn || !tank) return;

    if (!bought) {
      tank.setBridgeOpen(false);
      tank.driveTo(latest.current.destination);
      return;
    }

    if (latest.current.phase === "none" || latest.current.phase === "falling") {
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      builtAt.current = performance.now() + (calm ? 0 : BUILD_TIME);
      setPhase("building");
    }
    tank.driveToEnd();
    // A change made while the planks land only waits for the rest of them.
    const timer = setTimeout(() => {
      setPhase("built");
      tank.setBridgeOpen(true);
      tank.driveToEnd();
    }, Math.max(builtAt.current - performance.now(), 0));
    return () => clearTimeout(timer);
  }, [trip, bought, drawn]);

  return { phase, elements: elements.current, driver };
};
