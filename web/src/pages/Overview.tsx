import * as React from "react";
import { AlertTriangle, CheckCircle2, ChevronLeft, Clock, HelpCircle } from "lucide-react";
import type { TopData } from "@/App";
import { Num } from "@/components/bits";
import { Page } from "@/components/layout";
import { PctLineChart, type SeriesDef } from "@/components/lazy";
import { Card } from "@/components/ui/card";
import { marketOpen, useMinute, verdict } from "@/lib/health";
import { dayShort, money, pct, weekday } from "@/lib/format";
import type { PhaseMeta, StatusDoc } from "@/lib/types";
import { cn, tone } from "@/lib/utils";

const COLORS = ["s1", "s2", "s3", "s4"];
export const ilTime = (iso: string) => `${dayShort(iso.slice(0, 10))} ${iso.slice(11, 16)}`;

function StateCard({ d, offline }: { d: StatusDoc; offline: boolean }) {
  useMinute();
  const v = verdict(d, offline);
  const Icon = v.ok ? CheckCircle2 : AlertTriangle;
  const [first, ...rest] = v.faults;
  return (
    <a href={`#/health/${d.date}`} className="block">
      <Card className={cn("p-4", v.ok ? "border-gain/30" : "border-loss/50 bg-loss-soft")}>
        <div className="flex items-center gap-3">
          <span className={cn("flex h-12 w-12 shrink-0 items-center justify-center rounded-full", v.ok ? "bg-gain-soft text-gain" : "bg-loss-soft text-loss")}>
            <Icon className="h-7 w-7" strokeWidth={2.2} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="text-[1.35rem] font-bold leading-tight">{v.title}</div>
            <div className="mt-0.5 text-[0.8rem] text-muted">
              {offline ? "לפי הנתונים האחרונים שנשמרו" : marketOpen(d) ? "השוק פתוח" : <>דוח של יום {weekday(d.date)}, <Num>{dayShort(d.date)}</Num></>}
              {" · "}עודכן <Num>{ilTime(d.updated)}</Num>
            </div>
          </div>
          <ChevronLeft className="h-5 w-5 shrink-0 text-faint" />
        </div>
        {first && (
          <div className="mt-3 border-t border-border pt-3">
            <div className="text-[0.95rem] font-semibold">
              {first.title}
              {first.stage && <span className="font-normal text-muted"> · {first.stage}</span>}
            </div>
            <p className="mt-0.5 text-[0.88rem] leading-relaxed text-muted">{first.text}</p>
            {rest.length > 0 && <p className="mt-1.5 text-[0.82rem] font-medium text-loss">{rest.length === 1 ? "ועוד תקלה אחת" : `ועוד ${rest.length} תקלות`}</p>}
          </div>
        )}
      </Card>
    </a>
  );
}

function Waiting({ d }: { d: StatusDoc }) {
  const xs = d.decisions;
  return (
    <section>
      <h2 className="mb-2 mt-1 text-[1rem] font-bold">מחכה להחלטה שלך</h2>
      <Card className="divide-y divide-border overflow-hidden">
        {xs.length === 0 && <div className="p-4 text-[0.88rem] text-muted">אין כרגע שום דבר שמחכה לך.</div>}
        {xs.slice(0, 3).map((x) => (
          <a key={x.id} href={`#/decisions/${encodeURIComponent(x.id.replace(/\|/g, "~"))}`} className="flex items-center gap-3 p-3.5 active:bg-surface-2">
            <HelpCircle className={cn("h-5 w-5 shrink-0", x.urgent ? "text-loss" : "text-warn")} />
            <span className="min-w-0 flex-1 text-[0.9rem] font-medium leading-snug">{x.title}</span>
            <ChevronLeft className="h-4 w-4 shrink-0 text-faint" />
          </a>
        ))}
        {xs.length > 3 && (
          <a href="#/decisions" className="block p-3 text-center text-[0.85rem] font-medium text-primary">
            לכל הרשימה (<Num>{xs.length}</Num>)
          </a>
        )}
      </Card>
    </section>
  );
}

function Today({ d }: { d: StatusDoc }) {
  const xs = d.stages.filter((s) => s.result && s.result.pct != null);
  return (
    <section>
      <h2 className="mb-2 mt-1 flex items-baseline gap-2 text-[1rem] font-bold">
        התוצאה של יום {weekday(d.date)}
        <span className="text-[0.8rem] font-normal text-muted">
          <Num>{dayShort(d.date)}</Num>
        </span>
      </h2>
      <Card className="divide-y divide-border">
        {xs.length === 0 && <div className="p-4 text-[0.88rem] text-muted">עוד אין תוצאה ליום הזה.</div>}
        {xs.map((s) => (
          <div key={s.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div>
              <div className="text-[0.92rem] font-semibold">{s.name}</div>
              <div className="text-[0.75rem] text-muted">{s.result!.closed === 1 ? "עסקה אחת נסגרה" : <><Num>{s.result!.closed}</Num> עסקאות נסגרו</>}</div>
            </div>
            <div className="text-end">
              <Num className={cn("text-[1.1rem] font-bold", tone(s.result!.usd))}>{money(s.result!.usd)}</Num>
              <div className={cn("text-[0.78rem]", tone(s.result!.pct))}>
                <Num>{pct(s.result!.pct)}</Num>
              </div>
            </div>
          </div>
        ))}
        {d.spy_pct != null && (
          <div className="flex items-center justify-between px-4 py-2.5 text-[0.85rem] text-muted">
            <span>SPY באותו יום</span>
            <Num className={cn("font-semibold", tone(d.spy_pct))}>{pct(d.spy_pct)}</Num>
          </div>
        )}
      </Card>
    </section>
  );
}

/** Every stage from the same day on: the stages started on different days, and only the same days compare. */
function common(ps: PhaseMeta[]) {
  const xs = ps.filter((p) => (p.n_days || 0) > 0 && p.curve?.dates.length); // a stage before its first day has nothing to compare
  if (!xs.length) return null;
  const base = xs.map((p) => p.curve!.dates[0]).sort().pop()!;
  const all = [...new Set(xs.flatMap((p) => p.curve!.dates))].filter((d) => d >= base).sort();
  const cut = (dates: string[], v: (number | null)[]) => {
    const at = new Map(dates.map((d, i) => [d, v[i]]));
    const b = at.get(base) ?? 0;
    return all.map((d) => {
      const x = at.get(d);
      return x == null ? null : 100 * ((1 + x / 100) / (1 + b / 100) - 1);
    });
  };
  return { base, dates: all, series: xs.map((p) => ({ p, v: cut(p.curve!.dates, p.curve!.account) })), spy: cut(xs[0].curve!.dates, xs[0].curve!.SPY) };
}
const lastOf = (v: (number | null)[]) => [...v].reverse().find((x) => x != null) ?? null;

function Stages({ top }: { top: TopData }) {
  const active = top.phases.phases.filter((p) => p.active);
  const c = React.useMemo(() => common(active), [top.phases]); // eslint-disable-line react-hooks/exhaustive-deps
  const old = top.phases.phases.filter((p) => !p.active);
  const spy = c ? lastOf(c.spy) : null;
  const lines: SeriesDef[] = c
    ? [
        ...c.series.map((x) => ({ key: x.p.id, label: x.p.name || x.p.label, color: COLORS[active.indexOf(x.p)], values: x.v, width: 2.5 })),
        { key: "SPY", label: "SPY", color: "bench-spy", values: c.spy, dashed: true },
      ]
    : [];
  const state = new Map((top.status?.stages || []).map((s) => [s.id, s]));
  return (
    <section>
      <h2 className="mb-2 mt-1 flex items-baseline gap-2 text-[1rem] font-bold">
        השלבים מול SPY
        {c && (
          <span className="text-[0.8rem] font-normal text-muted">
            מאז <Num>{dayShort(c.dates[1] || c.base)}</Num>
          </span>
        )}
      </h2>
      <div className={cn("grid gap-2", active.length >= 3 ? "grid-cols-3" : active.length === 2 ? "grid-cols-2" : "grid-cols-1")}>
        {active.map((p, i) => {
          const v = c?.series.find((x) => x.p.id === p.id)?.v;
          const r = v ? lastOf(v) : null;
          const bad = state.get(p.id)?.status === "fault";
          return (
            <button key={p.id} onClick={() => top.openPhase(p.id)} className="cursor-pointer text-start">
              <Card className="h-full p-3 active:bg-surface-2">
                <div className="flex items-center gap-1.5 text-[0.85rem] font-semibold">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: `var(--${COLORS[i]})` }} />
                  <span className="truncate">{p.name}</span>
                  {bad && <AlertTriangle className="ms-auto h-3.5 w-3.5 shrink-0 text-loss" aria-label="יש תקלה" />}
                </div>
                <Num className={cn("mt-1.5 block text-[1.2rem] font-bold leading-none", tone(r))}>{pct(r)}</Num>
                <div className="mt-1.5 text-[0.72rem] text-muted">
                  SPY <Num>{pct(spy)}</Num>
                </div>
                <div className="mt-0.5 text-[0.72rem] text-faint">
                  {p.n_days ? <><Num>{p.trades ?? 0}</Num> עסקאות</> : <>מתחיל ב-<Num>{dayShort(p.start || "")}</Num></>}
                </div>
              </Card>
            </button>
          );
        })}
      </div>
      {c && c.dates.length > 2 && (
        <Card className="mt-2 p-3">
          <PctLineChart dates={c.dates} series={lines} height={190} />
        </Card>
      )}
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 px-1 text-[0.8rem]">
        <button onClick={() => top.openPhase(active[0]?.id || top.phases.current)} className="cursor-pointer font-medium text-primary">
          לכל האסטרטגיות והעסקאות
        </button>
        {old.map((p) => (
          <button key={p.id} onClick={() => top.openPhase(p.id)} className="cursor-pointer text-muted">
            {p.name}
          </button>
        ))}
      </div>
    </section>
  );
}

export default function Overview({ top }: { top: TopData }) {
  const d = top.status;
  return (
    <Page>
      <div className="mx-auto max-w-2xl space-y-4">
        {d ? (
          <>
            <StateCard d={d} offline={top.offline} />
            <Waiting d={d} />
            <Today d={d} />
          </>
        ) : (
          <Card className="flex items-center gap-3 p-4 text-[0.9rem] text-muted">
            <Clock className="h-5 w-5" />
            דוח התקינות הראשון יופיע אחרי יום המסחר הבא.
          </Card>
        )}
        <Stages top={top} />
      </div>
    </Page>
  );
}
