import * as React from "react";
import { AlertTriangle, ArrowUpDown, CalendarDays, ChevronLeft, Layers, Wallet } from "lucide-react";
import type { AppData } from "@/App";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ApproxBadge, Delta, InfoTip, KindBadge, MoneyPct, Num, SampleN, Segmented, StatusBadge } from "@/components/bits";
import { Page, UpdatedBar } from "@/components/layout";
import { PctLineChart, type SeriesDef } from "@/components/lazy";
import { FixCard } from "@/components/fixes";
import { Sparkline } from "@/components/spark";
import { addDays, dayFull, daysBetween, money, moneyPlain, pct } from "@/lib/format";
import { gloss } from "@/lib/glossary";
import { MONTH_DAYS, sampleSmall, statuses, testDays, type Status } from "@/lib/status";
import type { Row, Summary } from "@/lib/types";
import { cn, tone } from "@/lib/utils";

// ------------------------------------------------------------------ the top card: where we stand

function Hero({ s }: { s: Summary }) {
  const days = testDays(s);
  // a phase with a minimum end (phase 2: 15.1.2027) counts to it; else to a first month
  const minEnd = s.phase?.min_end;
  const total = minEnd ? daysBetween(s.start, minEnd) + 1 : MONTH_DAYS;
  const prog = Math.min(1, days / total);
  const goal = minEnd || addDays(s.start, MONTH_DAYS - 1);
  const acct = s.account;
  const gain = acct.equity != null ? acct.equity - s.cfg.capital : null;
  const tiles = [
    { k: "החשבון", v: acct.ret_pct, strong: true },
    { k: "SPY", v: s.bench.SPY ?? null },
    { k: "QQQ", v: s.bench.QQQ ?? null },
  ];
  const vsSpy = acct.ret_pct != null && s.bench.SPY != null ? acct.ret_pct - s.bench.SPY : null;
  return (
    <Card className="relative overflow-hidden animate-rise">
      <div className="pointer-events-none absolute -top-24 -left-24 h-64 w-64 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -right-16 h-64 w-64 rounded-full bg-[var(--s3)]/10 blur-3xl" />
      <div className="relative grid gap-6 p-5 sm:p-6 lg:grid-cols-[1fr_1.35fr] lg:gap-10">
        {/* the day of the test */}
        <div>
          <div className="flex items-center gap-1.5 text-[0.8rem] font-medium text-muted">
            <CalendarDays className="h-4 w-4" />
            איפה אנחנו עומדים
            <InfoTip text={gloss("day")} />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-[2.6rem] font-extrabold leading-none tracking-tight sm:text-5xl">
              יום <Num>{s.n_days}</Num>
            </span>
            <span className="text-sm text-muted">של מסחר</span>
          </div>
          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between text-[0.75rem] text-muted">
              <span>
                <Num>{days}</Num> מתוך <Num>{total}</Num> ימים {minEnd ? "עד הסיום המוקדם ביותר" : "לחודש ראשון"}
              </span>
              <span className="text-faint">
                יעד: <Num>{dayFull(goal)}</Num>
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-surface-2">
              <div
                className="h-full rounded-full bg-gradient-to-l from-primary to-[var(--s3)] transition-all duration-1000"
                style={{ width: `${prog * 100}%` }}
              />
            </div>
            <p className="mt-2 text-[0.75rem] text-faint">
              התחלה: <Num>{dayFull(s.start)}</Num> · סווינג מ-<Num>{dayFull(s.swing_start)}</Num>
            </p>
          </div>
        </div>
        {/* the account vs the indexes */}
        <div className="lg:border-s lg:border-border lg:ps-10">
          <div className="flex items-center gap-1.5 text-[0.8rem] font-medium text-muted">
            <Wallet className="h-4 w-4" />
            שווי החשבון
            <InfoTip text={gloss("equity")} />
          </div>
          <div className="mt-2 text-[2.1rem] font-extrabold leading-none tracking-tight sm:text-[2.6rem]">
            <Num>{moneyPlain(acct.equity, 2)}</Num>
          </div>
          <MoneyPct usd={gain} p={acct.ret_pct} size="md" className="mt-1.5" />
          <div className="mt-4 grid grid-cols-3 gap-2">
            {tiles.map((t) => (
              <div key={t.k} className={cn("rounded-xl border border-border px-3 py-2.5", t.strong ? "bg-primary-soft" : "bg-surface-2/60")}>
                <div className="text-[0.7rem] text-muted">{t.k}</div>
                <Delta v={t.v} className="text-[0.95rem]" />
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.75rem] text-muted">
            {vsSpy != null && (
              <span>
                מול SPY: <Num className={cn("font-semibold", tone(vsSpy))}>{pct(vsSpy)}</Num>
                <InfoTip text={gloss("bench")} className="ms-0.5 align-middle" />
              </span>
            )}
            <span className="inline-flex items-center gap-1">
              ספרי האסטרטגיות: <Num className={cn("font-semibold", tone(acct.books_net))}>{money(acct.books_net)}</Num>
              <SampleN n={acct.trades} />
              <InfoTip text={gloss("books")} />
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}

// ------------------------------------------------------------------ the alerts: trades held back for review, corrections

function Alerts({ s }: { s: Summary }) {
  const xs = s.alerts || [];
  if (!xs.length) return null;
  const open = xs.filter((a) => a.kind !== "corrected" && a.open);
  const fixed = xs.filter((a) => a.kind === "corrected");
  const num = (v: unknown) => (typeof v === "number" ? v.toFixed(2) : "–");
  return (
    <Card className={cn("animate-rise", open.length ? "border-warn/40" : "")}>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-[0.95rem]">
          <AlertTriangle className={cn("h-4 w-4", open.length ? "text-warn" : "text-muted")} />
          התראות נתונים
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1.5 text-[0.82rem]">
        {open.map((a, i) => (
          <p key={"o" + i} className="font-medium text-warn">
            מוחזק לבדיקה: {a.strategy} <span dir="ltr">{a.symbol}</span> (<Num>{dayFull(a.day)}</Num>) – מחיר מילוי רחוק ממחיר
            השוק באותו רגע. הטרייד לא נספר באף תוצאה עד שייבדק.
          </p>
        ))}
        {fixed.map((a, i) => (
          <p key={"c" + i} className="text-muted">
            תוקן: {a.strategy} <span dir="ltr">{a.symbol}</span> (<Num>{dayFull(a.day)}</Num>) – מחיר הכניסה נרשם{" "}
            <Num>{num(a.detail.entry_was)}</Num> ותוקן ל-<Num>{num(a.detail.entry)}</Num> לפי המילויים בפועל; R{" "}
            <Num>{num(a.detail.r_was)}</Num> ← <Num>{num(a.detail.r)}</Num>.
          </p>
        ))}
      </CardContent>
    </Card>
  );
}

// ------------------------------------------------------------------ the combined chart

const SLOTS = ["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8"];

function CombinedChart({ s }: { s: Summary }) {
  const top3 = React.useMemo(
    () =>
      [...s.rows]
        .filter((r) => r.n > 0)
        .sort((a, b) => b.ret_pct - a.ret_pct)
        .slice(0, 3)
        .map((r) => r.name),
    [s],
  );
  // a color follows its strategy for as long as it is on (never repainted when others toggle)
  const [picked, setPicked] = React.useState<Record<string, string>>(() => Object.fromEntries(top3.map((n, i) => [n, SLOTS[i]])));
  const [fixed, setFixed] = React.useState({ account: true, SPY: true, QQQ: true });
  const [warn, setWarn] = React.useState(false);
  const [open, setOpen] = React.useState(false);

  const toggle = (name: string) => {
    setPicked((p) => {
      if (p[name]) {
        const { [name]: _, ...rest } = p;
        void _;
        setWarn(false);
        return rest;
      }
      const free = SLOTS.find((c) => !Object.values(p).includes(c));
      if (!free) {
        setWarn(true);
        return p;
      }
      return { ...p, [name]: free };
    });
  };

  const series: SeriesDef[] = [
    ...(fixed.account ? [{ key: "account", label: "החשבון כולו", color: "foreground", values: s.curve.account, width: 2.5 }] : []),
    ...(fixed.SPY ? [{ key: "SPY", label: "SPY", color: "bench-spy", values: s.curve.SPY, dashed: true }] : []),
    ...(fixed.QQQ ? [{ key: "QQQ", label: "QQQ", color: "bench-qqq", values: s.curve.QQQ, dashed: true }] : []),
    ...s.rows.filter((r) => picked[r.name]).map((r) => ({ key: r.name, label: r.label, color: picked[r.name], values: r.curve })),
  ];

  const chip = (on: boolean, color: string | null, label: string, onClick: () => void, dashed = false, key = label) => (
    <button
      key={key}
      onClick={onClick}
      aria-pressed={on}
      className={cn(
        "inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.75rem] font-medium transition-all",
        on ? "border-border bg-surface-2 text-foreground" : "border-dashed border-border text-faint hover:text-muted",
      )}
    >
      <span
        className="inline-block h-[3px] w-3.5 rounded-full"
        style={{
          background: on && color ? `var(--${color})` : "var(--axis)",
          ...(dashed ? { maskImage: "repeating-linear-gradient(90deg,#000 0 4px,transparent 4px 6px)" } : {}),
        }}
      />
      {label}
    </button>
  );

  return (
    <Card className="animate-rise" style={{ animationDelay: "80ms" }}>
      <CardHeader>
        <div className="flex items-center gap-1.5">
          <CardTitle>כל האסטרטגיות מול המדדים</CardTitle>
          <InfoTip text={gloss("combined")} />
        </div>
        <span className="text-[0.72rem] text-faint">באחוזים, מנורמל</span>
      </CardHeader>
      <CardContent>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {chip(fixed.account, "foreground", "החשבון כולו", () => setFixed((f) => ({ ...f, account: !f.account })))}
          {chip(fixed.SPY, "bench-spy", "SPY", () => setFixed((f) => ({ ...f, SPY: !f.SPY })), true)}
          {chip(fixed.QQQ, "bench-qqq", "QQQ", () => setFixed((f) => ({ ...f, QQQ: !f.QQQ })), true)}
        </div>
        <PctLineChart dates={s.curve.dates} series={series} height={280} />
        <div className="mt-4 border-t border-border pt-3">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[0.75rem] text-muted">
              אסטרטגיות בגרף (עד <Num>8</Num>):
            </span>
            <div className="flex gap-1">
              <button
                className="cursor-pointer rounded-lg px-2 py-1 text-[0.72rem] text-primary hover:bg-primary-soft"
                onClick={() => {
                  setPicked(Object.fromEntries(top3.map((n, i) => [n, SLOTS[i]])));
                  setWarn(false);
                }}
              >
                3 המובילות
              </button>
              <button
                className="cursor-pointer rounded-lg px-2 py-1 text-[0.72rem] text-muted hover:bg-surface-2"
                onClick={() => {
                  setPicked({});
                  setWarn(false);
                }}
              >
                נקה
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {s.rows
              .filter((r) => open || picked[r.name])
              .map((r) => chip(!!picked[r.name], picked[r.name] || null, r.label, () => toggle(r.name), false, r.name))}
            <button
              onClick={() => setOpen(!open)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-[0.75rem] font-medium text-primary hover:bg-primary-soft"
              aria-expanded={open}
            >
              {open ? "סגירת הרשימה" : `+ עוד ${s.rows.length - Object.keys(picked).length} אסטרטגיות`}
            </button>
          </div>
          {warn && <p className="mt-2 text-[0.75rem] text-warn">אפשר עד 8 אסטרטגיות בבת אחת. כבה אחת כדי להוסיף אחרת.</p>}
        </div>
      </CardContent>
    </Card>
  );
}

// ------------------------------------------------------------------ one card per strategy

function StrategyCard({ r, status, i }: { r: Row; status?: Status; i: number }) {
  const none = r.n === 0;
  return (
    <a
      href={`#/s/${r.name}`}
      className="group block animate-rise rounded-[var(--radius-card)] focus-visible:outline-none"
      style={{ animationDelay: `${Math.min(i, 12) * 35 + 120}ms` }}
    >
      <Card className="flex h-full flex-col p-4 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-primary/30 group-focus-visible:ring-2 group-focus-visible:ring-ring">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="text-[0.95rem] font-bold leading-snug">{r.label}</h3>
              {status && <StatusBadge s={status} small />}
              <ApproxBadge f={r.fidelity} small />
            </div>
            <p className="mt-1 line-clamp-2 text-[0.78rem] leading-relaxed text-muted">{r.one_liner}</p>
          </div>
          <ChevronLeft className="mt-0.5 h-4 w-4 shrink-0 text-faint transition-transform group-hover:-translate-x-0.5 group-hover:text-foreground" />
        </div>
        <div className="mt-auto pt-3">
          <div className="flex items-end justify-between gap-3">
            {none ? (
              <div className="pb-1 text-[0.8rem] text-faint">עוד אין טריידים סגורים</div>
            ) : (
              <MoneyPct usd={r.pnl} p={r.ret_pct} size="md" className="shrink-0" />
            )}
            <div className="w-24 shrink-0 sm:w-28">
              <Sparkline values={r.curve} />
            </div>
          </div>
          <div className="mt-2.5 flex items-center gap-3 border-t border-border pt-2.5 text-[0.75rem] text-muted">
            <span>
              הצלחה <Num className="font-semibold text-foreground">{r.win_pct == null ? "–" : `${Math.round(r.win_pct)}%`}</Num>
            </span>
            <span>
              טריידים <Num className="font-semibold text-foreground">{r.n}</Num>
            </span>
            {r.open > 0 && (
              <span className="inline-flex items-center gap-1 text-primary">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                {r.open} פתוחות
              </span>
            )}
            <span className="ms-auto">
              <KindBadge kind={r.kind} />
            </span>
          </div>
        </div>
      </Card>
    </a>
  );
}

/** The earnings calendar: shown only when it needs attention (a backup in use, or stocks with no date). */
function EarningsNote({ s }: { s: Summary }) {
  const e = s.earnings;
  if (!e) return null;
  const now = e.mode !== "av";
  if (!now && !e.backup.length) return null;
  return (
    <Card className={cn("animate-rise", now ? "border-warn/40" : "")}>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-[0.95rem]">
          <AlertTriangle className={cn("h-4 w-4", now ? "text-warn" : "text-muted")} />
          לוח הדוחות הרבעוניים
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-1.5 text-[0.82rem]">
        {now && (
          <p className="font-medium text-warn">
            Alpha Vantage לא ענתה ב-<Num>{dayFull(e.day)}</Num>. התאריכים עכשיו מגיעים מגיבוי (
            {e.mode === "av_cache" ? "הלוח האחרון שנשמר" : "הערכה לפי הדוח של לפני שנה"}).
          </p>
        )}
        <p className="text-muted">
          ימים עם גיבוי: {e.backup.map((b) => dayFull(b.day)).join(", ")}
        </p>
      </CardContent>
    </Card>
  );
}

type Fid = "all" | "full";
type Filter = "all" | "intraday" | "swing";
type Sort = "ret" | "n" | "orig";

function readPref<T extends string>(k: string, d: T): T {
  try {
    return (localStorage.getItem(k) as T) || d;
  } catch {
    return d;
  }
}
function writePref(k: string, v: string) {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* ignore */
  }
}

export default function Home({ data }: { data: AppData }) {
  const { s, cfg } = data;
  const [filter, setFilter] = React.useState<Filter>(() => readPref("home.filter", "all"));
  const [fid, setFid] = React.useState<Fid>(() => readPref("home.fid", "all"));
  const hasFid = s.rows.some((r) => r.fidelity);
  const [sort, setSort] = React.useState<Sort>(() => readPref("home.sort", "ret"));
  const st = React.useMemo(() => (cfg.status_badges ? statuses(s.rows) : {}), [s, cfg]);
  const rows = React.useMemo(() => {
    const xs = s.rows.filter(
      (r) => (filter === "all" || r.kind === filter) && (!hasFid || fid === "all" || r.fidelity?.class === "full"),
    );
    if (sort === "ret") return [...xs].sort((a, b) => (b.n > 0 ? 1 : 0) - (a.n > 0 ? 1 : 0) || b.ret_pct - a.ret_pct);
    if (sort === "n") return [...xs].sort((a, b) => b.n - a.n);
    return xs;
  }, [s, filter, sort, fid, hasFid]);
  const sortLabel: Record<Sort, string> = { ret: "תשואה", n: "טריידים", orig: "סדר קבוע" };
  const nextSort: Record<Sort, Sort> = { ret: "n", n: "orig", orig: "ret" };

  return (
    <Page>
      <UpdatedBar s={s} className="mb-4" />
      <div className="space-y-4 sm:space-y-5">
        <Hero s={s} />
        <Alerts s={s} />
        <EarningsNote s={s} />
        <CombinedChart s={s} />
        <FixCard fixes={s.fixes} split={s.split} />
        <section>
          <div className="mb-3 mt-2 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <Layers className="h-5 w-5 text-muted" />
              האסטרטגיות
              <span className="text-sm font-normal text-faint">
                <Num>{rows.length}</Num>
              </span>
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {hasFid && (
                <div className="inline-flex items-center">
                  <Segmented<Fid>
                    value={fid}
                    onChange={(v) => {
                      setFid(v);
                      writePref("home.fid", v);
                    }}
                    options={[
                      { value: "all", label: "מלא + מקורב" },
                      { value: "full", label: "רק מלא" },
                    ]}
                  />
                  <InfoTip text={gloss("fidelity_filter")} />
                </div>
              )}
              <Segmented<Filter>
                value={filter}
                onChange={(v) => {
                  setFilter(v);
                  writePref("home.filter", v);
                }}
                options={[
                  { value: "all", label: "הכול" },
                  { value: "intraday", label: "תוך-יומי" },
                  { value: "swing", label: "סווינג" },
                ]}
              />
              <button
                onClick={() => {
                  const v = nextSort[sort];
                  setSort(v);
                  writePref("home.sort", v);
                }}
                className="inline-flex h-[2.15rem] cursor-pointer items-center gap-1 rounded-xl border border-border bg-surface px-2.5 text-[0.78rem] text-muted hover:text-foreground"
                aria-label="שינוי מיון"
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                {sortLabel[sort]}
              </button>
            </div>
          </div>
          {cfg.status_badges && (
            <div className="mb-3 flex items-start gap-2 rounded-xl border border-border bg-surface px-3 py-2 text-[0.78rem] text-muted">
              <span>תגי מצב: לפי תשואת כל אסטרטגיה מול SPY באותם ימים.</span>
              <InfoTip text={gloss("status_badge")} />
              {sampleSmall(s) && <span className="font-medium text-warn">המדגם עדיין קטן: הבדיקה עוד לא הגיעה לחודש.</span>}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {rows.map((r, i) => (
              <StrategyCard key={r.name} r={r} status={st[r.name]} i={i} />
            ))}
          </div>
        </section>
      </div>
    </Page>
  );
}
