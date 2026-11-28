import * as React from "react";
import { cn } from "@/lib/utils";

// ------------------------------------------------------------------ sparkline (plain SVG: cheap enough for 23 cards)

export function Sparkline({ values, className, height = 36 }: { values: (number | null)[]; className?: string; height?: number }) {
  const pts = values.map((v, i) => [i, v] as const).filter((p): p is readonly [number, number] => p[1] != null);
  const w = 120;
  const h = height;
  if (pts.length < 2) {
    return (
      <svg viewBox={`0 0 ${w} ${h}`} className={cn("h-9 w-full", className)} preserveAspectRatio="none" aria-hidden>
        <line x1="0" x2={w} y1={h / 2} y2={h / 2} stroke="var(--axis)" strokeDasharray="3 4" strokeWidth="1.5" />
      </svg>
    );
  }
  const ys = pts.map((p) => p[1]).concat(0);
  const lo = Math.min(...ys);
  const hi = Math.max(...ys);
  const span = hi - lo || 1;
  const n = values.length - 1 || 1;
  const X = (i: number) => (i / n) * (w - 4) + 2;
  const Y = (v: number) => h - 3 - ((v - lo) / span) * (h - 6);
  const d = pts.map((p, k) => `${k ? "L" : "M"}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join(" ");
  const last = pts[pts.length - 1][1];
  const color = last > 1e-9 ? "var(--gain)" : last < -1e-9 ? "var(--loss)" : "var(--muted)";
  const id = React.useId().replace(/:/g, "");
  const area = `${d} L${X(pts[pts.length - 1][0]).toFixed(1)},${Y(0).toFixed(1)} L${X(pts[0][0]).toFixed(1)},${Y(0).toFixed(1)} Z`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={cn("h-9 w-full overflow-visible", className)} preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={`g${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.22" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <line x1="0" x2={w} y1={Y(0)} y2={Y(0)} stroke="var(--axis)" strokeDasharray="2 3" strokeWidth="1" vectorEffect="non-scaling-stroke" />
      <path d={area} fill={`url(#g${id})`} />
      <path d={d} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={X(pts[pts.length - 1][0])} cy={Y(last)} r="2.6" fill={color} />
    </svg>
  );
}

