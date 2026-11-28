import * as React from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { InfoTip, Num, SampleN } from "./bits";

/** A metric card: the number big, its name and n= small, ⓘ for the plain-words meaning. */
export function Metric({
  label,
  value,
  sub,
  info,
  n,
  valueClass,
  children,
  className,
}: {
  label: string;
  value?: React.ReactNode;
  sub?: React.ReactNode;
  info?: string;
  n?: number;
  valueClass?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("flex flex-col p-3.5 sm:p-4", className)}>
      <div className="flex items-center gap-1 text-[0.75rem] text-muted">
        <span className="truncate">{label}</span>
        {info && <InfoTip text={info} />}
        {n != null && <SampleN n={n} className="ms-auto" />}
      </div>
      {value != null && <div className={cn("mt-1.5 text-[1.35rem] font-bold leading-tight tracking-tight", valueClass)}>{value}</div>}
      {sub && <div className="mt-1 text-[0.72rem] leading-snug text-faint">{sub}</div>}
      {children}
    </Card>
  );
}

/** Win rate as a split bar: wins vs losses. */
export function WinSplit({ win, n }: { win: number | null; n: number }) {
  if (win == null || !n) return <div className="mt-2 text-sm text-faint">אין עדיין טריידים</div>;
  const wins = Math.round((win / 100) * n);
  return (
    <div className="mt-2">
      <div className="flex items-baseline justify-between">
        <span className="text-[1.35rem] font-bold text-gain">
          <Num>{Math.round(win)}%</Num>
        </span>
        <span className="text-sm font-semibold text-loss">
          <Num>{100 - Math.round(win)}%</Num>
        </span>
      </div>
      <div className="mt-1.5 flex h-2 gap-[2px] overflow-hidden rounded-full">
        <div className="rounded-full bg-gain transition-all duration-700" style={{ width: `${win}%` }} />
        <div className="flex-1 rounded-full bg-loss/80" />
      </div>
      <div className="mt-1.5 flex justify-between text-[0.7rem] text-faint">
        <span>
          <Num>{wins}</Num> ברווח
        </span>
        <span>
          <Num>{n - wins}</Num> בהפסד
        </span>
      </div>
    </div>
  );
}

/** A gauge bar of a value against a cap (margin used). */
export function CapBar({ value, cap }: { value: number; cap: number }) {
  const p = Math.min(1, cap ? value / cap : 0);
  return (
    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-2">
      <div
        className={cn("h-full rounded-full transition-all duration-700", p > 0.95 ? "bg-warn" : "bg-primary")}
        style={{ width: `${p * 100}%` }}
      />
    </div>
  );
}
