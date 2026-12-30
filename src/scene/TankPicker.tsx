import { useEffect, useRef } from "react";
import { TankId, tanks } from "./vehicles";

interface Props {
  chosen: TankId;
  onPick: (tank: TankId) => void;
  onClose: () => void;
  /** Lets the driver keep the bubble above the tank. */
  place: (element: HTMLElement | null) => void;
}

function TankPicker({ chosen, onPick, onClose, place }: Props) {
  const pressed = useRef<HTMLButtonElement>(null);
  useEffect(() => pressed.current?.focus({ preventScroll: true }), []);

  return (
    <div
      className="tank-picker"
      role="group"
      aria-label="Choose your tank"
      ref={place}
      onKeyDown={(event) => event.key === "Escape" && onClose()}
    >
      {(Object.keys(tanks) as TankId[]).map((id) => (
        <button
          key={id}
          ref={id === chosen ? pressed : undefined}
          type="button"
          aria-pressed={id === chosen}
          onClick={() => onPick(id)}
        >
          <img src={tanks[id].src} alt="" width={112} height={112 / tanks[id].ratio} />
          {tanks[id].name}
        </button>
      ))}
    </div>
  );
}

export default TankPicker;
