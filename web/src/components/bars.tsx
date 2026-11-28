import * as React from "react";
import { cn, tone } from "@/lib/utils";
import { dayFull, dayShort, money, pct, weekday } from "@/lib/format";
import { Num } from "./bits";

// ------------------------------------------------------------------ breakdown rows (HTML: RTL-native, readable on a phone)

export interface BarRow {
  label: React.ReactNode;
  value: number;
  sub?: React.ReactNode;
  n?: number;
}

/** Diverging bars around a center line: gains grow to the left (the reading direction's end), losses to the right. */
export function DivergingBars({ rows, format = (v: number) => money(v) }: { rows: BarRow[]; format?: (v: number) => string }) {
  const max = Math.max(1e-9, ...rows.map((r) => Math.abs(r.value)));
  return (
    <div className="space-y-2.5">
      {rows.map((r, i) => {
        const w = (Math.abs(r.value) / max) * 50;
        const pos = r.value >= 0;
        return (
          <div key={i} className="group">
            <div className="mb-1 flex items-baseline justify-between gap-2 text-[0.8rem]">
              <span className="flex min-w-0 items-baseline gap-1.5">
                <span className="truncate font-medium">{r.label}</span>
                {r.n != null && (
                  <span className="text-[0.68rem] text-faint">
                    <Num>n={r.n}</Num>
                  </span>
                )}
              </span>
              <span className="flex shrink-0 items-baseline gap-2">
                {r.sub && <span className="text-[0.7rem] text-faint">{r.sub}</span>}
                <Num className={cn("font-semibold", tone(r.value))}>{format(r.value)}</Num>
              </span>
            </div>
            <div className="relative h-2 rounded-full bg-surface-2">
              <div className="absolute inset-y-0 left-1/2 w-px bg-[var(--axis)]" />
              <div
                className={cn("absolute inset-y-0 rounded-full transition-all duration-500", pos ? "bg-gain" : "bg-loss")}
                style={pos ? { right: "50%", width: `${w}%` } : { left: "50%", width: `${w}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Simple count bars (the R histogram). */
export function CountBars({ rows }: { rows: { label: string; n: number; tone: "gain" | "loss" | "muted" }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.n));
  return (
    <div className="flex h-36 items-end gap-1.5" dir="ltr">
      {rows.map((r, i) => (
        <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1" title={`${r.label}: ${r.n}`}>
          <span className="tnum text-[0.68rem] text-muted">{r.n || ""}</span>
          <div
            className={cn(
              "w-full rounded-t-[4px] transition-all duration-500",
              r.tone === "gain" ? "bg-gain/80" : r.tone === "loss" ? "bg-loss/80" : "bg-[var(--axis)]",
            )}
            style={{ height: `${Math.max(r.n ? 4 : 1, (r.n / max) * 100)}%`, opacity: r.n ? 1 : 0.35 }}
          />
        </div>
      ))}
    </div>
  );
}

// ------------------------------------------------------------------ the daily heatmap (weeks x Mon-Fri)

export function Heatmap({ days }: { days: { d: string; pct: number; pnl: number; n: number }[] }) {
  const [sel, setSel] = React.useState<string | null>(null);
  if (!days.length) return null;
  const max = Math.max(0.5, ...days.map((x) => Math.abs(x.pct)));
  const byWeek = new Map<string, Map<number, (typeof days)[number]>>();
  for (const x of days) {
    const dt = new Date(x.d + "T12:00:00Z");
    const wd = dt.getUTCDay(); // 1..5
    const mon = new Date(dt);
    mon.setUTCDate(dt.getUTCDate() - (wd - 1));
    const k = mon.toISOString().slice(0, 10);
    if (!byWeek.has(k)) byWeek.set(k, new Map());
    byWeek.get(k)!.set(wd, x);
  }
  const weeks = [...byWeek.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const cur = days.find((x) => x.d === sel);
  const names = ["ב׳", "ג׳", "ד׳", "ה׳", "ו׳"];
  return (
    <div>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: "auto repeat(5, minmax(0, 1fr))" }}>
        <div />
        {names.map((n) => (
          <div key={n} className="pb-0.5 text-center text-[0.7rem] text-faint">
            {n}
          </div>
        ))}
        {weeks.map(([mon, m]) => (
          <React.Fragment key={mon}>
            <div className="flex items-center pe-1 text-[0.68rem] text-faint">
              <Num>{dayShort(mon)}</Num>
            </div>
            {[1, 2, 3, 4, 5].map((wd) => {
              const x = m.get(wd);
              if (!x) return <div key={wd} className="aspect-[1.6] rounded-lg border border-dashed border-border" />;
              const a = Math.min(1, Math.abs(x.pct) / max);
              const rgb = x.pct >= 0 ? "var(--heat-pos)" : "var(--heat-neg)";
              return (
                <button
                  key={wd}
                  onClick={() => setSel(sel === x.d ? null : x.d)}
                  className={cn(
                    "flex aspect-[1.6] cursor-pointer items-center justify-center rounded-lg border text-[0.68rem] font-semibold transition-transform hover:scale-[1.04]",
                    sel === x.d ? "border-foreground" : "border-transparent",
                  )}
                  style={{ background: x.n || x.pnl ? `rgba(${rgb}, ${0.12 + a * 0.68})` : "var(--surface-2)" }}
                  title={`${dayFull(x.d)}: ${money(x.pnl)} (${pct(x.pct)})`}
                >
                  <Num className={a > 0.55 ? "text-[var(--background)]" : "text-foreground/80"}>{x.n || x.pnl ? pct(x.pct, 1) : "·"}</Num>
                </button>
              );
            })}
          </React.Fragment>
        ))}
      </div>
      <div className="mt-3 min-h-[1.5rem] text-[0.8rem] text-muted">
        {cur ? (
          <span>
            {weekday(cur.d)} <Num>{dayFull(cur.d)}</Num> · <Num className={cn("font-semibold", tone(cur.pnl))}>{money(cur.pnl)}</Num>{" "}
            · {cur.n} טריידים
          </span>
        ) : (
          <span className="text-faint">הקש על יום לפרטים</span>
        )}
      </div>
    </div>
  );
}
