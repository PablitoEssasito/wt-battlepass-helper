import type { RewardPicture } from "../data/seasonMilestones";
import jagdpanther from "../assets/vehicles/jagdpanther.webp";
import jagdpantherDusk from "../assets/vehicles/jagdpanther-dusk.webp";
import panzer from "../assets/vehicles/panzer-iv.webp";
import s706 from "../assets/vehicles/s-706.webp";
import sherman from "../assets/vehicles/sherman.webp";
import t34 from "../assets/vehicles/t-34-85.webp";

export interface Picture {
  src: string;
  /** Width divided by height. */
  ratio: number;
  /** Size against the other pictures of its kind. */
  scale: number;
}

export interface RewardDrawing extends Picture {
  /** Silhouette for a loading screen on the billboard. */
  dusk?: string;
}

export interface Tank extends Picture {
  name: string;
  /** Where the level is painted on the turret, in percent of the picture. */
  number: { left: number; top: number };
}

// Every vehicle is a side view facing right. Drawings from commons.wikimedia.org, recoloured:
// - T-34-85: "T-34-85 nva.svg" by Marseille77, public domain
// - Panzer IV: "Panzer IV G.svg" by Marseille77, public domain
// - Sherman: "M4A4 cutaway.svg" by Malyszkz, armour redrawn, CC BY-SA 3.0, and so is our version
// - Jagdpanther: chassis from "Panzer V panther.svg" by Marseille77, public domain, the rest is our own
// - S-706: our own
export const tanks = {
  t34: { name: "T-34-85", src: t34, ratio: 660 / 260, scale: 1, number: { left: 52, top: 26.5 } },
  pz4: { name: "Panzer IV", src: panzer, ratio: 630 / 252, scale: 0.95, number: { left: 25.6, top: 26.5 } },
  m4: { name: "Sherman", src: sherman, ratio: 560 / 327, scale: 0.86, number: { left: 45, top: 32.5 } },
} satisfies Record<string, Tank>;

export type TankId = keyof typeof tanks;

export const isTank = (id: string | null): id is TankId => id !== null && id in tanks;

export const rewardPictures: Record<RewardPicture, RewardDrawing> = {
  jagdpanther: { src: jagdpanther, ratio: 720 / 244, scale: 1.14, dusk: jagdpantherDusk },
  s706: { src: s706, ratio: 680 / 205, scale: 1.16 },
};
