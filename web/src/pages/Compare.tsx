import * as React from "react";
import { Check, GitCompareArrows, Plus, Trophy, X } from "lucide-react";
import type { AppData } from "@/App";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ApproxBadge, Empty, InfoTip, KindBadge, Num } from "@/components/bits";
import { Page, UpdatedBar } from "@/components/layout";
import { PctLineChart, type SeriesDef } from "@/components/lazy";
import { useStrategies } from "@/lib/data";
import { money, moneyPlain, num, pct, rMult } from "@/lib/format";
import { gloss } from "@/lib/glossary";
import { go } from "@/lib/router";
import type { Row, StrategyDoc } from "@/lib/types";
import { cn, tone } from "@/lib/utils";

const COLORS = ["s1", "s2", "s3"];
const MAX = 3;

interface MetricDef {
  k: string;
  label: string;
  info?: string;
  get: (r: Row, d?: StrategyDoc) => number | null;
  fmt: (v: number | null, r: Row, d?: StrategyDoc) => string;
  better: "high" | "low" | null;
  colored?: boolean;
}

const METRICS: MetricDef[] = [
  { k: "ret", label: "תשואה", info: "ret", get: (r) => r.ret_pct, fmt: (v) => pct(v), better: "high", colored: true },
  { k: "pnl", label: "רווח נטו", info: "pnl", get: (r) => r.pnl, fmt: (v) => money(v), better: "high", colored: true },
  { k: "vs", label: "מול SPY באותם ימים", info: "bench", get: (r) => (r.n ? r.ret_pct - (r.spy_same ?? 0) : null), fmt: (v) => pct(v), better: "high", colored: true },
  { k: "n", label: "טריידים", info: "n", get: (r) => r.n, fmt: (v) => String(v ?? 0), better: null },
  { k: "win", label: "אחוז הצלחה", info: "win", get: (r) => r.win_pct, fmt: (v) => (v == null ? "–" : `${Math.round(v)}%`), better: "high" },
  { k: "pf", label: "Profit factor", info: "pf", get: (r) => (r.pf_inf ? 999 : r.pf), fmt: (v, r) => (r.pf_inf ? "∞" : num(v, 2)), better: "high" },
  { k: "avg_r", label: "R ממוצע לטרייד", info: "r", get: (r) => r.avg_r, fmt: (v) => rMult(v, 2), better: "high", colored: true },
  { k: "exp", label: "תוחלת לטרייד", info: "expectancy", get: (_r, d) => d?.extra.expectancy ?? null, fmt: (v) => money(v), better: "high", colored: true },
  { k: "avg_win", label: "ממוצע רווח", info: "avg_win", get: (_r, d) => d?.extra.avg_win ?? null, fmt: (v) => money(v), better: "high" },
  { k: "avg_loss", label: "ממוצע הפסד", info: "avg_loss", get: (_r, d) => d?.extra.avg_loss ?? null, fmt: (v) => money(v), better: "high" },
  { k: "dd", label: "ירידה מקסימלית", info: "max_dd", get: (r) => (r.n ? -r.max_dd : null), fmt: (v) => money(v), better: "high" },
  { k: "streak", label: "רצף הפסדים הארוך", info: "streak", get: (_r, d) => d?.extra.streaks.max_loss ?? null, fmt: (v) => String(v ?? "–"), better: "low" },
  { k: "expo", label: "חשיפה ממוצעת", info: "exposure", get: (_r, d) => (d ? d.stats.exposure * 100 : null), fmt: (v) => (v == null ? "–" : `${Math.round(v)}%`), better: null },
];

export default function Compare({ data, picks }: { data: AppData; picks: string[] }) {
  const { s } = data;
  const valid = picks.filter((p) => s.rows.some((r) => r.name === p)).slice(0, MAX);
  const defaults = React.useMemo(
    () =>
      [...s.rows]
        .filter((r) => r.n > 0)
        .sort((a, b) => b.ret_pct - a.ret_pct)
        .slice(0, 2)
        .map((r) => r.name),
    [s],
  );
  const sel = valid.length ? valid : defaults;
  const docs = useStrategies(sel);
  const rows = sel.map((n) => s.rows.find((r) => r.name === n)!);
  const [picker, setPicker] = React.useState(false);

  const set = (xs: string[]) => go(`/compare?s=${xs.join(",")}`, true);
  const toggle = (n: string) => {
    if (sel.includes(n)) set(sel.filter((x) => x !== n));
    else if (sel.length < MAX) set([...sel, n]);
  };

  const series: SeriesDef[] = [
    ...rows.map((r, i) => ({ key: r.name, label: r.label, color: COLORS[i], values: r.curve, width: 2.5 })),
    { key: "SPY", label: "SPY", color: "bench-spy", values: s.curve.SPY, dashed: true },
    { key: "QQQ", label: "QQQ", color: "bench-qqq", values: s.curve.QQQ, dashed: true },
  ];

  return (
    <Page>
      <UpdatedBar s={s} className="mb-4" />
      <div className="mb-4 flex items-center gap-2">
        <GitCompareArrows className="h-5 w-5 text-muted" />
        <h1 className="text-xl font-extrabold">השוואה</h1>
        <span className="text-sm text-faint">בחר 2–3 אסטרטגיות</span>
      </div>

      {/* the picks */}
      <div className="mb-4 grid gap-2 sm:grid-cols-3">
        {rows.map((r, i) => (
          <Card key={r.name} className="flex items-center gap-3 p-3 animate-rise">
            <span className="h-9 w-1.5 shrink-0 rounded-full" style={{ background: `var(--${COLORS[i]})` }} />
            <a href={`#/s/${r.name}`} className="min-w-0 flex-1">
              <div className="truncate text-sm font-bold">{r.label}</div>
              <div className="mt-0.5 flex items-center gap-2 text-[0.75rem]">
                <Num className={cn("font-semibold", tone(r.pnl))}>{money(r.pnl)}</Num>
                <Num className={tone(r.ret_pct)}>{pct(r.ret_pct)}</Num>
              </div>
            </a>
            <button
              onClick={() => toggle(r.name)}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-faint hover:bg-surface-2 hover:text-foreground"
              aria-label={`הסרת ${r.label}`}
            >
              <X className="h-4 w-4" />
            </button>
          </Card>
        ))}
        {rows.length < MAX && (
          <button
            onClick={() => setPicker(true)}
            className="flex min-h-[4.1rem] cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-card)] border border-dashed border-border text-sm text-muted transition-colors hover:border-primary/40 hover:text-primary"
          >
            <Plus className="h-4 w-4" />
            הוספת אסטרטגיה
          </button>
        )}
      </div>

      {(picker || rows.length < 2) && (
        <Card className="mb-4 animate-fade">
          <CardHeader>
            <CardTitle>בחירת אסטרטגיות</CardTitle>
            <button onClick={() => setPicker(false)} className="cursor-pointer text-[0.8rem] text-primary">
              סיום
            </button>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-1.5">
            {s.rows.map((r) => {
              const on = sel.includes(r.name);
              const full = !on && sel.length >= MAX;
              return (
                <button
                  key={r.name}
                  disabled={full}
                  onClick={() => toggle(r.name)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1 text-[0.78rem] transition-all disabled:cursor-not-allowed disabled:opacity-40",
                    on ? "border-primary/40 bg-primary-soft text-primary" : "border-border text-muted hover:text-foreground",
                  )}
                >
                  {on && <Check className="h-3 w-3" />}
                  {r.label}
                </button>
              );
            })}
          </CardContent>
        </Card>
      )}

      {rows.length < 1 ? (
        <Empty>בחר לפחות שתי אסטרטגיות כדי להשוות.</Empty>
      ) : (
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-1.5">
                <CardTitle>עקומות הון</CardTitle>
                <InfoTip text={gloss("combined")} />
              </div>
              <span className="text-[0.72rem] text-faint">באחוזים מהתקציב</span>
            </CardHeader>
            <CardContent>
              <div className="mb-2 flex flex-wrap gap-3 text-[0.75rem] text-muted">
                {series.map((sr) => (
                  <span key={sr.key} className="inline-flex items-center gap-1.5">
                    <span className="inline-block h-[3px] w-4 rounded-full" style={{ background: `var(--${sr.color})` }} />
                    {sr.label}
                  </span>
                ))}
              </div>
              <PctLineChart dates={s.curve.dates} series={series} height={270} />
            </CardContent>
          </Card>

          {/* mobile: one block per metric, the strategies side by side under it */}
          <Card className="divide-y divide-border md:hidden">
            {METRICS.map((m) => {
              const vals = rows.map((r) => m.get(r, docs[r.name]));
              const real = vals.filter((v): v is number => v != null);
              const best =
                m.better && real.length > 1 && rows.every((r) => r.n > 0) ? (m.better === "high" ? Math.max(...real) : Math.min(...real)) : null;
              return (
                <div key={m.k} className="px-3.5 py-2.5">
                  <div className="mb-1.5 flex items-center gap-1 text-[0.75rem] text-muted">
                    {m.label}
                    {m.info && <InfoTip text={gloss(m.info, { budget: moneyPlain(s.cfg.budget), risk: money(s.cfg.risk, { signed: false }) })} />}
                  </div>
                  <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${rows.length}, minmax(0, 1fr))` }}>
                    {rows.map((r, i) => {
                      const v = vals[i];
                      const win = best != null && v === best && real.filter((x) => x === best).length === 1;
                      return (
                        <span key={r.name} className={cn("flex min-w-0 items-center gap-1.5 text-[0.88rem] font-semibold", m.colored ? tone(v) : "")}>
                          <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: `var(--${COLORS[i]})` }} />
                          <Num className="truncate">{m.fmt(v, r, docs[r.name])}</Num>
                          {win && <Trophy className="h-3 w-3 shrink-0 text-warn" aria-label="הכי טוב" />}
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </Card>

          <Card className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-[0.84rem]">
                <thead>
                  <tr className="border-b border-border bg-surface-2 text-[0.75rem]">
                    <th className="sticky right-0 z-10 bg-surface-2 px-3 py-3 text-start font-medium text-muted">מדד</th>
                    {rows.map((r, i) => (
                      <th key={r.name} className="min-w-[7.5rem] px-3 py-3 text-start font-semibold">
                        <span className="flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: `var(--${COLORS[i]})` }} />
                          <span className="truncate">{r.label}</span>
                        </span>
                        <span className="mt-1 block">
                          <KindBadge kind={r.kind} />
                          <ApproxBadge f={r.fidelity} small />
                        </span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {METRICS.map((m) => {
                    const vals = rows.map((r) => m.get(r, docs[r.name]));
                    const real = vals.filter((v): v is number => v != null);
                    const best =
                      m.better && real.length > 1 && rows.every((r) => r.n > 0)
                        ? m.better === "high"
                          ? Math.max(...real)
                          : Math.min(...real)
                        : null;
                    return (
                      <tr key={m.k} className="border-b border-border last:border-0">
                        <td className="sticky right-0 z-10 bg-surface px-3 py-2.5 text-muted">
                          <span className="flex items-center gap-1 whitespace-nowrap">
                            {m.label}
                            {m.info && <InfoTip text={gloss(m.info, { budget: moneyPlain(s.cfg.budget), risk: money(s.cfg.risk, { signed: false }) })} />}
                          </span>
                        </td>
                        {rows.map((r, i) => {
                          const v = vals[i];
                          const win = best != null && v === best && real.filter((x) => x === best).length === 1;
                          return (
                            <td key={r.name} className="px-3 py-2.5">
                              <span className={cn("inline-flex items-center gap-1 font-semibold", m.colored ? tone(v) : "")}>
                                <Num>{m.fmt(v, r, docs[r.name])}</Num>
                                {win && <Trophy className="h-3.5 w-3.5 text-warn" aria-label="הכי טוב" />}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
          <p className="text-[0.72rem] text-faint">
            <Trophy className="me-1 inline h-3 w-3 text-warn" />
            הטוב ביותר בכל שורה. אסטרטגיות סווינג התחילו ב-21.11, ולכן התקופות לא זהות. ככה גם &quot;מול SPY&quot; מחושב לכל אחת לפי הימים שלה.
          </p>
        </div>
      )}
    </Page>
  );
}
