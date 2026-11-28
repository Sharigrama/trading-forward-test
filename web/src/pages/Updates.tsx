import * as React from "react";
import { Archive, CalendarRange, ChevronLeft, FileText, Newspaper, Sparkles, ThumbsDown, ThumbsUp, Zap } from "lucide-react";
import type { AppData } from "@/App";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Delta, Empty, MoneyPct, Num, Segmented, Skeleton } from "@/components/bits";
import { Page, UpdatedBar } from "@/components/layout";
import { loadFeed, loadReports, useAsync } from "@/lib/data";
import { dayFull, dayMonth, dayShort, dirText, money, rMult, weekday } from "@/lib/format";
import type { FeedItem } from "@/lib/types";
import { cn, tone } from "@/lib/utils";

function Line({ icon: Icon, cls, children }: { icon: typeof Zap; cls: string; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2 text-[0.84rem] leading-relaxed">
      <span className={cn("mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md", cls)}>
        <Icon className="h-3 w-3" />
      </span>
      <span className="min-w-0">{children}</span>
    </li>
  );
}

function headline(x: FeedItem, capital: number): string {
  void capital;
  if (!x.n) return x.kind === "weekly" ? "שבוע בלי טריידים סגורים." : "יום בלי טריידים סגורים.";
  const mood = x.pnl > 0 ? "יום ירוק" : x.pnl < 0 ? "יום אדום" : "יום מאוזן";
  const wk = x.pnl > 0 ? "שבוע ירוק" : x.pnl < 0 ? "שבוע אדום" : "שבוע מאוזן";
  return `${x.kind === "weekly" ? wk : mood}: ${x.wins} מתוך ${x.n} טריידים ברווח, ב-${x.n_strats} אסטרטגיות.`;
}

function FeedCard({ x, capital }: { x: FeedItem; capital: number }) {
  const weekly = x.kind === "weekly";
  const pctCap = (100 * x.pnl) / capital;
  return (
    <Card className={cn("overflow-hidden animate-rise", weekly && "border-primary/25")}>
      {weekly && <div className="h-1 bg-gradient-to-l from-primary to-[var(--s3)]" />}
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {weekly ? (
              <Badge variant="primary">
                <CalendarRange className="h-3 w-3" />
                סיכום שבועי
              </Badge>
            ) : (
              <Badge>
                <Zap className="h-3 w-3" />
                יום מסחר <Num>{x.day_no}</Num>
              </Badge>
            )}
            {weekly && !x.complete && <Badge variant="warn">השבוע עוד לא נגמר</Badge>}
          </div>
          <div className="shrink-0 text-left">
            <MoneyPct usd={x.pnl} p={pctCap} size="md" className="justify-end" />
            <div className="text-[0.68rem] text-faint">כל האסטרטגיות</div>
          </div>
        </div>
        <h3 className="mt-1 text-base font-bold">
          {weekly ? (
            <>
              שבוע <Num>{dayShort(x.week_start!)}</Num>–<Num>{dayShort(x.day)}</Num>
              <span className="ms-2 whitespace-nowrap text-[0.75rem] font-normal text-faint">
                <Num>{x.n_sessions}</Num> ימי מסחר
              </span>
            </>
          ) : (
            <>
              מה קרה ביום {weekday(x.day)}, {dayMonth(x.day)}
            </>
          )}
        </h3>

        <p className="mt-2 text-[0.86rem] text-muted">{headline(x, capital)}</p>

        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-surface-2/60 px-3 py-2">
            <div className="text-[0.68rem] text-faint">החשבון</div>
            <Num className={cn("text-[0.85rem] font-semibold", tone(x.acct))}>{money(x.acct)}</Num>
          </div>
          <div className="rounded-xl bg-surface-2/60 px-3 py-2">
            <div className="text-[0.68rem] text-faint">SPY</div>
            <Delta v={x.SPY} className="text-[0.85rem]" />
          </div>
          <div className="rounded-xl bg-surface-2/60 px-3 py-2">
            <div className="text-[0.68rem] text-faint">QQQ</div>
            <Delta v={x.QQQ} className="text-[0.85rem]" />
          </div>
        </div>

        {(x.best || x.worst || x.best_trade) && (
          <ul className="mt-3 space-y-1.5">
            {x.best && (
              <Line icon={ThumbsUp} cls="bg-gain-soft text-gain">
                הכי טובה: <a href={`#/s/${x.best.name}`} className="font-semibold hover:text-primary">{x.best.label}</a>{" "}
                <Num className="font-semibold text-gain">{money(x.best.pnl)}</Num>
              </Line>
            )}
            {x.worst && (
              <Line icon={ThumbsDown} cls="bg-loss-soft text-loss">
                הכי חלשה: <a href={`#/s/${x.worst.name}`} className="font-semibold hover:text-primary">{x.worst.label}</a>{" "}
                <Num className="font-semibold text-loss">{money(x.worst.pnl)}</Num>
              </Line>
            )}
            {x.best_trade && (
              <Line icon={Sparkles} cls="bg-primary-soft text-primary">
                הטרייד הבולט: <Num className="font-semibold">{x.best_trade.sym}</Num> {dirText(x.best_trade.dir)} ב-{x.best_trade.label}{" "}
                <Num className="font-semibold text-gain">{money(x.best_trade.net)}</Num>{" "}
                <Num className="text-faint">({rMult(x.best_trade.r, 1)})</Num>
              </Line>
            )}
          </ul>
        )}

        {x.report && (
          <a
            href={`#/updates/r/${x.report}`}
            className="mt-3 inline-flex items-center gap-1 text-[0.8rem] font-medium text-primary hover:underline"
          >
            <FileText className="h-3.5 w-3.5" />
            {weekly ? "לדוח השבועי המלא" : "להשוואה המלאה לבקטסט"}
            <ChevronLeft className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    </Card>
  );
}

type View = "all" | "daily" | "weekly" | "archive";

export default function Updates({ data }: { data: AppData }) {
  const { s } = data;
  const feed = useAsync(loadFeed, []);
  const reps = useAsync(loadReports, []);
  const [view, setView] = React.useState<View>("all");
  const items = (feed.data?.items || []).filter((x) => view === "all" || x.kind === view);
  return (
    <Page>
      <UpdatedBar s={s} className="mb-4" />
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Newspaper className="h-5 w-5 text-muted" />
          <h1 className="text-xl font-extrabold">עדכונים</h1>
        </div>
        <Segmented<View>
          value={view}
          onChange={setView}
          options={[
            { value: "all", label: "הכול" },
            { value: "daily", label: "יומי" },
            { value: "weekly", label: "שבועי" },
            { value: "archive", label: "ארכיון" },
          ]}
        />
      </div>

      {view === "archive" ? (
        <div className="space-y-2">
          <p className="mb-3 flex items-center gap-1.5 text-[0.8rem] text-muted">
            <Archive className="h-4 w-4" />
            כל הדוחות המלאים, כפי שהמנוע כתב אותם.
          </p>
          {reps.loading && <Skeleton className="h-40" />}
          {reps.data?.reports.map((r) => (
            <a key={r.id} href={`#/updates/r/${r.id}`} className="block">
              <Card className="flex items-center justify-between gap-2 p-3.5 transition-colors hover:border-primary/30">
                <span className="flex items-center gap-2.5">
                  <span
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-lg",
                      r.kind === "weekly" ? "bg-primary-soft text-primary" : "bg-surface-2 text-muted",
                    )}
                  >
                    {r.kind === "weekly" ? <CalendarRange className="h-4 w-4" /> : <FileText className="h-4 w-4" />}
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{r.title}</span>
                    <span className="block text-[0.75rem] text-faint">
                      {weekday(r.day)} <Num>{dayFull(r.day)}</Num>
                    </span>
                  </span>
                </span>
                <ChevronLeft className="h-4 w-4 text-faint" />
              </Card>
            </a>
          ))}
        </div>
      ) : feed.loading ? (
        <div className="space-y-3">
          <Skeleton className="h-52" />
          <Skeleton className="h-52" />
        </div>
      ) : !items.length ? (
        <Empty>עוד אין עדכונים.</Empty>
      ) : (
        <div className="space-y-3">
          {items.map((x) => (
            <FeedCard key={x.id} x={x} capital={s.cfg.capital} />
          ))}
        </div>
      )}
      <p className="mt-4 text-center text-[0.72rem] text-faint">
        המספרים לפי יום הסגירה של כל טרייד, אחרי עמלות. &quot;החשבון&quot; = השינוי בשווי חשבון הדמו.
      </p>
    </Page>
  );
}
