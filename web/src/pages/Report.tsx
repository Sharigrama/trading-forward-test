import { ChevronRight } from "lucide-react";
import type { AppData } from "@/App";
import { Card } from "@/components/ui/card";
import { Empty, Num, Skeleton } from "@/components/bits";
import { Page, UpdatedBar } from "@/components/layout";
import { loadReport, useAsync } from "@/lib/data";
import { dayFull, weekday } from "@/lib/format";

// One archived report. Its HTML is built by export.py from the engine's own report files (escaped there:
// only <h>, <p>, <b>, <code>, <ul>, <table> are ever produced), so it is shown as is.

export default function Report({ data, id }: { data: AppData; id: string }) {
  const st = useAsync(() => loadReport(id), [id]);
  const r = st.data;
  return (
    <Page>
      <UpdatedBar s={data.s} className="mb-3" />
      <a href="#/updates" className="mb-3 inline-flex items-center gap-1 text-[0.8rem] text-muted hover:text-foreground">
        <ChevronRight className="h-4 w-4" />
        חזרה לעדכונים
      </a>
      {st.loading && <Skeleton className="h-96" />}
      {st.error && <Empty>הדוח לא נמצא.</Empty>}
      {r && (
        <Card className="p-4 animate-fade sm:p-6">
          <div className="mb-3 text-[0.75rem] text-faint">
            {r.kind === "weekly" ? "דו״ח שבועי" : "השוואה יומית לבקטסט"} · {weekday(r.day)} <Num>{dayFull(r.day)}</Num>
          </div>
          <div className="report" dangerouslySetInnerHTML={{ __html: r.html }} />
        </Card>
      )}
    </Page>
  );
}
