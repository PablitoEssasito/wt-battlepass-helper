export type RewardPlace = "vehicle" | "billboard" | "crates" | "gate";
export type RewardPicture = "s706" | "jagdpanther";

export interface SeasonMilestone {
  level: number;
  /** Real name, written so it reads well after "the". */
  name: string;
  /** Lasting name, used once the player plans a season this file does not know yet. */
  generalName: string;
  /** What stands at the roadside. */
  place: RewardPlace;
  /** Drawing from src/scene/vehicles.ts. Without one a covered vehicle stands in. */
  picture?: RewardPicture;
  needsPass: boolean;
  /** The level most players aim for. Used as the default target. */
  primary?: boolean;
}

// Rewards move every season — update this list, not the components.
export const seasonMilestones: SeasonMilestone[] = [
  { level: 51, name: "S-706", generalName: "premium vehicle", place: "vehicle", picture: "s706", needsPass: false },
  { level: 75, name: "Jagdpanther G2", generalName: "main vehicle", place: "vehicle", picture: "jagdpanther", needsPass: true, primary: true },
  { level: 100, name: "loading screen", generalName: "loading screen", place: "billboard", picture: "jagdpanther", needsPass: false },
  { level: 105, name: "S-706 upgrade", generalName: "first upgrade coupon", place: "crates", needsPass: true },
  { level: 125, name: "Jagdpanther upgrade", generalName: "second upgrade coupon", place: "crates", needsPass: true },
  { level: 150, name: "Steel Fury title", generalName: "season title", place: "gate", needsPass: false },
];
