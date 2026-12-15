// Keeps the busiest tables small so the site stays inside D1's free daily
// read limit (5M rows). The live list, Big Matches and the auto-live robot
// read d1_match_flags / d1_auto_live in full many times an hour, so every
// finished match left in them is read thousands of times a day for nothing.
// Runs hourly (from the auto-pick-retry tick); each run reads ~1–2k rows.

const DAY = 86_400;

export interface CleanupResult {
  flags: number;
  autoLive: number;
  error?: string;
}

export async function cleanupOldRows(d1: D1Database): Promise<CleanupResult> {
  const nowSec = Math.floor(Date.now() / 1000);
  const iso = (secAgo: number) => new Date((nowSec - secAgo) * 1000).toISOString();
  const out: CleanupResult = { flags: 0, autoLive: 0 };
  try {
    // Auto-live robot: nothing older than 3 days is ever looked at again.
    const a = await d1
      .prepare("DELETE FROM d1_auto_live WHERE kickoff IS NOT NULL AND kickoff < ?")
      .bind(nowSec - 3 * DAY)
      .run();
    out.autoLive = a.meta?.changes ?? 0;

    // Match flags: a row goes once its match is 2+ days past kickoff (and it
    // hasn't been touched for 3 days). Rows with no kickoff time — admin
    // flags on feed matches — go after 14 untouched days, unless they are
    // hidden / featured / force-live / auto-off, which an admin may want kept.
    const kick = `CASE WHEN json_valid(match_data) THEN CAST(json_extract(match_data, '$.match_time') AS INTEGER) END`;
    const dateMs = `CASE WHEN json_valid(match_data) THEN CAST(json_extract(match_data, '$.date') AS INTEGER) END`;
    const f = await d1
      .prepare(
        `DELETE FROM d1_match_flags
         WHERE updated_at < ?
           AND (
             (${kick} > 0 AND ${kick} < ?)
             OR (${dateMs} > 0 AND ${dateMs} < ?)
             OR (updated_at < ? AND COALESCE(hidden,0) = 0 AND COALESCE(featured,0) = 0
                 AND COALESCE(forced_live,0) = 0 AND COALESCE(disable_auto,0) = 0)
           )`
      )
      .bind(iso(3 * DAY), nowSec - 2 * DAY, (nowSec - 2 * DAY) * 1000, iso(14 * DAY))
      .run();
    out.flags = f.meta?.changes ?? 0;
  } catch (e) {
    out.error = e instanceof Error ? e.message : String(e);
  }
  return out;
}
