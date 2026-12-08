import { edgeMemo } from "@/lib/edge-memo";

// ---------------------------------------------------------------------------
// BSD (sports.bzzoiro.com) API v2.
//
// BSD retired its v1 football API in December 2026 ("The v1 football API has
// been retired. Use v2: same data, more of it, under /api/v2/"). v2 returns
// the same matches but no longer embeds the league and team objects — only
// their ids (league_id, home_team_id, away_team_id). Everything on the site
// was written against the v1 shape, so toV1Event() rebuilds it: the league
// comes from the league list (one request, kept for a day), the team objects
// from the ids and names v2 still sends.
// ---------------------------------------------------------------------------

export const BSD_V2 = "https://sports.bzzoiro.com/api/v2";

export interface BsdLeague {
  id: number;
  name: string;
  country: string;
  is_women?: boolean;
  current_season?: { id: number; name?: string; year?: number } | null;
}

export function bsdHeaders(): Record<string, string> {
  return { Authorization: `Token ${process.env.BSD_API_KEY || ""}` };
}

/** All BSD leagues by id (one request, shared for a day). */
export async function bsdLeagueMap(): Promise<Record<number, BsdLeague>> {
  return edgeMemo(
    "bsd_v2_leagues",
    24 * 3600_000,
    async () => {
      const out: Record<number, BsdLeague> = {};
      let url: string | null = `${BSD_V2}/leagues/?limit=200`;
      for (let page = 0; url && page < 5; page++) {
        const res: Response = await fetch(url, { headers: bsdHeaders(), signal: AbortSignal.timeout(10_000) });
        if (!res.ok) throw new Error(`BSD leagues → HTTP ${res.status}`);
        const j = (await res.json()) as { results?: BsdLeague[]; next?: string | null };
        for (const l of j.results || []) out[l.id] = { id: l.id, name: l.name, country: l.country, is_women: l.is_women, current_season: l.current_season };
        url = j.next || null;
      }
      if (Object.keys(out).length === 0) throw new Error("BSD returned no leagues");
      return out;
    },
    { kv: true }
  );
}

interface V2Event {
  id: number;
  league_id?: number;
  season_id?: number;
  home_team_id?: number;
  away_team_id?: number;
  home_team: string;
  away_team: string;
  event_date?: string;
  [key: string]: unknown;
}

/** A v2 match in the v1 shape the site was written for. */
export function toV1Event<T = Record<string, unknown>>(e: V2Event, leagues: Record<number, BsdLeague>): T {
  const lg = e.league_id != null ? leagues[e.league_id] : undefined;
  return {
    ...e,
    // v2 dates are "+00:00"; v1 was "Z" — same instant, kept in v1 form so
    // string prefix checks (YYYY-MM-DD) behave the same.
    event_date: typeof e.event_date === "string" ? e.event_date.replace(/\+00:00$/, "Z") : e.event_date,
    league: lg
      ? { id: lg.id, name: lg.name, country: lg.country, is_women: lg.is_women, current_season: lg.current_season }
      : e.league_id != null
        ? { id: e.league_id, name: "", country: "" }
        : undefined,
    league_name: lg?.name || "",
    season: e.season_id != null ? { id: e.season_id } : undefined,
    home_team_obj: { id: e.home_team_id, name: e.home_team },
    away_team_obj: { id: e.away_team_id, name: e.away_team },
  } as T;
}

/**
 * Matches for one UTC day (YYYY-MM-DD), every page, in the v1 shape.
 * `onRequest` is called before each request so callers can count usage.
 */
export async function bsdEventsForDate<T = Record<string, unknown>>(
  date: string,
  onRequest?: () => Promise<void> | void,
  maxPages = 5
): Promise<T[]> {
  const leagues = await bsdLeagueMap().catch(() => ({}) as Record<number, BsdLeague>);
  const out: T[] = [];
  let url: string | null = `${BSD_V2}/events/?date=${date}&limit=200`;
  for (let page = 0; url && page < maxPages; page++) {
    if (onRequest) await onRequest();
    const res: Response = await fetch(url, { headers: bsdHeaders(), signal: AbortSignal.timeout(10_000) });
    if (!res.ok) {
      let detail = "";
      try {
        const b = (await res.json()) as { detail?: string; message?: string };
        detail = b.detail || b.message || "";
      } catch {
        /* not JSON */
      }
      const err = new Error(`BSD events → HTTP ${res.status}${detail ? `: ${detail}` : ""}`) as Error & { status?: number; response?: Response };
      err.status = res.status;
      throw err;
    }
    const j = (await res.json()) as { results?: V2Event[]; next?: string | null };
    for (const e of j.results || []) out.push(toV1Event<T>(e, leagues));
    url = j.next || null;
  }
  return out;
}

/** UTC calendar day, YYYY-MM-DD. */
export function utcDay(offsetDays = 0, now = Date.now()): string {
  return new Date(now + offsetDays * 86_400_000).toISOString().slice(0, 10);
}
