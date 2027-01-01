import * as React from "react";
import { Area, AreaChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { cn, tone } from "@/lib/utils";
import { dayFull, dayShort, money, pct, weekday } from "@/lib/format";
import { useThemeVars } from "@/lib/themeContext";
import { Num } from "./bits";

// ------------------------------------------------------------------ the % line chart (equity vs SPY / QQQ)

export interface SeriesDef {
  key: string;
  label: string;
  color: string; // a CSS var name without "--", e.g. "s1"
  values: (number | null)[];
  dashed?: boolean;
  width?: number;
}

function ChartTooltip({
  active,
  payload,
  label,
  series,
  unit,
}: {
  active?: boolean;
  payload?: { dataKey: string; value: number | null }[];
  label?: string;
  series: SeriesDef[];
  unit: "pct" | "usd";
}) {
  if (!active || !payload?.length || !label) return null;
  const rows = series
    .map((s) => ({ s, v: payload.find((p) => p.dataKey === s.key)?.value }))
    .filter((r) => r.v != null)
    .sort((a, b) => (b.v as number) - (a.v as number));
  return (
    <div dir="rtl" className="min-w-[11rem] rounded-xl border border-border bg-surface-2/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      <div className="mb-1.5 font-medium text-muted">
        {weekday(label)} · <Num>{dayFull(label)}</Num>
      </div>
      <div className="space-y-1">
        {rows.map(({ s, v }) => (
          <div key={s.key} className="flex items-center justify-between gap-3">
            <span className="flex min-w-0 items-center gap-1.5 text-muted">
              <span
                className="inline-block h-0.5 w-3 shrink-0 rounded"
                style={{ background: `var(--${s.color})`, opacity: s.dashed ? 0.8 : 1 }}
              />
              <span className="truncate">{s.label}</span>
            </span>
            <Num className={cn("font-semibold", tone(v))}>{unit === "pct" ? pct(v) : money(v)}</Num>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PctLineChart({
  dates,
  series,
  height = 260,
  unit = "pct",
  mark,
}: {
  dates: string[];
  series: SeriesDef[];
  height?: number;
  unit?: "pct" | "usd";
  mark?: string; // a dated fix: a vertical line at its first session
}) {
  const markAt = mark ? dates.find((d) => d >= mark) : undefined;
  const vars = useThemeVars();
  const data = React.useMemo(
    () => dates.map((d, i) => Object.fromEntries([["d", d], ...series.map((s) => [s.key, s.values[i] ?? null])])),
    [dates, series],
  );
  const fmt = (v: number) => (unit === "pct" ? `${v > 0 ? "+" : ""}${Math.round(v * 10) / 10}%` : `$${Math.round(v)}`);
  return (
    <div dir="ltr" data-noswipe style={{ height }} className="-mx-1 select-none">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: 4 }}>
          <CartesianGrid vertical={false} strokeDasharray="0" />
          <XAxis dataKey="d" tickFormatter={dayShort} tickLine={false} axisLine={false} minTickGap={18} tickMargin={8} />
          <YAxis orientation="right" tickFormatter={fmt} tickLine={false} axisLine={false} width={unit === "pct" ? 48 : 56} tickCount={5} />
          <ReferenceLine y={0} stroke={vars.axis} strokeWidth={1} />
          {markAt && <ReferenceLine x={markAt} stroke={vars.warn || vars.muted} strokeDasharray="3 3" label={{ value: "תיקון", fill: vars.muted, fontSize: 11, position: "insideTopLeft" }} />}
          <Tooltip
            cursor={{ stroke: vars.muted, strokeWidth: 1, strokeDasharray: "3 3" }}
            content={(p) => <ChartTooltip {...(p as object)} series={series} unit={unit} />}
            isAnimationActive={false}
          />
          {series.map((s) => (
            <Line
              key={s.key}
              type="monotone"
              dataKey={s.key}
              stroke={vars[s.color] || "#888"}
              strokeWidth={s.width ?? 2}
              strokeDasharray={s.dashed ? "5 4" : undefined}
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2, stroke: vars.surface }}
              connectNulls
              animationDuration={600}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DrawdownChart({ dates, values, height = 140 }: { dates: string[]; values: number[]; height?: number }) {
  const vars = useThemeVars();
  const data = dates.map((d, i) => ({ d, v: values[i] }));
  return (
    <div dir="ltr" data-noswipe style={{ height }} className="-mx-1 select-none">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 4 }}>
          <defs>
            <linearGradient id="ddg" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor={vars.loss} stopOpacity={0.05} />
              <stop offset="100%" stopColor={vars.loss} stopOpacity={0.35} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="d" tickFormatter={dayShort} tickLine={false} axisLine={false} minTickGap={18} tickMargin={8} />
          <YAxis
            orientation="right"
            tickFormatter={(v: number) => `${Math.round(v * 10) / 10}%`}
            tickLine={false}
            axisLine={false}
            width={48}
            tickCount={4}
            domain={["dataMin", 0]}
          />
          <Tooltip
            cursor={{ stroke: vars.muted, strokeWidth: 1, strokeDasharray: "3 3" }}
            content={(p) => (
              <ChartTooltip {...(p as object)} series={[{ key: "v", label: "מתחת לשיא", color: "loss", values: [] }]} unit="pct" />
            )}
            isAnimationActive={false}
          />
          <Area type="monotone" dataKey="v" stroke={vars.loss} strokeWidth={2} fill="url(#ddg)" animationDuration={600} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

