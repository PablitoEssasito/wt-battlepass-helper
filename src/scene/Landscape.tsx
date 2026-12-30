import { memo, ReactNode, RefCallback } from "react";
import { random } from "./draw";
import { Bale, Church, Cloud, Fence, Fir, House, Mill, Oak, Poplar, Reed } from "./pieces";
import type { Road } from "./road";

const WALLS = ["#f5e6c8", "#e9d2ab", "#fbf3e2"];
const ROOFS = ["#b5523b", "#9c4a35", "#a8653a"];

type Stop = [offset: number, color: string, opacity?: number];

const Stops = ({ stops }: { stops: Stop[] }) =>
  stops.map(([offset, color, opacity]) => (
    <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
  ));

const At = ({ x, y, children }: { x: number; y: number; children: ReactNode }) => (
  <g transform={`translate(${x.toFixed(0)} ${y.toFixed(0)})`}>{children}</g>
);

/** A line of hills that closes at the bottom of the scene. */
const ridge = (
  { height, top }: Road,
  shape: { size: number; lift: number; stretch: number; seed: number; length: number }
) => {
  const { size, lift, stretch, seed, length } = shape;
  let path = `M-40 ${height}`;
  for (let x = -40; x <= length; x += 28) {
    const wave = 0.5 + 0.5 * Math.sin(x / stretch + seed) + 0.35 * Math.sin((x / stretch) * 2.6 + seed);
    path += `L${x} ${(top - lift - size * wave).toFixed(0)}`;
  }
  return `${path}V${height}Z`;
};

/** Follows the road surface between two points, shifted down by `offset`. */
const along = ({ y }: Road, from: number, to: number, offset = 0) => {
  let path = "";
  for (let x = from; x < to; x += 20) path += `L${x.toFixed(0)} ${(y(x) + offset).toFixed(1)}`;
  return `${path}L${to.toFixed(0)} ${(y(to) + offset).toFixed(1)}`;
};

const hillsWidth = ({ world, width }: Road) => world * 0.45 + width + 60;

const sizeOf = (width: number, { height }: Road) => ({
  viewBox: `0 0 ${width} ${height}`,
  width,
  height,
  className: "layer",
});

// Drawing the landscape is the heavy part, and most changes leave it as it was.
const sameGround = (a: { road: Road }, b: { road: Road }) =>
  a.road === b.road ||
  (a.road.width === b.road.width &&
    a.road.world === b.road.world &&
    a.road.endX === b.road.endX &&
    a.road.farX === b.road.farX &&
    a.road.lastDay === b.road.lastDay &&
    a.road.days[0].date.isSame(b.road.days[0].date, "day"));

export const Sky = memo(function Sky({
  road,
  layer,
}: {
  road: Road;
  layer: RefCallback<SVGSVGElement>;
}) {
  const { world, height, top, farX, riverX, small } = road;
  const sun = { cx: riverX + (small ? 10 : 14), cy: top - (small ? 92 : 98) };

  return (
    <svg ref={layer} {...sizeOf(world, road)} aria-hidden="true">
      <defs>
        <linearGradient id="sky-day" x2="0" y2="1">
          <Stops stops={[[0, "#8fd3f2"], [0.8, "#d9f0f2"]]} />
        </linearGradient>
        <linearGradient id="sky-dusk" x2="0" y2="1">
          <Stops stops={[[0, "#b9a3d6"], [0.34, "#eda3ac"], [0.62, "#ffc08a"], [0.8, "#ffe3a3"]]} />
        </linearGradient>
        <linearGradient id="sky-along" gradientUnits="userSpaceOnUse" x1="0" x2={farX + 60}>
          <Stops stops={[[0.22, "#000"], [0.6, "#666"], [0.95, "#fff"]]} />
        </linearGradient>
        <linearGradient id="sky-haze" x2="0" y2="1">
          <Stops stops={[[0.3, "#fff", 0], [1, "#fff", 0.5]]} />
        </linearGradient>
        <mask id="sky-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={world} height={height}>
          <rect width={world} height={height} fill="url(#sky-along)" />
        </mask>
      </defs>
      <rect width={world} height={height} fill="url(#sky-day)" />
      <rect width={world} height={height} fill="url(#sky-dusk)" mask="url(#sky-mask)" />
      <circle {...sun} r="84" fill="#fff3c4" opacity=".35" />
      <circle {...sun} r="54" fill="#fff0b0" />
      {Array.from({ length: Math.ceil((farX + 300) / 330) }, (_, i) => (
        <At
          key={i}
          x={i * 330 + 90 + random(i) * 120}
          y={small ? 268 + random(i + 4) * 14 : 232 + random(i + 4) * 50}
        >
          <Cloud scale={0.55 + random(i + 7) * 0.5} />
        </At>
      ))}
      <rect y={top - 190} width={world} height="190" fill="url(#sky-haze)" />
    </svg>
  );
}, sameGround);

export const Hills = memo(function Hills({
  road,
  layer,
}: {
  road: Road;
  layer: RefCallback<SVGSVGElement>;
}) {
  const length = hillsWidth(road);
  return (
    <svg ref={layer} {...sizeOf(length, road)} aria-hidden="true">
      <defs>
        <linearGradient id="hill" gradientUnits="userSpaceOnUse" x1="0" x2={length}>
          <Stops stops={[[0, "#a5cfc6"], [0.6, "#d9c79a"], [1, "#c98f8b"]]} />
        </linearGradient>
      </defs>
      <path d={ridge(road, { size: 46, lift: 44, stretch: 170, seed: 1, length })} fill="url(#hill)" />
    </svg>
  );
}, sameGround);

/** Fields, then a village, then a forest by the river. */
const Countryside = ({ road }: { road: Road }) => {
  const { endX, y } = road;
  const span = endX - 64;
  const churchX = span * 0.47;
  const pieces: ReactNode[] = [];

  for (let x = 14, i = 0; x < span; i += 1) {
    const share = x / span;
    const pick = random(i);
    const size = random(i + 50);
    let piece: ReactNode;
    let room: number;

    if (share < 0.33) {
      if (pick < 0.28) [piece, room] = [<Poplar h={74 + size * 30} />, 30];
      else if (pick < 0.5) [piece, room] = [<Bale />, 30];
      else if (pick < 0.68) [piece, room] = [<Oak h={48 + size * 20} />, 52];
      else if (pick < 0.84) [piece, room] = [<Fence />, 62];
      else
        [piece, room] = [
          <>
            <Poplar h={60 + size * 30} />
            <g transform="translate(17 0)">
              <Poplar h={84} />
            </g>
          </>,
          54,
        ];
    } else if (share < 0.63) {
      if (pick < 0.78)
        [piece, room] = [<House w={40 + size * 18} wall={WALLS[i % 3]} roof={ROOFS[(i + 1) % 3]} />, 62];
      else [piece, room] = [<Oak h={50 + size * 18} />, 46];
    } else {
      [piece, room] = [<Fir h={60 + size * 52} />, 20 + size * 10];
    }

    const at = x + room * 0.4;
    if (share < 0.33 || Math.abs(at - churchX) > 74)
      pieces.push(
        <At key={i} x={at} y={y(at) - 22 + random(i + 9) * 8}>
          {piece}
        </At>
      );
    x += room + 8;
  }

  const mills = Math.max(Math.round(span / 1100), 1);
  return (
    <>
      <At x={churchX} y={y(churchX) - 26}>
        <Church />
      </At>
      {Array.from({ length: mills }, (_, i) => {
        const from = (span / mills) * i;
        const at = from + Math.max(Math.min(span * 0.27, 300), 190);
        // On a short road the mill would stand in the churchyard.
        return (
          from / span < 0.33 &&
          Math.abs(at - churchX) > 110 && (
            <At key={`mill-${i}`} x={at} y={y(at) - 26}>
              <Mill />
            </At>
          )
        );
      })}
      {pieces}
    </>
  );
};

const Bricks = ({ x, width, from, to }: { x: number; width: number; from: number; to: number }) => {
  let path = "";
  for (let y = from + 14, row = 0; y < to; y += 13, row += 1) {
    path += `M${x} ${y}h${width}`;
    for (let at = row % 2 ? 9 : 18; at < width; at += 22) path += `M${x + at} ${y}v13`;
  }
  return <path d={path} stroke="#7d7060" strokeWidth="1.4" opacity=".7" />;
};

/** The broken end of the road slab, from its upper to its lower edge. */
const brokenEdge = ({ top, roadDepth, small }: Road, x: number, side: 1 | -1, offset = 0) => {
  const scale = small ? 0.72 : 1;
  const edge = [[4, 0], [12, 9], [6, 24], [-8, 30], [-4, 46], [9, 52], [14, 68], [2, 76], [-3, roadDepth]];
  return edge
    .map(([dx, dy]) => `L${(x + side * (dx * scale + offset)).toFixed(1)} ${top + dy}`)
    .join("");
};

/** The river from the hills to the viewer, with what is left of the bridge. */
const River = ({ road }: { road: Road }) => {
  const { top, height, roadDepth, endX, farX, riverX, riverWidth, small } = road;
  const scale = small ? 0.72 : 1;
  const bottom = top + roadDepth;
  const pierWidth = 25 * scale;

  const wall = (x: number) => (
    <>
      <path d={`M${x} ${bottom}h${60 * scale}V${height}h${-60 * scale}Z`} fill="#a59582" />
      <path d={`M${x} ${bottom}h${60 * scale}v12h${-60 * scale}Z`} fill="#c4b5a0" />
      <Bricks x={x} width={60 * scale} from={bottom} to={height} />
    </>
  );
  const slab = (x: number, side: 1 | -1, offset: number, fill: string) => (
    <path d={`M${x - side * 60} ${top}${brokenEdge(road, x, side, offset)}L${x - side * 60} ${bottom}Z`} fill={fill} />
  );
  const rods = (x: number, side: 1 | -1) =>
    [22, 45, 72].map((y, i) => (
      <path
        key={y}
        d={`M${x + side * 6 * scale} ${top + y}q${side * 12 * scale} ${i % 2 ? -5 : 3} ${side * 17 * scale} ${i % 2 ? 4 : 10}`}
        stroke="#a5583a"
        strokeWidth="2"
        fill="none"
      />
    ));
  const chunk = (x: number, y: number, size: number, angle: number) => (
    <>
      <ellipse cx={x} cy={y + 15 * size} rx={26 * size} ry={5 * size} fill="#ffe9bd" opacity=".5" />
      <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`}>
        <path d="M-20 -9 16 -12 22 6 -16 10Z" fill="#4b5358" />
        <path d="M-16 10 22 6 21 14 -14 17Z" fill="#9b8d80" />
        <path d="M-8 -1 8 -2.5" stroke="#fff" strokeWidth="3" opacity=".85" />
      </g>
    </>
  );

  return (
    <>
      <path
        d={`M${riverX + 96 * scale} ${top - 52}C${riverX + 10} ${top - 47} ${endX - 44 * scale} ${top - 34} ${endX - 4} ${top + 4}V${height}H${farX + 4}V${top + 4}C${farX - 8} ${top - 22} ${riverX + 50 * scale} ${top - 34} ${riverX + 120 * scale} ${top - 52}Z`}
        fill="url(#water)"
      />
      {Array.from({ length: 13 }, (_, i) => {
        const y = top - 26 + (i * (height - top + 20)) / 13;
        const half = (i < 3 ? 8 + i * 9 : 16 + i * 2.4) * scale;
        const x = riverX + 14 * scale - half + (random(i) - 0.5) * 22;
        return (
          <path
            key={i}
            d={`M${x} ${y}h${half * (1 + random(i + 5))}`}
            stroke="#fff0c0"
            strokeWidth={i < 3 ? 2 : 3}
            strokeLinecap="round"
            opacity={0.75 - i * 0.03}
          />
        );
      })}
      {wall(endX - 52 * scale)}
      {wall(farX - 8 * scale)}
      <g transform="translate(0 7)">
        {slab(endX, 1, 3, "#6f665d")}
        {slab(farX, -1, 3, "#6f665d")}
      </g>
      {slab(endX, 1, 3, "#a39788")}
      {slab(farX, -1, 3, "#a39788")}
      {rods(endX + 4, 1)}
      {rods(farX - 4, -1)}
      <path
        d={`M${riverX - pierWidth} ${top + 8}H${riverX + pierWidth}L${riverX + pierWidth + 5} ${bottom - 8}H${riverX - pierWidth - 5}Z`}
        fill="#c4b5a0"
      />
      <path
        d={`M${riverX - pierWidth + 5} ${top + 14}l${pierWidth * 0.9} -3 ${pierWidth * 0.7} 7 -5 30 -${pierWidth} 5 -8 -12Z`}
        fill="#4b5358"
      />
      <path
        d={`M${riverX - pierWidth - 5} ${bottom - 8}h${pierWidth * 2 + 10}V${height}h${-(pierWidth * 2 + 10)}Z`}
        fill="#a59582"
      />
      <Bricks x={riverX - pierWidth - 5} width={pierWidth * 2 + 10} from={bottom} to={height} />
      <path
        d={`M${riverX - pierWidth - 16} ${height - 7}q8 -7 16 0t16 0 16 0 16 0 16 0`}
        stroke="#ffe9bd"
        strokeWidth="3"
        fill="none"
        opacity=".7"
      />
      {chunk(endX + riverWidth * 0.235, top + 60, 0.8 * scale, 16)}
      {chunk(farX - riverWidth * 0.215, top + 40, 0.66 * scale, -24)}
    </>
  );
};

/** The high bank behind the river, where rewards out of reach stand. */
const FarBank = ({ road }: { road: Road }) => {
  const { farX, top, world, moundHeight } = road;
  const edge = `M${farX + 2} ${top + 3}C${farX + 22} ${top - 8} ${farX + 14} ${top - 20 - moundHeight * 0.5} ${farX + 40} ${top - 20 - moundHeight * 0.86}`;

  return (
    <>
      {Array.from({ length: 12 }, (_, i) => (
        <At
          key={i}
          x={farX + 46 + i * 44 + random(i) * 18}
          y={top - 22 - moundHeight * Math.min((i + 1) / 2.4, 1)}
        >
          {i % 3 ? <Fir h={44 + random(i + 3) * 36} /> : <Oak h={46} />}
        </At>
      ))}
      <path
        d={`${edge}Q${farX + 54} ${top - 21 - moundHeight} ${farX + 84} ${top - 21 - moundHeight}H${world + 40}V${top + 4}Z`}
        fill="url(#ground-near)"
      />
      <path d={edge} stroke="#e9c78d" strokeWidth="4" fill="none" />
      {Array.from({ length: Math.ceil((world - farX) / 46) }, (_, i) => (
        <At
          key={i}
          x={farX + 66 + i * 46 + random(i + 21) * 24}
          y={top - 26 - random(i + 31) * (moundHeight - 22)}
        >
          {random(i + 41) > 0.55 ? (
            <>
              <circle cx="-8" cy="-4" r="7" fill="#6f7a3c" />
              <circle cx="6" cy="-6" r="9" fill="#7d8743" />
              <path d="M-15 2H15" stroke="#6a6a38" strokeWidth="3" strokeLinecap="round" />
            </>
          ) : (
            <path d="M0 0l-4 -8M2 0v-11M4 0l5 -7" stroke="#776f3a" strokeWidth="2" />
          )}
        </At>
      ))}
    </>
  );
};

/** Telegraph poles on Mondays, with a wire between them. */
const Poles = ({ road }: { road: Road }) => {
  const mondays = road.days.filter((day) => day.date.day() === 1);
  return mondays.map(({ day, x, y }, i) => {
    const before = mondays[i - 1];
    return (
      <g key={day} stroke="#5a4632" fill="none">
        <path d={`M${x} ${y - 4}V${y - 92}M${x - 11} ${y - 84}H${x + 11}`} strokeWidth="3.5" />
        {before && (
          <path
            d={`M${before.x} ${before.y - 85}Q${(x + before.x) / 2} ${y - 66} ${x} ${y - 85}`}
            strokeWidth="1.2"
          />
        )}
      </g>
    );
  });
};

const Verge = ({ road }: { road: Road }) => {
  const { world, endX, farX, y, roadDepth } = road;
  const tufts: ReactNode[] = [];
  for (let i = 0, x = 6; x < world; i += 1, x += 26 + random(i) * 40) {
    if (x > endX - 84 && x < farX + 84) continue;
    const far = x > farX;
    tufts.push(
      <At key={i} x={x} y={y(x) + roadDepth + 12 + random(i + 3) * 26}>
        <path
          d="M0 0l-4 -9M2 0v-12M4 0l5 -8"
          stroke={far ? "#6d5f38" : x > endX * 0.6 ? "#77833a" : "#5f9644"}
          strokeWidth="2"
        />
        {random(i + 8) > 0.72 && <circle cx="2" cy="-13" r="3" fill={far ? "#e8b46a" : "#fff3c9"} />}
      </At>
    );
  }
  return tufts;
};

const Asphalt = ({ road }: { road: Road }) => {
  const { world, endX, farX, top, roadDepth, y } = road;
  const bottom = top + roadDepth;
  let back = "";
  for (let x = endX - 60; x > -40; x -= 20) back += `L${x.toFixed(0)} ${(y(x) + roadDepth).toFixed(1)}`;

  return (
    <>
      <path
        d={`M-40 ${y(-40)}${along(road, -40, endX - 60)}${brokenEdge(road, endX, 1)}L${endX - 60} ${bottom}${back}L-40 ${y(-40) + roadDepth}Z`}
        fill="#40484d"
      />
      <path
        d={`M${world + 40} ${top}L${farX + 60} ${top}${brokenEdge(road, farX, -1)}L${farX + 60} ${bottom}H${world + 40}Z`}
        fill="#40484d"
      />
      <path
        d={`M-40 ${y(-40) + 3}${along(road, -40, endX - 8, 3)}M${farX + 8} ${top + 3}H${world + 40}M-40 ${y(-40) + roadDepth - 4}${along(road, -40, endX - 8, roadDepth - 4)}M${farX + 8} ${bottom - 4}H${world + 40}`}
        stroke="#e8ecec"
        strokeWidth="2.5"
        fill="none"
      />
    </>
  );
};

/** Everything on the ground that does not depend on rewards or offers. */
export const Ground = memo(function Ground({ road }: { road: Road }) {
  const { height, world, endX, farX, top, roadDepth, small, y } = road;
  const scale = small ? 0.72 : 1;
  const bottom = top + roadDepth;
  const bank = `C${endX - 56} ${top - 21} ${endX - 40} ${top - 12} ${endX - 2} ${top + 3}`;
  const colors: Record<string, Stop[]> = {
    "ground-mid": [[0, "#93c274"], [0.6, "#c3bb63"], [1, "#b98f68"]],
    "ground-near": [[0, "#7db35a"], [0.6, "#a0a951"], [1, "#94864f"]],
    "ground-verge": [[0, "#6ea64c"], [0.6, "#8f9a45"], [1, "#827444"]],
  };

  return (
    <g aria-hidden="true">
      <defs>
        {Object.entries(colors).map(([id, stops]) => (
          <linearGradient key={id} id={id} gradientUnits="userSpaceOnUse" x1="0" x2={farX + 60}>
            <Stops stops={stops} />
          </linearGradient>
        ))}
        <linearGradient id="water" x2="0" y2="1">
          <Stops stops={[[0, "#ffd9a0"], [0.22, "#f3ab84"], [0.55, "#c98291"], [1, "#7a6796"]]} />
        </linearGradient>
      </defs>
      <path
        d={ridge(road, { size: 20, lift: 26, stretch: 130, seed: 3, length: world + 40 })}
        fill="url(#ground-mid)"
      />
      <River road={road} />
      <path
        d={`M-40 ${height}L-40 ${y(-40) - 20}${along(road, -40, endX - 92, -20)}${bank}H-40Z`}
        fill="url(#ground-near)"
      />
      <path d={`M${endX - 92} ${top - 19}${bank}`} stroke="#e9c78d" strokeWidth="4" fill="none" />
      <FarBank road={road} />
      <Countryside road={road} />
      <At x={endX - 40} y={y(endX - 40) - 6}>
        <Reed />
      </At>
      <At x={endX - 24} y={y(endX - 24)}>
        <Reed />
      </At>
      <At x={farX + 14} y={top}>
        <Reed />
      </At>
      <Poles road={road} />
      <path
        d={`M-40 ${height}L-40 ${y(-40) + roadDepth - 2}${along(road, -40, endX - 52 * scale, roadDepth - 2)}V${height}Z`}
        fill="url(#ground-verge)"
      />
      <path
        d={`M${farX + 52 * scale} ${bottom - 2}H${world + 40}V${height}H${farX + 52 * scale}Z`}
        fill="url(#ground-verge)"
      />
      <Verge road={road} />
      <Asphalt road={road} />
    </g>
  );
}, sameGround);

/** Day numbers and month names on the asphalt. */
export const Days = memo(function Days({ road }: { road: Road }) {
  return (
    <g aria-hidden="true">
      {road.days.map(({ day, x, y, date }) => {
        const weekend = date.day() === 0 || date.day() === 6;
        const month = day === 0 ? "Today" : date.date() === 1 ? date.format("MMMM") : null;
        return (
          <g key={day}>
            <path
              d={`M${x - road.dayWidth * 0.3} ${y + 29}H${x + road.dayWidth * 0.3}`}
              stroke="#fff"
              strokeWidth="3.5"
              opacity=".9"
            />
            <g className={weekend ? "day weekend" : "day"} data-day={day}>
              <rect x={x - 13} y={y + 39} width="26" height="25" rx="5" />
              <text x={x} y={y + 57} textAnchor="middle" fontSize="15.5" fontWeight="800">
                {date.date()}
              </text>
            </g>
            {month && (
              <text
                x={x + (day ? -8 : 13)}
                y={y + 82}
                textAnchor={day ? "start" : "end"}
                fontSize="15"
                fontWeight="700"
                fill="#fff"
                data-month={day}
              >
                {month}
              </text>
            )}
          </g>
        );
      })}
    </g>
  );
}, sameGround);
