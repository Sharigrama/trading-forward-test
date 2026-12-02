import { ScrollText } from "lucide-react";
import type { AppData } from "@/App";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/bits";
import { Page, UpdatedBar } from "@/components/layout";
import { loadRules, useAsync } from "@/lib/data";

// The phase's rules in plain Hebrew (data/<phase>/rules.json, written by export.py from the phase's own config).

export default function Rules({ data }: { data: AppData }) {
  const r = useAsync(() => loadRules(), [data.phase]);
  return (
    <Page>
      <UpdatedBar s={data.s} className="mb-4" />
      <h1 className="mb-1 flex items-center gap-2 text-xl font-bold">
        <ScrollText className="h-5 w-5 text-muted" />
        {r.data?.title ?? "חוקי השלב"}
      </h1>
      <p className="mb-4 text-sm text-muted">הכללים קבועים מראש ולא משתנים באמצע השלב. כך בודקים את האסטרטגיה עצמה.</p>
      {r.error && <p className="text-sm text-warn">החוקים של השלב הזה עוד לא פורסמו.</p>}
      {!r.data && !r.error && <Skeleton className="h-64" />}
      <div className="grid gap-3 md:grid-cols-2">
        {r.data?.sections.map((sec) => (
          <Card key={sec.title} className="animate-rise">
            <CardHeader className="pb-2">
              <CardTitle className="text-[0.95rem]">{sec.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="list-disc space-y-1.5 ps-5 text-[0.85rem] leading-relaxed text-foreground/90">
                {sec.items.map((it, i) => (
                  <li key={i}>{it}</li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </Page>
  );
}
