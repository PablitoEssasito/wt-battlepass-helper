import { goldenEagles } from "../helpers/format";
import type { Offer } from "../helpers/offers";
import { INK, pressOnKey } from "./draw";
import type { Road } from "./road";
import type { BridgePhase } from "./useJourney";

const PLANKS = ["#c9944f", "#c48e49", "#cd9954", "#c08a46"];

/** Guard rails on both banks: bent over the gap, straight once the bridge stands. */
export const Rails = ({ road, mended }: { road: Road; mended: boolean }) => {
  const { endX, farX, top } = road;
  const rail = (from: number, to: number, end: string) => {
    let posts = "";
    for (let x = from; x <= to; x += 24) posts += `M${x} ${top}v-17`;
    return (
      <>
        <path d={posts} stroke="#7d8583" strokeWidth="4" />
        <path
          d={mended ? `M${from - 6} ${top - 14}H${to + 6}` : end}
          stroke="#d9dedb"
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
        />
      </>
    );
  };
  return (
    <g aria-hidden="true">
      {rail(endX - 100, endX - 4, `M${endX - 106} ${top - 14}H${endX - 8}q14 1 22 13`)}
      {rail(farX + 6, farX + 104, `M${farX + 110} ${top - 14}H${farX + 10}q-14 -1 -20 11`)}
    </g>
  );
};

/** Trestles rise, planks land one by one, the rail comes last. */
export const Deck = ({ road, phase }: { road: Road; phase: BridgePhase }) => {
  const { endX, farX, top, height, roadDepth, riverWidth, small } = road;
  const bottom = top + roadDepth;
  const left = endX - 15;
  const span = riverWidth + 30;
  const planks = Math.ceil(span / 13);
  const plank = span / planks;

  const step = (kind: "rise" | "fade" | "drop", delay: number, fallDelay = 0) =>
    phase === "building"
      ? { className: kind, style: { animationDelay: `${delay}ms` } }
      : phase === "falling"
      ? { className: "fall", style: { animationDelay: `${fallDelay}ms` } }
      : {};

  return (
    <g aria-hidden="true">
      <g {...step("rise", 0)}>
        {[0.2, 0.8].map((share) => {
          const x = endX + riverWidth * share;
          return (
            <g key={share}>
              <path d={`M${x - 9} ${bottom}V${height}M${x + 9} ${bottom}V${height}`} stroke="#8a5c2e" strokeWidth="7" />
              <path
                d={`M${x - 9} ${bottom + 14}L${x + 9} ${height - 4}M${x + 9} ${bottom + 14}L${x - 9} ${height - 4}`}
                stroke="#a8743c"
                strokeWidth="4"
              />
            </g>
          );
        })}
      </g>
      <path {...step("fade", 300)} d={`M${left} ${bottom - 1}h${span}v13h${-span}Z`} fill="#94632f" />
      <rect {...step("fade", 1000)} x={left} y={top - 2} width={span} height={roadDepth + 1} fill="#8a5c2e" />
      {Array.from({ length: planks }, (_, i) => (
        <rect
          key={i}
          {...step("drop", 460 + (i * 640) / planks, i * 14)}
          x={(left + i * plank).toFixed(1)}
          y={top - 2}
          width={(plank - 0.9).toFixed(1)}
          height={roadDepth + 2}
          fill={PLANKS[(i * 7) % 4]}
        />
      ))}
      <g {...step("fade", 1150)} fill="none">
        <path d={`M${left} ${top + 21}h${span}M${left} ${top + 68}h${span}`} stroke="#6b4720" strokeWidth="13" opacity=".26" />
        <path d={`M${left} ${top + 3}h${span}M${left} ${bottom - 4}h${span}`} stroke="#f3efe4" strokeWidth="2.5" />
        <path
          d={`M${endX - 2} ${top + 29}h${riverWidth + 8}`}
          stroke="#f3efe4"
          strokeWidth="3.5"
          strokeDasharray={small ? "22 14" : "18 12"}
          opacity=".85"
        />
      </g>
      <g {...step("fade", 1330)} fill="none">
        <path
          d={Array.from({ length: 6 }, (_, i) => `M${endX - 8 + (i * (riverWidth + 16)) / 5} ${top}v-22`).join("")}
          stroke="#94632f"
          strokeWidth="5"
        />
        <path d={`M${endX - 12} ${top - 19}H${farX + 12}`} stroke="#d9a35c" strokeWidth="6" strokeLinecap="round" />
      </g>
    </g>
  );
};

interface PriceSignProps {
  road: Road;
  offer: Offer;
  picked: boolean;
  bridged: boolean;
  onToggle: () => void;
}

export const PriceSign = ({ road, offer, picked, bridged, onToggle }: PriceSignProps) => {
  const { pricePlate: plate, riverX, top, small } = road;
  if (!plate) return null;
  const foot = bridged ? top - 2 : top + 22;
  const spread = small ? 11 : 15;
  const price = goldenEagles(offer.cost);

  return (
    <g
      className="sign"
      role="button"
      tabIndex={0}
      aria-pressed={picked}
      aria-label={`${picked ? "Undo" : "Rebuild the bridge"}: ${offer.title}, ${price}`}
      onClick={onToggle}
      onKeyDown={pressOnKey(onToggle)}
    >
      <rect x={plate.left} y={plate.top} width={plate.width} height={foot - plate.top} fill="transparent" />
      <path
        d={`M${riverX - spread} ${foot}V${plate.top + 40}M${riverX + spread} ${foot}V${plate.top + 40}`}
        stroke="#5d3d22"
        strokeWidth="5"
      />
      <rect
        className="plate"
        x={plate.left}
        y={plate.top}
        width={plate.width}
        height={plate.height}
        rx="7"
        fill={picked ? "#f8c630" : "#fff"}
        stroke={INK}
        strokeWidth="2.5"
      />
      <text x={riverX} y={plate.top + 22} textAnchor="middle" fontSize={small ? 13.5 : 15} fontWeight="700" fill={INK}>
        {picked ? "Bridge rebuilt" : "Rebuild for"}
      </text>
      <text x={riverX} y={plate.top + 46} textAnchor="middle" fontSize={small ? 19 : 23} fontWeight="900" fill={INK}>
        {price}
      </text>
    </g>
  );
};
