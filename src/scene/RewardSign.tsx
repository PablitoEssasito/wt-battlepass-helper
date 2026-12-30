import { INK, pressOnKey } from "./draw";
import { Billboard, CoveredVehicle, Crates, Gate, Milestone } from "./pieces";
import type { Road, Sign } from "./road";
import { rewardPictures } from "./vehicles";

const Drawing = ({ sign, width }: { sign: Sign; width: number }) => {
  const { place, picture, x, ground, level } = sign;
  if (place === "milestone") return <Milestone x={x} ground={ground} level={level} />;

  const drawing = picture ? rewardPictures[picture] : undefined;
  if (place === "vehicle") {
    const half = sign.pictureWidth / 2;
    const platform = `M${x - half * 1.04} ${ground + 4}H${x + half * 1.04}`;
    return (
      <>
        <path d={`${platform}L${x + half * 0.98} ${ground - 4}H${x - half * 0.98}Z`} fill="#d9ddd9" />
        <path d={`${platform}V${ground + 9}H${x - half * 1.04}Z`} fill="#a3aaa8" />
        {drawing ? (
          <image
            href={drawing.src}
            x={x - half}
            y={ground - sign.pictureHeight}
            width={sign.pictureWidth}
            height={sign.pictureHeight}
          />
        ) : (
          <svg {...boxAt(x, ground, width)}>
            <CoveredVehicle />
          </svg>
        )}
      </>
    );
  }

  return (
    <svg {...boxAt(x, ground, width)}>
      {place === "billboard" && <Billboard silhouette={drawing?.dusk} />}
      {place === "crates" && <Crates />}
      {place === "gate" && <Gate />}
    </svg>
  );
};

const boxAt = (x: number, ground: number, width: number) => ({
  x: x - width / 2,
  y: ground - width * 0.405,
  width,
  height: width / 2.4,
  viewBox: "0 0 240 100",
  overflow: "visible",
});

/** Rewards stand on their own mounds behind the road, so the tank never hides them. */
const Mound = ({ sign, road }: { sign: Sign; road: Road }) => {
  const { x, ground } = sign;
  const half = road.rewardWidth * 0.72;
  const foot = road.y(x);
  return (
    <>
      <path
        d={`M${x - half * 1.3} ${foot - 8}C${x - half * 0.95} ${foot - 14} ${x - half * 1.02} ${ground + 3} ${x - half * 0.72} ${ground + 3}H${x + half * 0.72}C${x + half * 1.02} ${ground + 3} ${x + half * 0.95} ${foot - 14} ${x + half * 1.3} ${foot - 8}Z`}
        fill="url(#ground-near)"
      />
      <path
        d={`M${x - half * 0.72} ${ground + 3}H${x + half * 0.72}`}
        stroke="#fff"
        strokeOpacity=".28"
        strokeWidth="3"
      />
    </>
  );
};

interface Props {
  sign: Sign;
  road: Road;
  onPick: (level: number) => void;
}

function RewardSign({ sign, road, onPick }: Props) {
  const { x, ground, plate, level, label, status, isGoal } = sign;
  const press = () => onPick(level);

  return (
    <>
      {!sign.far && <Mound sign={sign} road={road} />}
      <g
        className="sign"
        role="button"
        tabIndex={0}
        aria-pressed={isGoal}
        aria-label={`Level ${level}, ${label}, ${status}`}
        onClick={press}
        onKeyDown={pressOnKey(press)}
      >
        <rect
          x={x - road.rewardWidth * 0.4}
          y={plate.top + 40}
          width={road.rewardWidth * 0.8}
          height={ground - plate.top - 30}
          fill="transparent"
        />
        <path d={`M${x} ${ground - 4}V${plate.top + 40}`} stroke="#4a4f52" strokeWidth="4" />
        <Drawing sign={sign} width={road.rewardWidth} />
        <rect
          className="plate"
          x={plate.left}
          y={plate.top}
          width={plate.width}
          height={plate.height}
          rx="7"
          fill={isGoal ? "#f8c630" : "#fff"}
          stroke={INK}
          strokeWidth="2.5"
        />
        <text x={plate.left + 10} y={plate.top + 32} fontSize="25" fontWeight="900" fill={INK}>
          {level}
        </text>
        {!sign.compact && (
          <>
            <text
              x={plate.left + sign.levelWidth + 19}
              y={plate.top + 21}
              fontSize={road.small ? 14 : 15}
              fontWeight="800"
              fill={INK}
            >
              {label}
            </text>
            <text
              x={plate.left + sign.levelWidth + 19}
              y={plate.top + 38}
              fontSize={road.small ? 13 : 14}
              fontWeight="600"
              fill={INK}
            >
              {status}
            </text>
          </>
        )}
      </g>
    </>
  );
}

export default RewardSign;
