"use client";

// Admin: the smart link rotation (see lib/smartlink.ts for how it runs).
import { SMART_PLACES, type SmartLinkItem } from "@/lib/smartlink";
import type { SmartLinks } from "./config";

export default function SmartLinksPanel({
  sl,
  update,
}: {
  sl: SmartLinks;
  update: (patch: Partial<SmartLinks>) => void;
}) {
  const setLinks = (links: SmartLinkItem[]) => update({ links });
  const updateLink = (idx: number, patch: Partial<SmartLinkItem>) =>
    setLinks((sl.links ?? []).map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  const moveLink = (idx: number, dir: -1 | 1) => {
    const links = [...(sl.links ?? [])];
    const j = idx + dir;
    if (j < 0 || j >= links.length) return;
    [links[idx], links[j]] = [links[j], links[idx]];
    setLinks(links);
  };
  const addLink = () => {
    const links = [...(sl.links ?? [])];
    let n = links.length + 1;
    while (links.some((l) => l.id === `sl${n}`)) n++;
    setLinks([...links, { id: `sl${n}`, name: "", url: "", enabled: true }]);
  };
  const removeLink = (idx: number) => setLinks((sl.links ?? []).filter((_, i) => i !== idx));

  const links = sl.links ?? [];
  const onLinks = links.filter((l) => l.enabled && /^https?:\/\//i.test(l.url));
  const toggle = (on: boolean, flip: () => void, label: string) => (
    <button
      type="button"
      onClick={flip}
      aria-label={label}
      className={`relative w-10 h-6 rounded-full transition-colors shrink-0 ${on ? "bg-emerald-500" : "bg-gray-300"}`}
    >
      <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${on ? "left-[18px]" : "left-0.5"}`} />
    </button>
  );
  return (
    <div className={`rounded-2xl border p-5 space-y-5 ${sl.enabled ? "border-emerald-300 bg-emerald-50/40" : "border-gray-200 bg-white"}`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <span className="text-sm font-bold text-gray-900">Smart links</span>
          <p className="text-[13px] text-gray-600 mt-0.5">
            A tap on a watch point opens the next link below in a new tab (1 → 2 → … → 1), while the
            viewer&rsquo;s own tab goes on to the match. Nothing loads while people browse.
          </p>
        </div>
        {toggle(!!sl.enabled, () => update({ enabled: !sl.enabled }), "Toggle smart links")}
      </div>

      <div className={`rounded-xl border p-3 flex items-start justify-between gap-3 ${sl.testOnly ? "border-amber-300 bg-amber-50" : "border-gray-200 bg-white"}`}>
        <div>
          <span className="text-[13px] font-bold text-gray-900">Test mode</span>
          <p className="text-[12px] text-gray-600 mt-0.5">
            {sl.testOnly ? (
              <>
                Only test devices get smart links; viewers see no change. Make a device a tester by opening{" "}
                <span className="font-mono">primepitchsports.cc/?sltest=1</span> on it (<span className="font-mono">?sltest=0</span> undoes it).
                Log out of admin first — admins never see ads.
              </>
            ) : (
              "Off — smart links run for every visitor."
            )}
          </p>
        </div>
        {toggle(!!sl.testOnly, () => update({ testOnly: !sl.testOnly }), "Toggle smart link test mode")}
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-3 flex items-start justify-between gap-3">
        <div>
          <span className="text-[13px] font-bold text-gray-900">Smart links only</span>
          <p className="text-[12px] text-gray-600 mt-0.5">
            {sl.exclusive !== false
              ? "While smart links run, no other ad loads anywhere (popunders, banners, video ads) — whatever their own switches say."
              : "Other ads still follow their own switches."}
          </p>
        </div>
        {toggle(sl.exclusive !== false, () => update({ exclusive: sl.exclusive === false }), "Toggle smart links only")}
      </div>

      <div className="space-y-2">
        <span className="text-[13px] font-bold text-gray-900">Links, in rotation order</span>
        {links.length === 0 && <p className="text-[12px] text-gray-500">No links yet.</p>}
        {links.map((l, i) => (
          <div key={l.id} className="rounded-xl border border-gray-200 bg-white p-3 space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-[12px] font-bold text-gray-400 w-5">{i + 1}</span>
              <input
                type="text"
                value={l.name}
                onChange={(e) => updateLink(i, { name: e.target.value })}
                placeholder="Network (e.g. Adsterra)"
                className="flex-1 min-w-0 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
              {toggle(l.enabled, () => updateLink(i, { enabled: !l.enabled }), `Toggle link ${i + 1}`)}
            </div>
            <input
              type="text"
              value={l.url}
              onChange={(e) => updateLink(i, { url: e.target.value.trim() })}
              placeholder="https://…"
              className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 font-mono text-[11px]"
            />
            {l.url && !/^https?:\/\//i.test(l.url) && (
              <p className="text-[11px] text-red-600">Must start with https://</p>
            )}
            <div className="flex items-center gap-4 text-[12px] font-semibold">
              <button type="button" onClick={() => moveLink(i, -1)} disabled={i === 0} className="text-gray-600 disabled:text-gray-300">↑ Up</button>
              <button type="button" onClick={() => moveLink(i, 1)} disabled={i === links.length - 1} className="text-gray-600 disabled:text-gray-300">↓ Down</button>
              <button type="button" onClick={() => removeLink(i)} className="text-red-600 ml-auto">Remove</button>
            </div>
          </div>
        ))}
        <button type="button" onClick={addLink} className="text-[13px] font-semibold text-emerald-700">+ Add link</button>
        <p className="text-[12px] text-gray-500">
          {onLinks.length === 0
            ? "No link is on — nothing will open."
            : `${onLinks.length} link${onLinks.length === 1 ? "" : "s"} in rotation.`}{" "}
          Empty <span className="font-mono">page=</span> / <span className="font-mono">keywords=</span> in a link are filled
          with the page address and title (Kadam pays more with them).
        </p>
      </div>

      <div className="space-y-2">
        <span className="text-[13px] font-bold text-gray-900">Where they open</span>
        {SMART_PLACES.map((p) => (
          <div key={p.id} className="flex items-center justify-between gap-3">
            <div>
              <div className="text-[13px] font-semibold text-gray-800">{p.label}</div>
              <div className="text-[12px] text-gray-500">{p.hint}</div>
            </div>
            {toggle(!!sl.places?.[p.id], () => update({ places: { ...(sl.places ?? {}), [p.id]: !sl.places?.[p.id] } }), `Toggle ${p.label}`)}
          </div>
        ))}
        <p className="text-[12px] text-gray-500">The main site&rsquo;s own play button is never touched — its embed has its own ads.</p>
      </div>

      <div className="space-y-1.5">
        <label className="text-[13px] font-bold text-gray-900">Big Matches player gap (seconds)</label>
        <input
          type="number"
          min={0}
          max={3600}
          value={sl.playerGapSec ?? 60}
          onChange={(e) => update({ playerGapSec: Math.max(0, Math.min(3600, Number(e.target.value) || 0)) })}
          className="w-32 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
        />
        <p className="text-[12px] text-gray-500">
          A tap on the Big Matches player opens a smart link only if none opened in the last this-many seconds.
        </p>
      </div>
    </div>
  );
}
