import { AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, Info } from "lucide-react";
import type { TopData } from "@/App";
import { Num, Skeleton } from "@/components/bits";
import { Page } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { loadHealth, loadHealthIndex, useAsync } from "@/lib/data";
import { dayFull, dayShort, money, pct, weekday } from "@/lib/format";
import { silence, useMinute } from "@/lib/health";
import type { Finding } from "@/lib/types";
import { cn, tone } from "@/lib/utils";

function List({ title, xs, bad }: { title: string; xs: Finding[]; bad?: boolean }) {
  if (!xs.length) return null;
  const Icon = bad ? AlertTriangle : Info;
  return (
    <div className="mt-3">
      <div className={cn("mb-1.5 text-[0.8rem] font-semibold", bad ? "text-loss" : "text-muted")}>{title}</div>
      <ul className="space-y-2.5">
        {xs.map((x, i) => (
          <li key={i} className="flex gap-2.5">
            <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", bad ? "text-loss" : "text-faint")} />
            <div className="min-w-0">
              <div className="text-[0.9rem] font-medium leading-snug">{x.title}</div>
              <p className="text-[0.83rem] leading-relaxed text-muted">{x.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Health({ top, day }: { top: TopData; day: string | null }) {
  useMinute();
  const d = day || top.status?.date || "";
  const rep = useAsync(() => loadHealth(d), [d]);
  const idx = useAsync(() => loadHealthIndex(), []);
  const quiet = top.status && !top.offline ? silence(top.status) : null;
  const live = (top.status?.stages || []).flatMap((s) => (s.live || []).map((f) => ({ ...f, title: `${f.title} · ${s.name}` })));
  const doc = rep.data?.day === d ? rep.data : undefined;
  return (
    <Page>
      <div className="mx-auto max-w-2xl space-y-3">
        <a href="#/" className="inline-flex items-center gap-1 text-[0.85rem] text-muted">
          <ChevronRight className="h-4 w-4" />
          בית
        </a>
        {(quiet || live.length > 0) && (
          <Card className="border-loss/50 bg-loss-soft p-4 pt-1">
            <List title="עכשיו" xs={[...(quiet ? [{ code: "quiet", ...quiet }] : []), ...live]} bad />
          </Card>
        )}
        {d && (
          <h1 className="text-xl font-bold">
            דוח תקינות: יום {weekday(d)}, <Num>{dayFull(d)}</Num>
          </h1>
        )}
        {!doc && !rep.error && <Skeleton className="h-48" />}
        {rep.error && <Card className="p-4 text-[0.9rem] text-muted">אין דוח ליום הזה.</Card>}
        {doc?.stages.map((s) => (
          <Card key={s.stage} className="p-4">
            <div className="flex items-center gap-2">
              {s.status === "ok" ? <CheckCircle2 className="h-5 w-5 text-gain" /> : <AlertTriangle className="h-5 w-5 text-loss" />}
              <span className="text-[1.05rem] font-bold">{s.name}</span>
              <span className={cn("text-[0.85rem]", s.status === "ok" ? "text-gain" : "text-loss")}>{s.status === "ok" ? "תקין" : "יש תקלה"}</span>
              {s.result?.usd != null && (
                <span className={cn("ms-auto text-[0.9rem] font-semibold", tone(s.result.usd))}>
                  <Num>{money(s.result.usd)}</Num> <Num className="text-[0.75rem]">{pct(s.result.pct)}</Num>
                </span>
              )}
            </div>
            <List title="תקלה שדורשת טיפול" xs={s.faults} bad />
            <List title="מידע רגיל" xs={s.infos} />
            {!s.faults.length && !s.infos.length && <p className="mt-2 text-[0.88rem] text-muted">יום רגיל, בלי שום הערה.</p>}
          </Card>
        ))}
        {(idx.data?.days.length || 0) > 1 && (
          <section>
            <h2 className="mb-2 mt-4 text-[1rem] font-bold">ימים קודמים</h2>
            <Card className="divide-y divide-border">
              {idx.data!.days.slice(0, 40).map((x) => (
                <a key={x.day} href={`#/health/${x.day}`} className={cn("flex items-center gap-3 px-4 py-3 text-[0.9rem]", x.day === d && "bg-surface-2")}>
                  {x.status === "ok" ? <CheckCircle2 className="h-4 w-4 text-gain" /> : <AlertTriangle className="h-4 w-4 text-loss" />}
                  <span className="flex-1">
                    {weekday(x.day)} <Num>{dayShort(x.day)}</Num>
                  </span>
                  <span className="text-[0.8rem] text-muted">{x.faults === 0 ? "תקין" : x.faults === 1 ? "תקלה אחת" : `${x.faults} תקלות`}</span>
                  <ChevronLeft className="h-4 w-4 text-faint" />
                </a>
              ))}
            </Card>
          </section>
        )}
      </div>
    </Page>
  );
}
