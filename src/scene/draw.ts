import type { KeyboardEvent } from "react";

export const INK = "#1c2529";

/** The same number for the same seed, so the landscape does not reshuffle between drawings. */
export const random = (seed: number) => {
  const value = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return value - Math.floor(value);
};

/** SVG has no buttons, so groups that act as one answer the same keys. */
export const pressOnKey = (press: () => void) => (event: KeyboardEvent) => {
  if (event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  press();
};
