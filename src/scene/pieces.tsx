// Small drawings for the scene. Landscape pieces grow upwards from (0, 0) on the ground;
// rewards use a 240 x 100 box and stand on y = 98.

const WOOD = "#5d3d22";
const WINDOW = "#43606e";

export const Poplar = ({ h }: { h: number }) => (
  <>
    <path d={`M0 0V${-h * 0.3}`} stroke="#6a4a2f" strokeWidth="4" />
    <ellipse cy={-h * 0.58} rx={h * 0.15} ry={h * 0.42} fill="#5c8a4a" />
    <ellipse cx={-h * 0.03} cy={-h * 0.62} rx={h * 0.08} ry={h * 0.33} fill="#74a25a" />
  </>
);

export const Oak = ({ h }: { h: number }) => (
  <>
    <path d={`M0 0V${-h * 0.45}`} stroke="#6a4a2f" strokeWidth="5" />
    <circle cx={-h * 0.2} cy={-h * 0.52} r={h * 0.24} fill="#558245" />
    <circle cx={h * 0.2} cy={-h * 0.54} r={h * 0.25} fill="#558245" />
    <circle cy={-h * 0.72} r={h * 0.29} fill="#6b9a52" />
  </>
);

export const Fir = ({ h }: { h: number }) => (
  <>
    <path d={`M0 0V${-h * 0.2}`} stroke="#5a3f29" strokeWidth="4" />
    <path d={`M${-h * 0.24} ${-h * 0.12}H${h * 0.24}L0 ${-h * 0.56}Z`} fill="#2f6148" />
    <path d={`M${-h * 0.19} ${-h * 0.38}H${h * 0.19}L0 ${-h * 0.8}Z`} fill="#377154" />
    <path d={`M${-h * 0.13} ${-h * 0.64}H${h * 0.13}L0 ${-h}Z`} fill="#438264" />
  </>
);

export const House = ({ w, wall, roof }: { w: number; wall: string; roof: string }) => (
  <>
    <rect x={-w / 2} y={-w * 0.5} width={w} height={w * 0.5} fill={wall} />
    <path
      d={`M${-w * 0.58} ${-w * 0.48}L${-w * 0.36} ${-w * 0.9}H${w * 0.36}L${w * 0.58} ${-w * 0.48}Z`}
      fill={roof}
    />
    <rect x={w * 0.14} y={-w * 1.02} width={w * 0.12} height={w * 0.24} fill="#8b4a3a" />
    <rect x={-w * 0.34} y={-w * 0.36} width={w * 0.17} height={w * 0.18} fill={WINDOW} />
    <rect x={w * 0.17} y={-w * 0.36} width={w * 0.17} height={w * 0.18} fill={WINDOW} />
    <rect x={-w * 0.09} y={-w * 0.33} width={w * 0.17} height={w * 0.33} fill="#7a4d33" />
  </>
);

export const Church = () => (
  <>
    <rect x="-14" y="-46" width="74" height="46" fill="#f2ead8" />
    <path d="M-18 -44 0 -74H58L66 -44Z" fill="#b5523b" />
    <rect x="-44" y="-86" width="32" height="86" fill="#fbf5e6" />
    <path d="M-50 -84 -28 -140 -6 -84Z" fill="#8f4030" />
    <path d="M-28 -140V-154M-33 -149H-23" stroke="#4a3a30" strokeWidth="2.5" />
    <circle cx="-28" cy="-70" r="7" fill={WINDOW} />
    <path
      d="M2 -12V-26A5 5 0 0 1 12 -26V-12ZM24 -12V-26A5 5 0 0 1 34 -26V-12ZM44 -12V-26A5 5 0 0 1 54 -26V-12Z"
      fill={WINDOW}
    />
    <path d="M-34 0V-18A6 6 0 0 1 -22 -18V0Z" fill="#7a4d33" />
  </>
);

export const Mill = () => (
  <>
    <path d="M-20 0 -13 -72H13L20 0Z" fill="#f2ead8" />
    <path d="M4 0 3 -72H13L20 0Z" fill="#ddd0b4" />
    <path d="M-16 -70Q0 -96 16 -70Z" fill="#8f4030" />
    <rect x="-5" y="-20" width="10" height="20" fill="#7a4d33" />
    <rect x="-4" y="-50" width="8" height="10" fill={WINDOW} />
    {[25, 115, 205, 295].map((angle) => (
      <g key={angle} transform={`translate(0 -74) rotate(${angle})`}>
        <path d="M0 0V-58" stroke={WOOD} strokeWidth="3" />
        <path d="M2 -14H14V-56H2Z" fill="#fff8e8" stroke="#a58a63" strokeWidth="1.5" />
        <path d="M2 -28H14M2 -42H14" stroke="#a58a63" strokeWidth="1.2" />
      </g>
    ))}
    <circle cy="-74" r="4" fill={WOOD} />
  </>
);

export const Bale = () => (
  <>
    <circle cy="-10" r="10.5" fill="#e2b64f" />
    <path d="M-6 -10A6 6 0 1 1 0 -4M-3 -10A3 3 0 1 1 1 -7" fill="none" stroke="#b98a2e" strokeWidth="1.6" />
  </>
);

export const Fence = () => (
  <>
    <path d="M-24 0V-13M-8 0V-13M8 0V-13M24 0V-13" stroke="#8a6a45" strokeWidth="3" />
    <path d="M-28 -10H28M-28 -5H28" stroke="#a68458" strokeWidth="2.2" />
  </>
);

export const Reed = () => (
  <>
    <path d="M-8 0Q-10 -14 -14 -22M-2 0V-28M4 0Q6 -16 11 -24" stroke="#5f7a3c" strokeWidth="2.5" fill="none" />
    <path d="M-2 -28V-20M11 -24 9 -17" stroke="#7a5230" strokeWidth="4" />
  </>
);

export const Cloud = ({ scale }: { scale: number }) => (
  <g transform={`scale(${scale})`} fill="#fff" opacity=".85">
    <ellipse rx="46" ry="13" />
    <circle cx="-14" cy="-9" r="15" />
    <circle cx="12" cy="-13" r="19" />
  </g>
);

const Crate = ({ x, y }: { x: number; y: number }) => (
  <>
    <rect x={x} y={y} width="54" height="42" fill="#b98a4e" />
    <path d={`M${x} ${y + 14}h54M${x} ${y + 28}h54`} stroke="#8a6231" strokeWidth="1.6" />
    <path d={`M${x + 3} ${y + 39} ${x + 51} ${y + 3}`} stroke="#d8ad72" strokeWidth="5" />
    <rect x={x + 1.5} y={y + 1.5} width="51" height="39" fill="none" stroke="#d8ad72" strokeWidth="3" />
  </>
);

export const Crates = () => (
  <>
    <Crate x={66} y={56} />
    <Crate x={124} y={56} />
    <Crate x={94} y={14} />
    <path d="M182 98V66H206V98Z" fill="#5f7440" />
    <path d="M182 74H206M190 66V60H198V66" stroke="#43532d" strokeWidth="2.5" fill="none" />
    <path d="M108 40 121 27 134 40M108 49 121 36 134 49" fill="none" stroke="#fff" strokeWidth="5" />
  </>
);

export const Gate = () => (
  <>
    <path d="M46 98V-10M194 98V-10" stroke={WOOD} strokeWidth="8" />
    <path d="M36 98H56M184 98H204" stroke={WOOD} strokeWidth="6" />
    <path d="M30 20H210L200 34 210 48H30L40 34Z" fill="#c4432f" />
    <path d="M46 20H194V48H46Z" fill="#d9573f" />
    <path d="M70 34H170" stroke="#ffe9b8" strokeWidth="7" />
    <path d="M50 10V-10L78 -2 50 7ZM198 10V-10L226 -2 198 7Z" fill="#f0b429" />
    <path d="M50 50Q120 74 190 50" stroke={WOOD} strokeWidth="1.5" fill="none" />
    <path
      d="M70 55l8 12 6-9ZM96 60l7 12 7-11ZM124 61l7 11 7-12ZM154 58l6 11 8-14Z"
      fill="#f0b429"
    />
  </>
);

export const Billboard = ({ silhouette }: { silhouette?: string }) => (
  <>
    <path d="M60 60V98M180 60V98M60 98 48 98M180 98H192" stroke={WOOD} strokeWidth="6" />
    <rect x="34" y="-2" width="172" height="84" rx="3" fill={WOOD} />
    <rect x="40" y="4" width="160" height="72" fill="#f7b267" />
    <rect x="40" y="4" width="160" height="26" fill="#f4845f" />
    <circle cx="158" cy="38" r="16" fill="#ffe08a" />
    <path d="M40 52Q80 36 120 50T200 44V76H40Z" fill="#7a4a5e" />
    <path d="M40 68Q100 62 200 67V76H40Z" fill="#33263d" />
    {silhouette && <image href={silhouette} x="50" y="26" width="134" height="45.4" />}
    <path d="M80 -2V-10H88M160 -2V-10H168" stroke="#4a4f52" strokeWidth="3" fill="none" />
  </>
);

/** Stands in for a vehicle nobody has drawn yet: a shape under a tarpaulin. */
export const CoveredVehicle = () => (
  <>
    <rect x="22" y="78" width="176" height="20" rx="10" fill="#2b2f30" />
    <path d="M36 98h148" stroke="#6b6f69" strokeWidth="2" strokeDasharray="3 4" />
    <path
      d="M12 88Q14 66 30 58L62 50Q70 28 92 25L132 24Q152 26 158 41L226 37Q236 39 234 47L176 56Q202 62 208 88L196 82 184 89 170 82 154 89 138 82 120 89 102 82 84 89 66 82 48 89 30 82Z"
      fill="#7d8450"
    />
    <path d="M62 50Q70 28 92 25L132 24Q152 26 158 41Q110 34 62 50Z" fill="#98a066" />
    <path d="M158 41 226 37Q236 39 235 42L164 49Z" fill="#98a066" />
    <path
      d="M62 50Q58 68 66 82M92 25Q84 52 102 82M132 24Q142 54 138 82M158 41Q172 60 170 82M30 58Q34 70 30 82"
      fill="none"
      stroke="#5d6339"
      strokeWidth="2.5"
    />
    <path d="M16 72Q110 60 205 73M224 37V47" fill="none" stroke="#d9c79a" strokeWidth="2.5" />
  </>
);

/** A road stone for a level that has no reward. */
export const Milestone = ({ x, ground, level }: { x: number; ground: number; level: number }) => (
  <>
    <path d={`M${x - 15} ${ground + 4}V${ground - 28}A15 15 0 0 1 ${x + 15} ${ground - 28}V${ground + 4}Z`} fill="#e6e8e4" />
    <path d={`M${x - 15} ${ground - 22}V${ground - 28}A15 15 0 0 1 ${x + 15} ${ground - 28}V${ground - 22}Z`} fill="#c4432f" />
    <text x={x} y={ground - 5} textAnchor="middle" fontSize="14" fontWeight="900" fill="#1c2529">
      {level}
    </text>
  </>
);
