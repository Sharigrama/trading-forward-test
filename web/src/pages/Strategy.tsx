import * as React from "react";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpLeft,
  ChevronLeft,
  ChevronRight,
  Clock,
  Crosshair,
  Flag,
  Globe2,
  Lightbulb,
  LogIn,
  LogOut,
  Scale,
  ShieldCheck,
  Target,
  Timer,
} from "lucide-react";
import type { AppData } from "@/App";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { ApproxBadge, Delta, Empty, InfoTip, KindBadge, MoneyPct, Num, SampleN, SectionTitle, Segmented, Skeleton, StatusBadge } from "@/components/bits";
import { Page, UpdatedBar } from "@/components/layout";
import { CountBars, DivergingBars, Heatmap } from "@/components/bars";
import { DrawdownChart, PctLineChart, type SeriesDef } from "@/components/lazy";
import { FixCard } from "@/components/fixes";
import { CapBar, Metric, WinSplit } from "@/components/metrics";
import { TradesView } from "@/components/trades";
import { loadStrategy, useAsync } from "@/lib/data";
import { dayFull, dayShort, money, moneyPlain, num, pct, price, rMult } from "@/lib/format";
import { gloss } from "@/lib/glossary";
import { go } from "@/lib/router";
import { sampleSmall, statuses } from "@/lib/status";
import type { Agg, StrategyDoc, Summary } from "@/lib/types";
import { cn, tone } from "@/lib/utils";

const TABS = [
  { k: "about", label: "מה זה" },
  { k: "perf", label: "ביצועים" },
  { k: "breakdown", label: "פילוחים" },
  { k: "trades", label: "טריידים" },
];

// ------------------------------------------------------------------ "מה זה"

function exitIcon(head: string) {
  if (head.startsWith("סטופ")) return { icon: ShieldCheck, cls: "text-loss bg-loss-soft" };
  if (head.startsWith("יעד")) return { icon: Target, cls: "text-gain bg-gain-soft" };
  if (head.startsWith("זמן")) return { icon: Timer, cls: "text-primary bg-primary-soft" };
  return { icon: LogOut, cls: "text-muted bg-surface-2" };
}

function splitHead(line: string): [string | null, string] {
  const i = line.indexOf(":");
  if (i > 0 && i < 22) return [line.slice(0, i), line.slice(i + 1).trim()];
  return [null, line];
}

function About({ doc }: { doc: StrategyDoc }) {
  const info = doc.info;
  const facts = [
    { icon: Scale, k: "כיוון", v: info.side },
    { icon: Clock, k: "טווח זמן", v: info.timeframe },
    { icon: Globe2, k: "על מה", v: info.universe },
  ];
  return (
    <div className="space-y-4">
      {!doc.info_ok && (
        <div className="flex items-start gap-2 rounded-xl border border-warn/30 bg-warn-soft px-3 py-2.5 text-[0.82rem] text-warn">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          ההגדרות של האסטרטגיה השתנו מאז שההסבר נכתב. ייתכן שחלק מהפרטים כבר לא מדויקים.
        </div>
      )}
      <Card className="relative overflow-hidden p-5">
        <div className="pointer-events-none absolute -top-16 -left-16 h-40 w-40 rounded-full bg-primary/10 blur-2xl" />
        <div className="relative flex gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Lightbulb className="h-[1.1rem] w-[1.1rem]" />
          </span>
          <div>
            <div className="text-[0.75rem] font-medium text-muted">הרעיון</div>
            <p className="mt-1 text-[0.98rem] leading-relaxed">{info.idea}</p>
          </div>
        </div>
      </Card>

      <div className="grid gap-3 sm:grid-cols-3">
        {facts.map((f) => (
          <Card key={f.k} className="p-4">
            <div className="flex items-center gap-1.5 text-[0.75rem] text-muted">
              <f.icon className="h-3.5 w-3.5" />
              {f.k}
            </div>
            <div className="mt-1 text-[0.88rem] font-medium leading-relaxed">{f.v || "–"}</div>
          </Card>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LogIn className="h-4 w-4 text-gain" />
              תנאי כניסה
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-2.5">
              {(info.entry || []).map((e, i) => (
                <li key={i} className="flex gap-2.5 text-[0.88rem] leading-relaxed">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[0.7rem] font-semibold text-muted">
                    {i + 1}
                  </span>
                  <span>{e}</span>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <LogOut className="h-4 w-4 text-loss" />
              תנאי יציאה
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2.5">
              {(info.exit || []).map((e, i) => {
                const [head, body] = splitHead(e);
                const ic = exitIcon(head || "");
                return (
                  <li key={i} className="flex gap-2.5 text-[0.88rem] leading-relaxed">
                    <span className={cn("mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg", ic.cls)}>
                      <ic.icon className="h-3.5 w-3.5" />
                    </span>
                    <span>
                      {head && <b className="font-semibold">{head}: </b>}
                      {body}
                    </span>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-primary" />
            ניהול סיכון
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {doc.risk.map((x, i) => (
              <li key={i} className="flex gap-2 text-[0.86rem] leading-relaxed text-muted">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                <span>{x}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 border-t border-border pt-3 text-[0.72rem] text-faint">
            מבוסס על הקוד שרץ בפועל. הגדרה: <Num className="font-mono text-[0.7rem]">{doc.variant}</Num>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

// ------------------------------------------------------------------ "ביצועים"

function Perf({ doc, s }: { doc: StrategyDoc; s: Summary }) {
  const st = doc.stats;
  const x = doc.extra;
  const [unit, setUnit] = React.useState<"pct" | "usd">("pct");
  const budget = s.cfg.budget;
  const toUsd = (v: (number | null)[]) => v.map((p) => (p == null ? null : (p * budget) / 100));
  const series: SeriesDef[] = [
    { key: "me", label: doc.label, color: "s1", values: unit === "pct" ? doc.curve.pct : doc.curve.pnl, width: 2.5 },
    { key: "SPY", label: "SPY", color: "bench-spy", values: unit === "pct" ? doc.curve.SPY : toUsd(doc.curve.SPY), dashed: true },
    { key: "QQQ", label: "QQQ", color: "bench-qqq", values: unit === "pct" ? doc.curve.QQQ : toUsd(doc.curve.QQQ), dashed: true },
  ];
  const n = st.n;
  const pf = st.pf_inf ? "∞" : st.pf == null ? "–" : num(st.pf, 2);
  const capLabel = `פי ${x.cap_x}`;
  const swingSlots = doc.kind === "swing" && doc.risk.some((r) => r.includes("בלי מרג'ין"));
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-1.5">
            <CardTitle>עקומת הון מול המדדים</CardTitle>
            <InfoTip text={gloss("equity_curve")} />
          </div>
          <Segmented<"pct" | "usd">
            value={unit}
            onChange={setUnit}
            options={[
              { value: "pct", label: "%" },
              { value: "usd", label: "$" },
            ]}
          />
        </CardHeader>
        <CardContent>
          <div className="mb-2 flex flex-wrap gap-3 text-[0.75rem] text-muted">
            {series.map((sr) => (
              <span key={sr.key} className="inline-flex items-center gap-1.5">
                <span className="inline-block h-[3px] w-4 rounded-full" style={{ background: `var(--${sr.color})`, opacity: sr.dashed ? 0.75 : 1 }} />
                {sr.label}
              </span>
            ))}
          </div>
          <PctLineChart dates={doc.curve.dates} series={series} height={250} unit={unit} mark={doc.split?.date} />
          {unit === "usd" && <p className="mt-1 text-[0.7rem] text-faint">SPY ו-QQQ בדולרים: אותה תשואה על התקציב של האסטרטגיה.</p>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center gap-1.5">
            <CardTitle>ירידה מהשיא</CardTitle>
            <InfoTip text={gloss("dd_curve")} />
          </div>
          <Num className={cn("text-sm font-semibold", tone(-st.max_dd))}>{money(-st.max_dd)}</Num>
        </CardHeader>
        <CardContent>
          <DrawdownChart dates={doc.curve.dates} values={doc.curve.dd_pct} />
        </CardContent>
      </Card>

      <FixCard fixes={doc.fixes} split={doc.split} />

      <div>
        <SectionTitle n={n}>מדדי מפתח</SectionTitle>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Metric label="אחוז הצלחה" info={gloss("win")} n={n} className="col-span-2 lg:col-span-1">
            <WinSplit win={st.win_pct} n={n} />
          </Metric>
          <Metric
            label="Profit factor"
            info={gloss("pf")}
            n={n}
            value={<Num className={st.pf_inf || (st.pf ?? 0) > 1 ? "text-gain" : st.pf != null ? "text-loss" : ""}>{pf}</Num>}
            sub={st.pf_inf ? "עוד אין הפסדים" : st.pf != null ? ((st.pf ?? 0) > 1 ? "הרווחים גדולים מההפסדים" : "ההפסדים גדולים מהרווחים") : null}
          />
          <Metric
            label="תוחלת לטרייד"
            info={gloss("expectancy")}
            n={n}
            value={<Num className={tone(x.expectancy)}>{money(x.expectancy)}</Num>}
            sub={
              <>
                ממוצע <Num>{rMult(st.avg_r, 2)}</Num> לטרייד
              </>
            }
          />
          <Metric
            label="R-multiple"
            info={gloss("r", { risk: money(s.cfg.risk, { signed: false }) })}
            n={n}
            value={<Num className={tone(st.total_r)}>{rMult(st.total_r, 1)}</Num>}
            sub={
              <>
                סה״כ · לפני עמלות <Num>{rMult(st.avg_r_gross, 2)}</Num> לטרייד
              </>
            }
          />
          <Metric
            label="ממוצע רווח"
            info={gloss("avg_win")}
            value={<Num className="text-gain">{money(x.avg_win)}</Num>}
            sub={
              <>
                הטוב ביותר <Num>{money(x.best)}</Num>
              </>
            }
          />
          <Metric
            label="ממוצע הפסד"
            info={gloss("avg_loss")}
            value={<Num className="text-loss">{money(x.avg_loss)}</Num>}
            sub={
              <>
                יחס רווח/הפסד <Num>{num(x.payoff, 2)}</Num>
              </>
            }
          />
          <Metric
            label="ירידה מקסימלית"
            info={gloss("max_dd")}
            value={<Num className={st.max_dd > 0 ? "text-loss" : ""}>{money(-st.max_dd)}</Num>}
            sub={
              <>
                <Num>{pct(-st.max_dd_pct, 1)}</Num> מהתקציב
              </>
            }
          />
          <Metric label="רצפים" info={gloss("streak")} n={n}>
            <div className="mt-1.5 flex items-baseline gap-3">
              <span className="text-[1.35rem] font-bold text-gain">
                <Num>{x.streaks.max_win}</Num>
              </span>
              <span className="text-faint">/</span>
              <span className="text-[1.35rem] font-bold text-loss">
                <Num>{x.streaks.max_loss}</Num>
              </span>
            </div>
            <div className="mt-1 text-[0.72rem] text-faint">
              רווח / הפסד ברצף · עכשיו:{" "}
              {x.streaks.current === 0 ? "–" : x.streaks.current > 0 ? `${x.streaks.current} ברווח` : `${-x.streaks.current} בהפסד`}
            </div>
          </Metric>
          <Metric
            label="חשיפה ממוצעת"
            info={gloss("exposure")}
            value={<Num>{`${Math.round(st.exposure * 100)}%`}</Num>}
            sub="מהתקציב, משוקלל בזמן"
          />
          <Metric
            label="מרג'ין בשימוש (שיא)"
            info={gloss("margin", { cap: String(x.cap_x) })}
            value={
              <Num>
                {num(x.max_margin_x, 2)}x
              </Num>
            }
            sub={
              swingSlots ? (
                "בלי מרג'ין (משבצות שוות)"
              ) : (
                <>
                  תקרה {capLabel} · <Num>{moneyPlain(x.max_gross)}</Num> בשיא
                </>
              )
            }
          >
            {!swingSlots && <CapBar value={x.max_margin_x} cap={x.cap_x} />}
          </Metric>
          <Metric
            label="עמלות"
            info={gloss("commissions")}
            value={<Num>{money(st.commissions, { signed: false })}</Num>}
            sub={
              <>
                החלקה <Num>{money(st.slippage, { signed: false })}</Num>
                <InfoTip text={gloss("slippage")} className="ms-0.5 inline-flex h-4 w-4 align-middle" />
              </>
            }
          />
          <Metric label="הכרעה" info={gloss("verdict")} n={n} className="col-span-2 lg:col-span-1" value={<span className="text-[1rem]">{st.verdict}</span>}>
            <div className="mt-1 text-[0.72rem] text-faint">
              <Num>{`t = ${num(st.t, 2)}`}</Num>
              {st.n_need != null && (
                <>
                  {" "}
                  · צריך כ-<Num>{st.n_need}</Num> טריידים
                </>
              )}
            </div>
          </Metric>
        </div>
        {st.n_shrunk > 0 && (
          <p className="mt-3 text-[0.75rem] text-faint">
            <Num>{st.n_shrunk}</Num> טריידים הוקטנו כדי להיכנס לתקרת המרג'ין, ועוד <Num>{st.n_cap_missed}</Num> סיגנלים לא נכנסו בגלל
            התקרה.
            <InfoTip text={gloss("shrunk")} className="ms-0.5 align-middle" />
          </p>
        )}
      </div>

      {doc.open.length > 0 && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-1.5">
              <CardTitle>פוזיציות פתוחות</CardTitle>
              <SampleN n={doc.open.length} />
              <InfoTip text={gloss("open")} />
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {doc.open.map((p, i) => (
              <div key={i} className="flex items-center justify-between rounded-xl bg-surface-2/60 px-3 py-2.5 text-[0.82rem]">
                <span className="flex items-center gap-2">
                  <b>
                    <Num>{p.sym}</Num>
                  </b>
                  <Badge variant={p.dir > 0 ? "gain" : "loss"}>{p.dir > 0 ? "לונג" : "שורט"}</Badge>
                  <span className="text-faint">
                    <Num>{p.qty}</Num> @ <Num>{price(p.px_in)}</Num> · מ-<Num>{dayShort(p.d)}</Num>
                  </span>
                </span>
                <Num className={cn("font-semibold", tone(p.unreal))}>{money(p.unreal)}</Num>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// ------------------------------------------------------------------ "פילוחים"

function SideCard({ title, a, icon: Icon, cls }: { title: string; a?: Agg; icon: typeof ArrowUpLeft; cls: string }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1.5 text-sm font-semibold">
          <span className={cn("flex h-6 w-6 items-center justify-center rounded-lg", cls)}>
            <Icon className="h-3.5 w-3.5" />
          </span>
          {title}
        </span>
        <SampleN n={a?.n ?? 0} />
      </div>
      {a && a.n ? (
        <>
          <Num className={cn("mt-2 block text-xl font-bold", tone(a.pnl))}>{money(a.pnl)}</Num>
          <div className="mt-1 flex gap-3 text-[0.72rem] text-muted">
            <span>
              הצלחה <Num className="text-foreground">{`${Math.round(a.win_pct ?? 0)}%`}</Num>
            </span>
            <span>
              ממוצע <Num className="text-foreground">{rMult(a.avg_r)}</Num>
            </span>
          </div>
        </>
      ) : (
        <div className="mt-2 text-sm text-faint">אין טריידים</div>
      )}
    </Card>
  );
}

const R_LABELS = ["<−1.5", "−1.5…−1", "−1…−0.5", "−0.5…0", "0…0.5", "0.5…1", "1…2", ">2"];

function aggRows(xs: Agg[]) {
  return xs.map((a) => ({
    label: a.label,
    value: a.pnl,
    n: a.n,
    sub: a.n ? <Num>{`${Math.round(a.win_pct ?? 0)}%`}</Num> : null,
  }));
}

function Breakdown({ doc }: { doc: StrategyDoc }) {
  const [allSyms, setAllSyms] = React.useState(false);
  if (!doc.stats.n) return <Empty>הפילוחים יופיעו אחרי הטרייד הסגור הראשון.</Empty>;
  const syms = allSyms ? doc.symbols : doc.symbols.slice(0, 8);
  const hist = doc.r_hist.map((h, i) => ({ label: R_LABELS[i] ?? h.label, n: h.n, tone: (i < 4 ? "loss" : "gain") as "gain" | "loss" }));
  return (
    <div className="space-y-4">
      <div>
        <SectionTitle info={gloss("long_short")}>לונג מול שורט</SectionTitle>
        <div className="grid grid-cols-2 gap-3">
          <SideCard title="לונג" a={doc.sides.long} icon={ArrowUpLeft} cls="bg-gain-soft text-gain" />
          <SideCard title="שורט" a={doc.sides.short} icon={ArrowDownRight} cls="bg-loss-soft text-loss" />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardContent className="pt-4 sm:pt-5">
            <SectionTitle info={gloss("weekday")}>יום בשבוע</SectionTitle>
            <DivergingBars rows={aggRows(doc.weekdays.map((w) => ({ ...w, label: `יום ${w.label}` })))} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 sm:pt-5">
            <SectionTitle info={gloss("hold")}>משך החזקה</SectionTitle>
            <DivergingBars rows={aggRows(doc.holds)} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 sm:pt-5">
            <SectionTitle
              info={gloss("symbol")}
              n={doc.symbols.length}
              right={
                doc.symbols.length > 8 && (
                  <button className="cursor-pointer text-[0.75rem] text-primary" onClick={() => setAllSyms(!allSyms)}>
                    {allSyms ? "פחות" : `כל ${doc.symbols.length}`}
                  </button>
                )
              }
            >
              לפי מניה
            </SectionTitle>
            <DivergingBars rows={aggRows(syms.map((x) => ({ ...x, label: x.label })))} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4 sm:pt-5">
            <SectionTitle info={gloss("heatmap")}>תשואה יומית</SectionTitle>
            <Heatmap days={doc.daily} />
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardContent className="pt-4 sm:pt-5">
            <SectionTitle info={gloss("r_hist")} n={doc.stats.n}>
              התפלגות R
            </SectionTitle>
            <CountBars rows={hist} />
            <div className="mt-1.5 flex gap-1.5 text-[0.62rem] leading-tight text-faint tnum sm:text-[0.7rem]" dir="ltr">
              {hist.map((h) => (
                <span key={h.label} className="min-w-0 flex-1 text-center">
                  {h.label}
                </span>
              ))}
            </div>
            <p className="mt-2 text-center text-[0.7rem] text-faint">R של כל טרייד: אדום = הפסד, ירוק = רווח</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ the page

function MiniStat({ label, info, children }: { label: string; info: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-xl bg-surface-2/60 px-2 py-2 sm:bg-transparent sm:p-0">
      <div className="flex items-center justify-between gap-0.5 text-[0.68rem] text-muted sm:justify-start">
        <span className="whitespace-nowrap">{label}</span>
        <InfoTip text={info} className="-me-1 h-4 w-4 [&_svg]:h-3 [&_svg]:w-3" />
      </div>
      <div className="mt-0.5">{children}</div>
    </div>
  );
}

export default function StrategyPage({ data, name, tab }: { data: AppData; name: string; tab: string }) {
  const { s, cfg } = data;
  const st = useAsync(() => loadStrategy(name), [name]);
  const idx = s.rows.findIndex((r) => r.name === name);
  const row = s.rows[idx];
  const prev = s.rows[(idx - 1 + s.rows.length) % s.rows.length];
  const next = s.rows[(idx + 1) % s.rows.length];
  const status = cfg.status_badges ? statuses(s.rows)[name] : undefined;
  const [anim, setAnim] = React.useState<"" | "slide-from-left" | "slide-from-right">("");
  const touch = React.useRef<{ x: number; y: number; ok: boolean } | null>(null);
  const curTab = TABS.some((t) => t.k === tab) ? tab : "about";

  const goTo = (n: string, dirn: "next" | "prev") => {
    setAnim(dirn === "next" ? "slide-from-left" : "slide-from-right");
    go(`/s/${n}/${curTab}`, true);
  };

  // swipe between strategies (RTL: the next one comes from the left, so the finger moves left-to-right)
  const onStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    const el = e.target as HTMLElement;
    touch.current = { x: t.clientX, y: t.clientY, ok: !el.closest("[data-noswipe],input,button,.overflow-x-auto") };
  };
  const onEnd = (e: React.TouchEvent) => {
    const a = touch.current;
    touch.current = null;
    if (!a?.ok) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - a.x;
    const dy = t.clientY - a.y;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.8) goTo(dx > 0 ? next.name : prev.name, dx > 0 ? "next" : "prev");
  };

  if (!row) {
    return (
      <Page>
        <Empty>
          לא מצאתי את האסטרטגיה. <a href="#/phase" className="text-primary">חזרה לכל האסטרטגיות</a>
        </Empty>
      </Page>
    );
  }
  const doc = st.data && st.data.name === name ? st.data : null;
  const small = sampleSmall(s);

  return (
    <Page>
      <UpdatedBar s={s} className="mb-3" />
      {/* strategy switcher */}
      <div className="mb-3 flex items-center justify-between gap-2">
        <a href="#/phase" className="inline-flex items-center gap-1 text-[0.8rem] text-muted hover:text-foreground">
          <ChevronRight className="h-4 w-4" />
          כל האסטרטגיות
        </a>
        <div className="flex items-center gap-1">
          <button
            onClick={() => goTo(prev.name, "prev")}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-muted hover:text-foreground"
            aria-label={`הקודמת: ${prev.label}`}
            title={prev.label}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <span className="min-w-[3.2rem] text-center text-[0.75rem] text-faint">
            <Num>
              {idx + 1} / {s.rows.length}
            </Num>
          </span>
          <button
            onClick={() => goTo(next.name, "next")}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-muted hover:text-foreground"
            aria-label={`הבאה: ${next.label}`}
            title={next.label}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div key={name} className={anim || "animate-fade"} onTouchStart={onStart} onTouchEnd={onEnd}>
        {/* header */}
        <Card className="relative mb-4 overflow-hidden p-5">
          <div className="pointer-events-none absolute -top-20 -left-20 h-52 w-52 rounded-full bg-primary/10 blur-3xl" />
          <div className="relative">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">{row.label}</h1>
              <KindBadge kind={row.kind} />
              <ApproxBadge f={row.fidelity} />
              {status && <StatusBadge s={status} />}
            </div>
            <p className="mt-1.5 text-[0.88rem] leading-relaxed text-muted">{row.one_liner}</p>
            {status && small && <p className="mt-1 text-[0.72rem] text-warn">המדגם עדיין קטן: הבדיקה עוד לא הגיעה לחודש.</p>}
            <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
              <div>
                <div className="flex items-center gap-1 text-[0.72rem] text-muted">
                  תשואה
                  <InfoTip text={gloss("ret", { budget: moneyPlain(s.cfg.budget) })} />
                </div>
                <MoneyPct usd={row.pnl} p={row.ret_pct} size="lg" />
              </div>
              <div className="grid w-full grid-cols-4 gap-1.5 sm:w-auto sm:gap-6">
                <MiniStat label="SPY" info={gloss("bench")}>
                  <Delta v={row.spy_same} className="text-[0.95rem]" />
                </MiniStat>
                <MiniStat label="QQQ" info={gloss("bench")}>
                  <Delta v={row.qqq_same} className="text-[0.95rem]" />
                </MiniStat>
                <MiniStat label="הצלחה" info={gloss("win")}>
                  <Num className="text-[0.95rem] font-bold">{row.win_pct == null ? "–" : `${Math.round(row.win_pct)}%`}</Num>
                </MiniStat>
                <MiniStat label="טריידים" info={gloss("n")}>
                  <Num className="text-[0.95rem] font-bold">{row.n}</Num>
                </MiniStat>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[0.72rem] text-faint">
              <span>
                <Crosshair className="me-1 inline h-3 w-3" />
                מאז <Num>{dayFull(row.start)}</Num> · <Num>{row.n_days}</Num> ימי מסחר
              </span>
              <span>
                <Flag className="me-1 inline h-3 w-3" />
                {row.verdict}
              </span>
            </div>
          </div>
        </Card>

        <Tabs value={curTab} onValueChange={(v) => go(`/s/${name}/${v}`, true)} dir="rtl">
          <TabsList data-noswipe className="sticky top-[3.6rem] z-30 shadow-sm sm:top-[4.1rem]">
            {TABS.map((t) => (
              <TabsTrigger key={t.k} value={t.k}>
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {!doc ? (
            <div className="mt-4 space-y-3">
              <Skeleton className="h-28" />
              <Skeleton className="h-56" />
            </div>
          ) : (
            <>
              <TabsContent value="about">
                <About doc={doc} />
              </TabsContent>
              <TabsContent value="perf">
                <Perf doc={doc} s={s} />
              </TabsContent>
              <TabsContent value="breakdown">
                <Breakdown doc={doc} />
              </TabsContent>
              <TabsContent value="trades">
                <TradesView trades={doc.trades} swing={doc.kind === "swing"} />
              </TabsContent>
            </>
          )}
        </Tabs>
        <p className="mt-6 text-center text-[0.72rem] text-faint md:hidden">החלק ימינה או שמאלה למעבר בין אסטרטגיות</p>
      </div>
    </Page>
  );
}
