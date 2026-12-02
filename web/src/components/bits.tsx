import * as React from "react";
import { Info, Sparkles, TrendingDown, TrendingUp } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { cn, tone } from "@/lib/utils";
import { money, pct } from "@/lib/format";
import { gloss } from "@/lib/glossary";
import type { Fidelity } from "@/lib/types";
import type { Status } from "@/lib/status";
import { STATUS_TEXT } from "@/lib/status";

/** A number that keeps its own left-to-right order inside Hebrew text. */
export function Num({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <bdi dir="ltr" className={cn("tnum", className)}>
      {children}
    </bdi>
  );
}

/** ⓘ: a tap (mobile) or click opens a short plain-words explanation. */
export function InfoTip({ text, className }: { text: string; className?: string }) {
  if (!text) return null;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="הסבר"
          onClick={(e) => e.stopPropagation()}
          className={cn(
            "inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full text-faint transition-colors hover:bg-surface-2 hover:text-foreground",
            className,
          )}
        >
          <Info className="h-3.5 w-3.5" strokeWidth={2.2} />
        </button>
      </PopoverTrigger>
      <PopoverContent onClick={(e) => e.stopPropagation()}>{text}</PopoverContent>
    </Popover>
  );
}

/** n=26 */
export function SampleN({ n, className }: { n: number | null | undefined; className?: string }) {
  return (
    <span className={cn("text-[0.7rem] text-faint", className)}>
      <Num>n={n ?? 0}</Num>
    </span>
  );
}

/** +$123.45 and +2.84% together, colored by the sign. */
export function MoneyPct({
  usd,
  p,
  size = "md",
  className,
}: {
  usd: number | null | undefined;
  p: number | null | undefined;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
}) {
  const big = { sm: "text-sm", md: "text-lg", lg: "text-2xl", xl: "text-[2.1rem] sm:text-[2.5rem]" }[size];
  const small = { sm: "text-[0.72rem]", md: "text-xs", lg: "text-sm", xl: "text-base" }[size];
  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-2 gap-y-0.5", className)}>
      <Num className={cn("font-bold tracking-tight", big, tone(usd))}>{money(usd)}</Num>
      <Num className={cn("font-medium", small, tone(p))}>{pct(p)}</Num>
    </div>
  );
}

export function Delta({ v, digits = 2, className }: { v: number | null | undefined; digits?: number; className?: string }) {
  const Icon = v != null && v < 0 ? TrendingDown : TrendingUp;
  return (
    <span className={cn("inline-flex items-center gap-1 font-semibold", tone(v), className)}>
      {v != null && Math.abs(v) > 1e-9 && <Icon className="h-3.5 w-3.5" />}
      <Num>{pct(v, digits)}</Num>
    </span>
  );
}

export function StatusBadge({ s, small }: { s: Status | undefined; small?: boolean }) {
  if (!s) return null;
  const v = s === "leader" ? "primary" : s === "above" ? "gain" : "loss";
  return (
    <Badge variant={v} className={small ? "px-1.5 text-[0.65rem]" : undefined}>
      {s === "leader" && <Sparkles className="h-3 w-3" />}
      {STATUS_TEXT[s]}
    </Badge>
  );
}

export function KindBadge({ kind }: { kind: "intraday" | "swing" }) {
  return <Badge variant="outline">{kind === "swing" ? "סווינג" : "תוך-יומי"}</Badge>;
}

/** "מקורב" with its ⓘ: shown only on strategies whose signals rest on partial volume. */
export function ApproxBadge({ f, small }: { f: Fidelity | null | undefined; small?: boolean }) {
  const [open, setOpen] = React.useState(false);
  if (!f || f.class !== "approx") return null;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="מקורב: הסבר"
          onClick={(e) => {
            // the badge sits inside a card that is a link: a tap opens the explanation, not the strategy
            e.preventDefault();
            e.stopPropagation();
            setOpen((o) => !o);
          }}
          className="inline-flex cursor-pointer items-center rounded-full"
        >
          <Badge variant="warn" className={small ? "px-1.5 text-[0.65rem]" : undefined}>
            מקורב
            <Info className="h-3 w-3" strokeWidth={2.2} />
          </Badge>
        </button>
      </PopoverTrigger>
      <PopoverContent onClick={(e) => e.stopPropagation()}>
        <p>{gloss("approx")}</p>
        <p className="mt-2 text-muted">{f.why}</p>
      </PopoverContent>
    </Popover>
  );
}

export function SectionTitle({ children, info, n, right }: { children: React.ReactNode; info?: string; n?: number; right?: React.ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-1.5">
        <h2 className="truncate text-base font-semibold">{children}</h2>
        {n != null && <SampleN n={n} />}
        {info && <InfoTip text={info} />}
      </div>
      {right}
    </div>
  );
}

export function Empty({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-2xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted", className)}>{children}</div>
  );
}

export function Skeleton({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return <div className={cn("animate-pulse rounded-2xl bg-surface-2", className)} style={style} />;
}

/** A segmented control (pills). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { value: T; label: React.ReactNode }[];
  className?: string;
}) {
  return (
    <div className={cn("inline-flex rounded-xl border border-border bg-surface p-0.5", className)} role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "cursor-pointer whitespace-nowrap rounded-[0.6rem] px-3 py-1.5 text-[0.8rem] font-medium transition-all",
            value === o.value ? "bg-surface-2 text-foreground shadow-sm" : "text-muted hover:text-foreground",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
