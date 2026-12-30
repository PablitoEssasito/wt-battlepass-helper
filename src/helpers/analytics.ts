const MEASUREMENT_ID = "G-4K4TX77LP8";
/** Copies, previews and local runs stay out of the statistics. */
const LIVE_HOST = "pablitoessasito.github.io";

export type AnalyticsEvent =
  | "calculator_used"
  | "goal_set"
  | "bridge_built"
  | "strip_used"
  | "tank_picked"
  | "more_opened"
  | "support_click";

const sent = new Set<AnalyticsEvent>();

const isLive = () => typeof window !== "undefined" && window.location.hostname === LIVE_HOST;

// Google's script reads the arguments object itself, an array would be ignored.
// It works through this queue once it has loaded, so events can be sent from the first second.
function gtag(...args: unknown[]): void;
function gtag() {
  window.dataLayer = window.dataLayer ?? [];
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(arguments);
}

/** Loads Google Analytics after the page itself, only to count interactions: no ad features. */
export const startAnalytics = () => {
  if (!isLive()) return;
  gtag("js", new Date());
  gtag("config", MEASUREMENT_ID, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });

  const load = () => {
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${MEASUREMENT_ID}`;
    document.head.append(script);
  };
  if (document.readyState === "complete") load();
  else window.addEventListener("load", load, { once: true });
};

/** Never pass values the player typed. */
export const track = (event: AnalyticsEvent, details: Record<string, string> = {}) => {
  if (isLive()) gtag("event", event, details);
};

/** For events that answer "did they use it at all": sent once per visit. */
export const trackOnce = (event: AnalyticsEvent) => {
  if (sent.has(event)) return;
  sent.add(event);
  track(event);
};
