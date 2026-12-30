import { afterEach, beforeEach, expect, test, vi } from "vitest";

const queue = () => (window.dataLayer ?? []).map((entry) => Array.from(entry as ArrayLike<unknown>));

const open = (hostname: string) => {
  const append = vi.fn();
  vi.stubGlobal("window", { location: { hostname }, addEventListener: vi.fn() });
  vi.stubGlobal("document", { readyState: "complete", createElement: () => ({}), head: { append } });
  return append;
};

beforeEach(() => vi.resetModules());
afterEach(() => vi.unstubAllGlobals());

test("sends nothing outside the live page", async () => {
  const append = open("localhost");
  const { startAnalytics, track, trackOnce } = await import("./analytics");
  startAnalytics();
  track("goal_set", { goal: "75" });
  trackOnce("calculator_used");

  expect(append).not.toHaveBeenCalled();
  expect(queue()).toEqual([]);
});

test("queues the settings and then the events in order", async () => {
  const append = open("pablitoessasito.github.io");
  const { startAnalytics, track, trackOnce } = await import("./analytics");
  startAnalytics();
  track("goal_set", { goal: "75", via: "sign" });
  trackOnce("calculator_used");
  trackOnce("calculator_used");

  expect(append).toHaveBeenCalledTimes(1);
  expect(queue().slice(1)).toEqual([
    ["config", "G-4K4TX77LP8", { allow_google_signals: false, allow_ad_personalization_signals: false }],
    ["event", "goal_set", { goal: "75", via: "sign" }],
    ["event", "calculator_used", {}],
  ]);
});
