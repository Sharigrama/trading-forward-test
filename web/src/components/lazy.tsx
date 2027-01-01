import * as React from "react";
import type { SeriesDef } from "./charts";
import { Skeleton } from "./bits";

// The chart library is the heaviest part of the site: it loads after the numbers are on screen.
const Charts = () => import("./charts");
const PctLine = React.lazy(() => Charts().then((m) => ({ default: m.PctLineChart })));
const Drawdown = React.lazy(() => Charts().then((m) => ({ default: m.DrawdownChart })));

export type { SeriesDef };

export function PctLineChart(p: { dates: string[]; series: SeriesDef[]; height?: number; unit?: "pct" | "usd"; mark?: string }) {
  return (
    <React.Suspense fallback={<Skeleton className="w-full" style={{ height: p.height ?? 260 } as React.CSSProperties} />}>
      <PctLine {...p} />
    </React.Suspense>
  );
}

export function DrawdownChart(p: { dates: string[]; values: number[]; height?: number }) {
  return (
    <React.Suspense fallback={<Skeleton className="w-full" style={{ height: p.height ?? 140 } as React.CSSProperties} />}>
      <Drawdown {...p} />
    </React.Suspense>
  );
}
