// Types, defaults and labels for the admin Ads page (split out of page.tsx).
import type { SmartLinksCfg } from "@/lib/smartlink";

export type Delay = "0" | "15s" | "30s" | "1m" | "2m" | "3m" | "4m" | "5m" | "10m";
export type Unit = "off" | "minutes" | "hours";
export type FmtPlacement = string; // Comma-separated page IDs or "all"
export type Format = {
  label: string;
  enabled: boolean;
  network: string;
  group: string;
  placement: FmtPlacement;
  zone: string;
  src: string;
  cap: number;
  delay: Delay;
  mode?: "off" | "on" | "auto";
  autoScope?: "all" | "selected";
  autoMatches?: string[];
  type?: "script" | "direct_link";
  targets?: Record<string, boolean>;
  rawScript?: string;
};
export type PopMode = "off" | "on" | "auto";
export type Trigger = "visit" | "interval" | "match" | "server";
export type Placement = "watch" | "home" | "both" | "sports-live";
export type Mode = "silent" | "gate";
export type Preroll = {
  enabled: boolean;
  vastTag: string;
  trigger: Trigger;
  placement: Placement;
  cap: number;
  skipAfter: number;
  noFillTimeout: number;
  mode: Mode;
};
export type SmartLinks = SmartLinksCfg & { url: string; targets: Record<string, boolean> };
export type PromoBannerConfig = {
  enabled: boolean;
  link: string;
  imagePath: string;
};
export type Interstitial = {
  enabled: boolean;
  vastTag: string;
  pages: string; // comma-separated page ids or "all"
  cooldown: number; // minutes between interstitials
  noFillTimeout: number;
};
export type AdsConfig = {
  master: boolean;
  domains: "all" | "workers_dev" | "xellnetwork";
  formats: Record<string, Format>;
  preroll: Preroll;
  interstitial: Interstitial;
  smartLinks: SmartLinks;
  popRotation: PopRotation;
  popTimed: PopTimed;
  notifications?: PageNotifications;
  promoBanner?: PromoBannerConfig;
};
// Rotate popunders: each page view fires the NEXT ticked network, looping back
// to the first after the last one, so every network gets its high-value first
// pop instead of one network serving cheap repeats.
export type PopRotation = {
  enabled: boolean;
  formats: string[];
};
// The clock-based sibling of PopRotation: hand the next network a turn every
// N seconds while the visitor stays on the page.
export type PopTimed = {
  enabled: boolean;
  formats: string[];
  intervalSeconds: number;
  stopMode: "loop" | "max";
  maxTurns: number;
};
export type PageNotification = {
  enabled: boolean;
  title: string;
  text: string;
};
export type PageNotifications = {
  wait_banner: PageNotification;
  tap_warning: PageNotification;
};

export const MAX_CAP_MIN = 10080; // 7 days

export const DEFAULTS: AdsConfig = {
  master: false,
  domains: "all",
  formats: {
    inpage_push: { label: "In-Page Push", enabled: false, network: "Monetag", group: "notification", placement: "all", zone: "11143361", src: "https://nap5k.com/tag.min.js", cap: 60, delay: "0" },
    vignette: { label: "Vignette Banner", enabled: false, network: "Monetag", group: "interstitial", placement: "all", zone: "11143456", src: "https://n6wxm.com/vignette.min.js", cap: 60, delay: "0" },
    social_bar: { label: "Social Bar", enabled: false, network: "Adsterra", group: "notification", placement: "all", zone: "", src: "", cap: 60, delay: "0" },
    popunder: { label: "Popunder", enabled: false, network: "Adsterra", group: "popunder", placement: "all", zone: "", src: "https://capitalhospitals.org/1/1d6e3115eeb889704838750aaa3ef064", cap: 0, delay: "0" },
    monetag_popunder: { label: "Popunder", enabled: false, network: "Monetag", group: "popunder", placement: "home", zone: "11157914", src: "https://al5sm.com/tag.min.js", cap: 0, delay: "0" },
    exoclick_mobile_interstitial: { label: "Mobile Fullpage Interstitial", enabled: false, network: "ExoClick", group: "interstitial", placement: "all", zone: "5997578", src: "https://a.pemsrv.com/ad-provider.js", cap: 0, delay: "0" },
    exoclick_mobile_popunder: { label: "Mobile Popunder", enabled: false, network: "ExoClick", group: "popunder", placement: "all", zone: "5997602", src: "https://a.pemsrv.com/popunder1000.js", cap: 0, delay: "0" },
    popunder_gims: {
      label: "Popunder - Gims",
      enabled: false,
      network: "ExoClick",
      group: "popunder",
      placement: "all",
      zone: "5997754",
      src: "https://a.pemsrv.com/popunder1000.js",
      cap: 0,
      delay: "0",
    },
  },
  preroll: { enabled: false, vastTag: "https://s.magsrv.com/v1/vast.php?idz=5997530", trigger: "interval", placement: "watch", cap: 0, skipAfter: 5, noFillTimeout: 3, mode: "silent" },
  interstitial: { enabled: false, vastTag: "https://s.magsrv.com/v1/vast.php?idz=5997530", pages: "all", cooldown: 0, noFillTimeout: 5 },
  smartLinks: { enabled: false, url: "", targets: {}, links: [], places: {}, playerGapSec: 60, testOnly: true, exclusive: true },
  popRotation: { enabled: false, formats: [] },
  popTimed: { enabled: false, formats: [], intervalSeconds: 30, stopMode: "loop", maxTurns: 5 },
  notifications: {
    wait_banner: {
      enabled: true,
      title: "Give the stream a moment to load.",
      text: "Depending on your region, the player can take a little time to appear. Please wait and don't tap anything until the video shows.",
    },
    tap_warning: {
      enabled: true,
      title: "Please wait — don't tap until the player appears.",
      text: "",
    },
  },
  promoBanner: {
    enabled: true,
    link: "https://chat.whatsapp.com/GZIDDAtkCOg9r8p25itF9t",
    imagePath: "/promo-banner.png"
  }
};

export const TRIGGER_LABELS: Record<Trigger, string> = {
  visit: "Once per visit",
  interval: "Every X minutes",
  match: "Every match open",
  server: "Every server switch",
};

export const PLACEMENT_LABELS: Record<Placement, string> = {
  watch: "Watch page only",
  home: "Home page only",
  both: "Home + Watch pages",
  "sports-live": "Sports Live page only",
};

export const MODE_LABELS: Record<Mode, string> = {
  silent: "Silent — only show a screen if a real ad plays (recommended)",
  gate: "Gate — show a black loading screen while checking for an ad",
};

// Ad categories — purely for organizing the page into sections.
export const GROUP_LABELS: Record<string, string> = {
  notification: "Notification ads (in-page push / social bar)",
  interstitial: "Interstitial / Vignette",
  popunder: "Popunder",
  native: "Native banner",
  standalone: "Other",
};
export const GROUP_OPTIONS = Object.keys(GROUP_LABELS);

export const SITE_PAGES = [
  { id: "home", label: "Home Page", path: "/" },
  { id: "football", label: "Football", path: "/football" },
  { id: "basketball", label: "Basketball", path: "/basketball" },
  { id: "nfl", label: "NFL (Amer. Football)", path: "/american-football" },
  { id: "ufc", label: "UFC", path: "/ufc" },
  { id: "wwe", label: "WWE", path: "/wwe" },
  { id: "boxing", label: "Boxing", path: "/boxing" },
  { id: "motorsports", label: "Motor Sports", path: "/motor-sports" },
  { id: "tennis", label: "Tennis", path: "/tennis" },
  { id: "cricket", label: "Cricket", path: "/cricket" },
  { id: "hockey", label: "Hockey", path: "/hockey" },
  { id: "baseball", label: "Baseball", path: "/baseball" },
  { id: "tv_channels", label: "Live TV Channels", path: "/tv-channels" },
  { id: "cricket_live", label: "Cricket Live (Manual)", path: "/cricket-live" },
  { id: "sports_live", label: "Sports Live (Manual)", path: "/sports-live" },
  { id: "world_cup", label: "World Cup 2026", path: "/world-cup" },
  { id: "watch", label: "Watch Pages", path: "/watch/" },
  { id: "leagues", label: "League Pages", path: "/league/" },
  { id: "help", label: "Help Page", path: "/help" },
  { id: "subscribe", label: "Subscribe Page", path: "/subscribe" },
  { id: "alt", label: "Alternative Matches", path: "/alt" },
];

export const FMT_PLACEMENT_LABELS: Record<string, string> = {
  all: "All pages",
};

// Quick-pick frequencies (minutes). 0 = no limit.
export const CAP_PRESETS: { label: string; m: number }[] = [
  { label: "No limit", m: 0 },
  { label: "1m", m: 1 },
  { label: "2m", m: 2 },
  { label: "5m", m: 5 },
  { label: "10m", m: 10 },
  { label: "15m", m: 15 },
  { label: "30m", m: 30 },
  { label: "1h", m: 60 },
  { label: "2h", m: 120 },
  { label: "6h", m: 360 },
  { label: "12h", m: 720 },
  { label: "24h", m: 1440 },
];

// Legacy string caps -> minutes (for configs saved before numeric caps).
export function toMinutes(v: unknown): number {
  const legacy: Record<string, number> = { off: 0, "30m": 30, "1h": 60, "2h": 120, "24h": 1440 };
  const n = typeof v === "string" && v in legacy ? legacy[v] : Math.floor(Number(v));
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(n, MAX_CAP_MIN);
}
