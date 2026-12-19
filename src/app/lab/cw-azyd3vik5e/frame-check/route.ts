import { NextResponse } from "next/server";

// Private movie test (see ../page.tsx): may CloudWave's player be shown inside
// this site? A browser refuses a framed page whose Content-Security-Policy
// `frame-ancestors` (or X-Frame-Options) doesn't allow the embedding site, and
// the page can't see that refusal itself — so the server reads the player's
// headers and answers. Nothing here is shared with the rest of the site.
export const dynamic = "force-dynamic";

const EMBED_SRC = "https://media.cloudwavee.org/e/xxjfltc16/movie/614";

function sourceAllows(src: string, origin: URL, embed: URL): boolean {
  const s = src.trim().toLowerCase();
  if (!s) return false;
  if (s === "*") return true;
  if (s === "'none'") return false;
  if (s === "'self'") return origin.origin === embed.origin;
  if (/^[a-z][a-z0-9+.-]*:$/.test(s)) return origin.protocol === s; // scheme source, e.g. https:
  try {
    const hasScheme = s.includes("://");
    const u = new URL(hasScheme ? s.replace("://*.", "://wildcard.") : `${origin.protocol}//${s.replace(/^\*\./, "wildcard.")}`);
    if (hasScheme && u.protocol !== origin.protocol) return false;
    const host = u.hostname;
    if (host.startsWith("wildcard.")) {
      const base = host.slice("wildcard.".length);
      return origin.hostname.endsWith("." + base);
    }
    return host === origin.hostname;
  } catch {
    return false;
  }
}

export async function GET(req: Request) {
  const origin = new URL(req.url);
  const embed = new URL(EMBED_SRC);
  try {
    const res = await fetch(EMBED_SRC, {
      headers: {
        referer: `${origin.origin}/`,
        "sec-fetch-dest": "iframe",
        "user-agent": req.headers.get("user-agent") || "Mozilla/5.0",
      },
      signal: AbortSignal.timeout(10_000),
    });
    const csp = res.headers.get("content-security-policy") || "";
    const xfo = (res.headers.get("x-frame-options") || "").trim();
    const fa = csp
      .split(";")
      .map((d) => d.trim())
      .find((d) => d.toLowerCase().startsWith("frame-ancestors"));
    const sources = fa ? fa.split(/\s+/).slice(1) : [];

    let allowed = true;
    if (fa) allowed = sources.some((s) => sourceAllows(s, origin, embed));
    else if (/^deny$/i.test(xfo)) allowed = false;
    else if (/^sameorigin$/i.test(xfo)) allowed = origin.origin === embed.origin;

    return NextResponse.json(
      { allowed, httpStatus: res.status, frameAncestors: sources, xFrameOptions: xfo || null, site: origin.hostname },
      { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } }
    );
  } catch (e) {
    return NextResponse.json(
      { allowed: null, error: e instanceof Error ? e.message : String(e) },
      { status: 502, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } }
    );
  }
}
