"use client";

// Admin: per-page / per-league target picker for direct-link ads (split out of page.tsx).
export default function TargetToggles({
  leagues,
  targets,
  onToggle,
}: {
  leagues: { league_id: number; label: string }[];
  targets: Record<string, boolean>;
  onToggle: (key: string) => void;
}) {
  return (
    <div className="space-y-4">
      <div>
        <h4 className="text-[12px] font-bold uppercase tracking-wide text-gray-400 mb-2">Target Common Actions</h4>
        <div className="grid grid-cols-2 gap-2 mb-4">
          <button
            type="button"
            onClick={() => onToggle("watch_buttons")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[12px] font-semibold transition-all ${
              targets["watch_buttons"] ? "bg-white border-emerald-500 text-emerald-600 shadow-sm" : "bg-gray-50/50 border-gray-100 text-gray-400"
            }`}
          >
            <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${targets["watch_buttons"] ? "bg-emerald-500 border-emerald-500 text-white" : "border-gray-300"}`}>
              {targets["watch_buttons"] ? "✓" : ""}
            </span>
            ALL "WATCH" BUTTONS
          </button>
          <button
            type="button"
            onClick={() => onToggle("cricket_watch")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[12px] font-semibold transition-all ${
              targets["cricket_watch"] ? "bg-white border-emerald-500 text-emerald-600 shadow-sm" : "bg-gray-50/50 border-gray-100 text-gray-400"
            }`}
          >
            <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${targets["cricket_watch"] ? "bg-emerald-500 border-emerald-500 text-white" : "border-gray-300"}`}>
              {targets["cricket_watch"] ? "✓" : ""}
            </span>
            LIVE CRICKET WATCH (MANUAL PAGE)
          </button>
          <button
            type="button"
            onClick={() => onToggle("tv_channels")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[12px] font-semibold transition-all ${
              targets["tv_channels"] ? "bg-white border-emerald-500 text-emerald-600 shadow-sm" : "bg-gray-50/50 border-gray-100 text-gray-400"
            }`}
          >
            <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${targets["tv_channels"] ? "bg-emerald-500 border-emerald-500 text-white" : "border-gray-300"}`}>
              {targets["tv_channels"] ? "✓" : ""}
            </span>
            LIVE TV CHANNELS
          </button>
        </div>
        <h4 className="text-[12px] font-bold uppercase tracking-wide text-gray-400 mb-2">Target Sports</h4>
        <div className="grid grid-cols-2 gap-2">
          {["football", "basketball", "american-football", "ufc", "wwe", "boxing", "motor-sports", "tennis", "cricket", "hockey", "baseball", "rugby"].map(s => {
            const active = !!targets[s];
            const label = s === "american-football" ? "NFL" : s.toUpperCase();
            return (
              <button key={s} type="button" onClick={() => onToggle(s)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[12px] font-semibold transition-all ${active ? "bg-white border-emerald-500 text-emerald-600 shadow-sm" : "bg-gray-50/50 border-gray-100 text-gray-400"}`}>
                <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${active ? "bg-emerald-500 border-emerald-500 text-white" : "border-gray-300"}`}>
                  {active ? "✓" : ""}
                </span>
                {label}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <h4 className="text-[12px] font-bold uppercase tracking-wide text-gray-400 mb-2">Target Leagues (Football)</h4>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => onToggle("wc")}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[12px] font-semibold transition-all ${
              targets["wc"] ? "bg-white border-emerald-500 text-emerald-600 shadow-sm" : "bg-gray-50/50 border-gray-100 text-gray-400"
            }`}
          >
            <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${targets["wc"] ? "bg-emerald-500 border-emerald-500 text-white" : "border-gray-300"}`}>
              {targets["wc"] ? "✓" : ""}
            </span>
            WORLD CUP 2026
          </button>
          {leagues.map(l => {
            const key = l.league_id.toString();
            const active = !!targets[key];
            return (
              <button
                key={key}
                type="button"
                onClick={() => onToggle(key)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[12px] font-semibold transition-all ${
                  active ? "bg-white border-emerald-500 text-emerald-600 shadow-sm" : "bg-gray-50/50 border-gray-100 text-gray-400"
                }`}
              >
                <span className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${active ? "bg-emerald-500 border-emerald-500 text-white" : "border-gray-300"}`}>
                  {active ? "✓" : ""}
                </span>
                {l.label.toUpperCase()}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
