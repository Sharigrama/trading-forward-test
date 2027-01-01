import * as React from "react";
import { ChevronDown, Wrench } from "lucide-react";
import { Num } from "@/components/bits";
import { Card } from "@/components/ui/card";
import { dayFull, money, pct, rMult } from "@/lib/format";
import type { Agg, Fix, Split } from "@/lib/types";
import { cn, tone } from "@/lib/utils";

function Side({ title, a }: { title: string; a: Agg }) {
  return (
    <div className="rounded-xl border border-border bg-surface-2/50 p-3">
      <div className="text-[0.75rem] text-muted">{title}</div>
      {a.n === 0 ? (
        <div className="mt-1 text-[0.85rem] text-faint">אין עדיין עסקאות</div>
      ) : (
        <>
          <Num className={cn("mt-0.5 text-lg font-bold", tone(a.pnl))}>{money(a.pnl)}</Num>
          <div className="mt-0.5 text-[0.75rem] text-muted">
            <Num>{a.n}</Num> עסקאות · <Num>{pct(a.win_pct, 0, false)}</Num> הצלחה · <Num>{rMult(a.avg_r)}</Num> לעסקה
          </div>
        </>
      )}
    </div>
  );
}

/** The date of a fix, what was fixed, and the results on each side of it (by the day a trade was opened). */
export function FixCard({ fixes, split }: { fixes?: Fix[]; split?: Split | null }) {
  const [open, setOpen] = React.useState(false);
  const f = fixes?.[fixes.length - 1];
  if (!f || !split) return null;
  return (
    <Card className="p-4">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full cursor-pointer items-center gap-2 text-start">
        <Wrench className="h-4 w-4 shrink-0 text-primary" />
        <span className="flex-1 text-[0.92rem] font-semibold">
          {f.title}: מ-<Num>{dayFull(f.date)}</Num>
        </span>
        <span className="text-[0.75rem] text-muted">מה תוקן</span>
        <ChevronDown className={cn("h-4 w-4 text-muted transition-transform", open && "rotate-180")} />
      </button>
      {f.touched === false && (
        <p className="mt-2 text-[0.78rem] text-muted">הכללים של האסטרטגיה הזאת לא השתנו. ההשפעה, אם יש, היא רק בביצוע הפקודות.</p>
      )}
      {open && (
        <ul className="mt-2 list-disc space-y-1 ps-5 text-[0.82rem] leading-relaxed text-muted">
          {f.items.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      )}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Side title="לפני התיקון" a={split.before} />
        <Side title="אחרי התיקון" a={split.after} />
      </div>
    </Card>
  );
}
