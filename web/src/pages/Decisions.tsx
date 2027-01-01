import * as React from "react";
import { ChevronRight } from "lucide-react";
import type { TopData } from "@/App";
import { Num } from "@/components/bits";
import { Page } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { dayShort } from "@/lib/format";
import { cn } from "@/lib/utils";

export default function Decisions({ top, id }: { top: TopData; id: string | null }) {
  const xs = top.status?.decisions || [];
  const key = (x: string) => x.replace(/\|/g, "~");
  React.useEffect(() => {
    if (id) document.getElementById("d-" + id)?.scrollIntoView({ block: "start" });
  }, [id, xs.length]);
  return (
    <Page>
      <div className="mx-auto max-w-2xl space-y-3">
        <a href="#/" className="inline-flex items-center gap-1 text-[0.85rem] text-muted">
          <ChevronRight className="h-4 w-4" />
          בית
        </a>
        <h1 className="text-xl font-bold">מחכה להחלטה שלך</h1>
        <p className="text-[0.85rem] text-muted">כדי להחליט, כותבים ל-Claude את הבחירה. עד אז הבוט ממשיך כרגיל, והפריט נשאר כאן.</p>
        {xs.length === 0 && <Card className="p-4 text-[0.9rem] text-muted">אין כרגע שום דבר שמחכה לך.</Card>}
        {xs.map((x) => (
          <Card key={x.id} id={"d-" + key(x.id)} className={cn("scroll-mt-20 p-4", id === key(x.id) && "border-primary/60")}>
            <h2 className="text-[1.02rem] font-bold leading-snug">{x.title}</h2>
            <div className="mt-0.5 text-[0.75rem] text-faint">
              מחכה מ-<Num>{dayShort(x.since)}</Num>
              {x.urgent && <span className="font-semibold text-loss"> · דחוף</span>}
            </div>
            <p className="mt-2 text-[0.9rem] leading-relaxed text-muted">{x.why}</p>
            <div className="mt-3 text-[0.8rem] font-semibold">האפשרויות</div>
            <ol className="mt-1 list-decimal space-y-1 ps-5 text-[0.88rem] leading-relaxed">
              {x.options.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ol>
            <div className="mt-3 rounded-xl bg-primary-soft px-3 py-2 text-[0.88rem] leading-relaxed">
              <b>ההמלצה: </b>
              {x.recommend}
            </div>
          </Card>
        ))}
      </div>
    </Page>
  );
}
