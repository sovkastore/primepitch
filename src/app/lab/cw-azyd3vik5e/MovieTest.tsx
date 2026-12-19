"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// The exact CloudWave embed under test (src and iframe attributes as given).
const EMBED_SRC = "https://media.cloudwavee.org/e/xxjfltc16/movie/614";
const PROVIDER_HOST = "cloudwavee.org";
const LOAD_TIMEOUT_MS = 30_000;

const MOVIE = {
  title: "John Wick",
  year: 2014,
  provider: "CloudWave Media",
  id: "614",
};

// Every status shown comes from something that really happened:
//   loading     – the player frame has not finished loading yet
//   loaded      – the frame loaded; CloudWave has not reported playback
//   playing / paused / ended – reported by the player itself (postMessage)
//   unavailable – CloudWave refuses to show its player on this site (checked
//                 by the server: frame-ancestors), or the player reported an error
//   failed      – the frame did not load within the time limit, or the
//                 device is offline
type Status = "loading" | "loaded" | "playing" | "paused" | "ended" | "unavailable" | "failed";

const STATUS_UI: Record<Status, { label: string; dot: string; text: string }> = {
  loading: { label: "Loading", dot: "bg-amber-400 animate-pulse", text: "text-amber-300" },
  loaded: { label: "Player loaded", dot: "bg-sky-400", text: "text-sky-300" },
  playing: { label: "Playing", dot: "bg-emerald-400 animate-pulse", text: "text-emerald-300" },
  paused: { label: "Paused", dot: "bg-gray-400", text: "text-gray-300" },
  ended: { label: "Ended", dot: "bg-gray-400", text: "text-gray-300" },
  unavailable: { label: "Unavailable", dot: "bg-red-500", text: "text-red-300" },
  failed: { label: "Failed", dot: "bg-red-500", text: "text-red-300" },
};

interface PlayerEvent {
  at: number;
  summary: string;
}

// Read a playback state out of whatever the player posts. Players use many
// shapes ({event:"play"}, {type:"playing"}, "pause", {status:"error"}…), so
// look at the common keys and strings; anything unrecognised is only logged.
function stateFromMessage(data: unknown): Status | null {
  let text = "";
  if (typeof data === "string") text = data;
  else if (data && typeof data === "object") {
    const o = data as Record<string, unknown>;
    text = [o.event, o.type, o.status, o.action, o.name, o.state, o.method]
      .filter((v) => typeof v === "string")
      .join(" ");
  }
  const t = text.toLowerCase();
  if (!t) return null;
  if (/\b(error|unavailable|not[\s_-]?found|notfound|blocked|forbidden)\b/.test(t)) return "unavailable";
  if (/\b(play|playing|started|resume|resumed)\b/.test(t)) return "playing";
  if (/\b(pause|paused)\b/.test(t)) return "paused";
  if (/\b(ended|complete|completed|finish|finished)\b/.test(t)) return "ended";
  return null;
}

function summarise(data: unknown): string {
  try {
    const s = typeof data === "string" ? data : JSON.stringify(data);
    return s.length > 160 ? s.slice(0, 160) + "…" : s;
  } catch {
    return String(data);
  }
}

export default function MovieTest() {
  const [status, setStatus] = useState<Status>("loading");
  const [detail, setDetail] = useState("Connecting to CloudWave…");
  const [attempt, setAttempt] = useState(0);
  const [events, setEvents] = useState<PlayerEvent[]>([]);
  const [loadMs, setLoadMs] = useState<number | null>(null);
  // The frame is only added after the page is interactive, so its load event
  // is never missed (a frame in the server HTML can finish before hydration).
  const [frameOn, setFrameOn] = useState(false);
  const startedAt = useRef(0);
  const loadedRef = useRef(false);
  // A frame fires "load" even when the browser shows its own error page
  // (provider down, blocked, no connection), so "Player loaded" is only shown
  // once CloudWave is also confirmed reachable from this device.
  const reachRef = useRef<"pending" | "ok" | "fail">("pending");
  const failedRef = useRef(false);
  // CloudWave decides which sites may show its player (CSP frame-ancestors).
  // The browser hides a refusal from the page, so the server checks it.
  const frameRef = useRef<{ state: "pending" | "ok" | "blocked" | "unknown"; allowedOn: string[] }>({
    state: "pending",
    allowedOn: [],
  });

  const settle = useCallback(() => {
    if (failedRef.current) return;
    if (frameRef.current.state === "blocked") {
      failedRef.current = true;
      const on = frameRef.current.allowedOn.join(", ") || "no other site";
      setStatus("unavailable");
      setDetail(
        `CloudWave doesn't allow its player on ${window.location.hostname} — it only allows: ${on}. ` +
          "This site has to be added as an allowed (partner) domain in the CloudWave account."
      );
      return;
    }
    if (reachRef.current === "fail") {
      failedRef.current = true;
      setStatus("failed");
      setDetail("CloudWave could not be reached from this device (connection problem, or the provider is down or blocked).");
      return;
    }
    if (loadedRef.current && reachRef.current === "ok" && frameRef.current.state !== "pending") {
      setLoadMs(Date.now() - startedAt.current);
      setStatus((s) => (s === "loading" ? "loaded" : s));
      setDetail("Player loaded. Press play in the player to start the movie.");
    }
  }, []);

  // New attempt: reset and start the load timer.
  useEffect(() => {
    loadedRef.current = false;
    reachRef.current = "pending";
    failedRef.current = false;
    startedAt.current = Date.now();
    let alive = true;
    frameRef.current = { state: "pending", allowedOn: [] };
    fetch("/lab/cw-azyd3vik5e/frame-check", { cache: "no-store", signal: AbortSignal.timeout(15_000) })
      .then((r) => r.json())
      .then((j: { allowed?: boolean | null; frameAncestors?: string[] }) => {
        if (!alive) return;
        frameRef.current = {
          state: j.allowed === false ? "blocked" : j.allowed === true ? "ok" : "unknown",
          allowedOn: Array.isArray(j.frameAncestors) ? j.frameAncestors : [],
        };
        settle();
      })
      .catch(() => {
        if (!alive) return;
        frameRef.current = { state: "unknown", allowedOn: [] };
        settle();
      });
    // Reachability: an opaque no-cors request only fails on a network error.
    fetch(EMBED_SRC, { mode: "no-cors", cache: "no-store", signal: AbortSignal.timeout(LOAD_TIMEOUT_MS) })
      .then(() => {
        if (!alive) return;
        reachRef.current = "ok";
        settle();
      })
      .catch(() => {
        if (!alive) return;
        reachRef.current = "fail";
        settle();
      });
    const offline = typeof navigator !== "undefined" && navigator.onLine === false;
    const first = setTimeout(() => {
      setLoadMs(null);
      setFrameOn(true);
      if (offline) {
        setStatus("failed");
        setDetail("This device is offline, so the player can't load.");
      } else {
        setStatus("loading");
        setDetail("Connecting to CloudWave…");
      }
    }, 0);
    const t = setTimeout(() => {
      if (failedRef.current || (loadedRef.current && reachRef.current === "ok" && frameRef.current.state !== "pending")) return;
      failedRef.current = true;
      setStatus("failed");
      setDetail(`The CloudWave player did not load within ${LOAD_TIMEOUT_MS / 1000} seconds.`);
    }, LOAD_TIMEOUT_MS);
    return () => {
      alive = false;
      clearTimeout(first);
      clearTimeout(t);
    };
  }, [attempt, settle]);

  // Messages the CloudWave player posts to this page (if it posts any).
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      let host = "";
      try {
        host = new URL(e.origin).hostname;
      } catch {
        return;
      }
      if (host !== PROVIDER_HOST && !host.endsWith("." + PROVIDER_HOST)) return;
      setEvents((prev) => [{ at: Date.now(), summary: summarise(e.data) }, ...prev].slice(0, 20));
      const s = stateFromMessage(e.data);
      if (s) {
        setStatus(s);
        setDetail(
          s === "unavailable"
            ? "CloudWave reported that this video can't be played."
            : `Reported by the CloudWave player.`
        );
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const onFrameLoad = useCallback(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;
    settle();
  }, [settle]);

  const retry = () => {
    setEvents([]);
    setAttempt((n) => n + 1);
  };

  const ui = STATUS_UI[status];
  const showSpinner = status === "loading";
  const showError = status === "failed" || status === "unavailable";

  return (
    <div className="min-h-screen w-full bg-[#0a0c10] text-gray-100">
      <header className="border-b border-white/5">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10 text-sm font-black">▶</span>
            <span className="text-[15px] font-bold tracking-tight">Movie Test</span>
          </div>
          <span className="rounded-full border border-amber-400/30 bg-amber-400/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
            Private · Testing only
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-4 sm:mb-5">
          <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
            {MOVIE.title} <span className="font-semibold text-gray-400">({MOVIE.year})</span>
          </h1>
          <p className="mt-1 text-sm text-gray-400">Streaming test · {MOVIE.provider}</p>
        </div>

        {/* Player: 16:9 at every width, never wider than the page. */}
        <div className="relative w-full overflow-hidden rounded-2xl bg-black shadow-2xl shadow-black/60 ring-1 ring-white/10">
          <div className="relative aspect-video w-full">
            {frameOn && (
            <iframe
              key={attempt}
              src={EMBED_SRC}
              width="100%"
              height="480"
              frameBorder="0"
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
              title={`${MOVIE.title} (${MOVIE.year}) — ${MOVIE.provider}`}
              onLoad={onFrameLoad}
              className="absolute inset-0 h-full w-full border-0"
            />
            )}

            {showSpinner && (
              <div className="pointer-events-none absolute inset-0 grid place-items-center bg-black/70">
                <div className="flex flex-col items-center gap-3">
                  <span className="h-10 w-10 animate-spin rounded-full border-[3px] border-white/20 border-t-white" />
                  <span className="text-sm text-gray-300">Loading player…</span>
                </div>
              </div>
            )}

            {showError && (
              <div className="absolute inset-0 grid place-items-center bg-black px-6 text-center">
                <div className="max-w-md">
                  <p className="text-base font-bold text-white">
                    {status === "unavailable" ? "Playback is unavailable on this site" : "The player couldn't load"}
                  </p>
                  <p className="mt-2 text-sm text-gray-400">{detail}</p>
                  {status === "failed" && (
                    <p className="mt-1 text-xs text-gray-500">
                      Check your connection, then try again. If it keeps failing, CloudWave may be down or blocking this site.
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={retry}
                    className="mt-4 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-black transition hover:bg-gray-200"
                  >
                    Try again
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Test information */}
        <section className="mt-6 grid gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 lg:col-span-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400">Test information</h2>
            <dl className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <Row label="Movie title" value={MOVIE.title} />
              <Row label="Release year" value={String(MOVIE.year)} />
              <Row label="Streaming provider" value={MOVIE.provider} />
              <Row label="Movie ID" value={MOVIE.id} />
              <div className="sm:col-span-2">
                <dt className="text-gray-500">Playback status</dt>
                <dd className="mt-1 flex flex-wrap items-center gap-2">
                  <span className={`inline-flex items-center gap-2 font-semibold ${ui.text}`}>
                    <span className={`h-2.5 w-2.5 rounded-full ${ui.dot}`} />
                    {ui.label}
                  </span>
                  <span className="text-gray-400">— {detail}</span>
                </dd>
              </div>
              {loadMs !== null && <Row label="Player load time" value={`${(loadMs / 1000).toFixed(1)} s`} />}
              <Row label="Attempt" value={String(attempt + 1)} />
            </dl>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400">Messages from the player</h2>
            {events.length === 0 ? (
              <p className="mt-3 text-sm text-gray-500">
                None yet. If CloudWave&rsquo;s player reports play, pause or errors to the page, they show up here and update
                the status above.
              </p>
            ) : (
              <ul className="mt-3 max-h-48 space-y-1.5 overflow-auto font-mono text-[11px] text-gray-300">
                {events.map((ev, i) => (
                  <li key={i} className="break-all">
                    <span className="text-gray-500">{new Date(ev.at).toLocaleTimeString()}</span> {ev.summary}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <p className="mt-6 text-center text-xs text-gray-600">
          Private test page — not linked anywhere on the site. Fullscreen and playback controls come from the CloudWave player.
        </p>
      </main>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-gray-500">{label}</dt>
      <dd className="mt-0.5 font-semibold text-gray-100">{value}</dd>
    </div>
  );
}
