// ---------------------------------------------------------------------------
// Smart links: the site's only ad when they are on.
//
// A smart link (Adsterra "Smartlink", Kadam "Direct Link") is a plain URL the
// network fills with an offer. A tap on one of the watch points below opens
// the NEXT link in the rotation in a new tab; the viewer's own tab carries on
// to the match. Nothing loads in the page itself, so browsing stays clean.
//
//   main_cards    main site: a live or upcoming match card (/watch/…)
//   main_servers  main site watch page: a server button
//   alt_cards     Big Matches: a match card
//   alt_servers   Big Matches watch page: changing server opens nothing, but
//                 the next tap on the player (play) opens one — every time
//   alt_player    Big Matches watch page: a tap on the player — at most once
//                 per `playerGapSec` since the last smart link opened
//
// The main site's own play button is never touched (the embed has its ads).
//
// Test mode: with `testOnly` on, links fire only on devices that opened any
// page with ?sltest=1 (?sltest=0 turns it back off), so it can be tried on the
// live site while viewers see no change.
// ---------------------------------------------------------------------------

export type SmartPlace = "main_cards" | "main_servers" | "alt_cards" | "alt_servers" | "alt_player";

export const SMART_PLACES: { id: SmartPlace; label: string; hint: string }[] = [
  { id: "main_cards", label: "Main site — match cards", hint: "Live and upcoming cards. Every tap." },
  { id: "main_servers", label: "Main site — changing server", hint: "Server buttons on the watch page. Every tap." },
  { id: "alt_cards", label: "Big Matches — match cards", hint: "Every tap." },
  { id: "alt_servers", label: "Big Matches — play after changing server", hint: "Changing server opens nothing; the next tap on play does. Every server change." },
  { id: "alt_player", label: "Big Matches — tapping the player", hint: "Any other tap on the video. At most once per the gap below." },
];

export interface SmartLinkItem {
  id: string;
  name: string;
  url: string;
  enabled: boolean;
}

export interface SmartLinksCfg {
  enabled: boolean;
  links?: SmartLinkItem[];
  places?: Partial<Record<SmartPlace, boolean>>;
  playerGapSec?: number;
  testOnly?: boolean;
  /** When the smart links are live, load no other ad anywhere. */
  exclusive?: boolean;
  // Legacy single-link interceptor (before the rotation existed).
  url?: string;
  targets?: Record<string, boolean>;
}

export const DEFAULT_PLAYER_GAP_SEC = 60;

const TEST_KEY = "pp_sl_test";
const TURN_KEY = "pp_sl_turn";
const LAST_KEY = "pp_sl_last";

function ls(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** ?sltest=1 marks this device as a tester, ?sltest=0 clears it. */
export function syncSmartTesterFromUrl(): void {
  try {
    const v = new URLSearchParams(window.location.search).get("sltest");
    if (v === "1") ls()?.setItem(TEST_KEY, "1");
    else if (v === "0") ls()?.removeItem(TEST_KEY);
  } catch {
    /* ignore */
  }
}

export function isSmartTester(): boolean {
  return ls()?.getItem(TEST_KEY) === "1";
}

export function activeLinks(sl?: SmartLinksCfg | null): SmartLinkItem[] {
  if (!sl || !Array.isArray(sl.links)) return [];
  return sl.links.filter((l) => l && l.enabled && /^https?:\/\//i.test(l.url || ""));
}

/** True when smart links should run for THIS visitor. */
export function smartLinksLive(cfg?: { master?: boolean; smartLinks?: SmartLinksCfg } | null): boolean {
  const sl = cfg?.smartLinks;
  if (!cfg?.master || !sl?.enabled || activeLinks(sl).length === 0) return false;
  return !sl.testOnly || isSmartTester();
}

/** True when smart links are live and every other ad must stay off. */
export function smartOnly(cfg?: { master?: boolean; smartLinks?: SmartLinksCfg } | null): boolean {
  return smartLinksLive(cfg) && cfg!.smartLinks!.exclusive !== false;
}

// ── Firing ──────────────────────────────────────────────────────────────────

let current: SmartLinksCfg | null = null;
let opener: ((url: string) => void) | null = null;
// Set by a Big Matches server change: the next tap on the player opens a
// smart link whatever the gap (alt_servers).
let playerArmed = false;

/** Big Matches: a server was changed — arm the player for one smart link. */
export function armSmartPlayer(): void {
  if (current?.places?.alt_servers) playerArmed = true;
}

/** Called by AdsLoader once the config is known (null = off). */
export function setSmartLinks(cfg: SmartLinksCfg | null, open?: (url: string) => void): void {
  current = cfg;
  if (open) opener = open;
}

function playerGapMs(): number {
  const s = Number(current?.playerGapSec);
  return (Number.isFinite(s) && s >= 0 ? Math.min(s, 3600) : DEFAULT_PLAYER_GAP_SEC) * 1000;
}

/** Would a tap at `place` open a smart link right now? (No side effects.) */
export function smartWouldFire(place: SmartPlace): boolean {
  return placeAllows(place);
}

function placeAllows(place: SmartPlace): boolean {
  if (!current || activeLinks(current).length === 0) return false;
  if (place === "alt_player") {
    if (playerArmed && current.places?.alt_servers) return true;
    if (!current.places?.alt_player) return false;
    const last = Number(ls()?.getItem(LAST_KEY) || 0);
    return Date.now() - last >= playerGapMs();
  }
  return !!current.places?.[place];
}

// Kadam (and others) take the page and its keywords for better-paying offers:
// fill `page` / `keywords` when the link leaves them empty.
export function fillSmartUrl(raw: string): string {
  try {
    const u = new URL(raw);
    if (u.searchParams.has("page") && !u.searchParams.get("page")) u.searchParams.set("page", window.location.href);
    if (u.searchParams.has("keywords") && !u.searchParams.get("keywords")) {
      u.searchParams.set("keywords", (document.title || "").slice(0, 120));
    }
    return u.toString();
  } catch {
    return raw;
  }
}

/**
 * Open the next smart link for a tap at `place`. Must run inside the tap's own
 * event handler (browsers only allow new tabs from a real tap). Returns the
 * URL opened, or null when nothing fired.
 */
export function fireSmartLink(place: SmartPlace): string | null {
  if (!smartWouldFire(place)) return null;
  const links = activeLinks(current);
  const store = ls();
  let idx = 0;
  if (links.length > 1 && store) {
    const raw = Number(store.getItem(TURN_KEY));
    idx = Number.isFinite(raw) && raw >= 0 ? Math.floor(raw) % links.length : 0;
    store.setItem(TURN_KEY, String((idx + 1) % links.length));
  } else if (links.length > 1) {
    idx = Math.floor(Math.random() * links.length); // storage blocked
  }
  const url = fillSmartUrl(links[idx].url);
  if (place === "alt_player") playerArmed = false;
  try {
    store?.setItem(LAST_KEY, String(Date.now()));
  } catch {
    /* ignore */
  }
  (opener || ((u: string) => window.open(u, "_blank")))(url);
  return url;
}

/**
 * Which watch point a tap landed on, from the element tapped: an element (or
 * parent) marked data-sl="<place>", else a link into a match.
 */
export function smartPlaceForTarget(target: EventTarget | null): SmartPlace | null {
  const el = target as Element | null;
  if (!el || typeof el.closest !== "function") return null;
  const tagged = el.closest("[data-sl]") as HTMLElement | null;
  if (tagged?.dataset.sl) {
    const p = tagged.dataset.sl as SmartPlace;
    return SMART_PLACES.some((x) => x.id === p) ? p : null;
  }
  const a = el.closest("a[href]") as HTMLAnchorElement | null;
  if (!a) return null;
  const href = a.getAttribute("href") || "";
  if (href.startsWith("/watch/") && !href.startsWith("/watch/tv-")) return "main_cards";
  if (href.startsWith("/alt/watch")) return "alt_cards";
  return null;
}
