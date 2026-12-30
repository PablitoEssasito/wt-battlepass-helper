import { Dayjs } from "dayjs";

const NBSP = "\u00a0";

export const oneDecimal = (value: number) => (Math.round(value * 10) / 10).toFixed(1);

export const goldenEagles = (amount: number) => `${amount.toLocaleString("en-US")}${NBSP}GE`;

export const count = (amount: number, unit: string) =>
  `${amount}${NBSP}${unit}${amount === 1 ? "" : "s"}`;

/** "20 January", kept on one line. */
export const longDate = (date: Dayjs) => date.format("D[\u00a0]MMMM");

export const shortDate = (date: Dayjs) => date.format("D[\u00a0]MMM");

export const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
