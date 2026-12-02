import type { Row, Summary } from "./types";
import { daysBetween } from "./format";

// The status badges (off by default; config.json "status_badges": true turns them on).
//   מובילה      one of the 3 best returns, in profit and above SPY over the same days
//   מעל המדד    the return is above SPY's buy-and-hold over the strategy's own days
//   מתחת למדד   the return is at or below it
// No badge for a strategy with no closed trade yet.

export type Status = "leader" | "above" | "below";

export const STATUS_TEXT: Record<Status, string> = { leader: "מובילה", above: "מעל המדד", below: "מתחת למדד" };

export function statuses(rows: Row[]): Record<string, Status> {
  const out: Record<string, Status> = {};
  const traded = rows.filter((r) => r.n > 0);
  const above = (r: Row) => r.ret_pct > (r.spy_same ?? 0);
  const leaders = traded
    .filter((r) => r.ret_pct > 0 && above(r))
    .sort((a, b) => b.ret_pct - a.ret_pct)
    .slice(0, 3)
    .map((r) => r.name);
  for (const r of traded) out[r.name] = leaders.includes(r.name) ? "leader" : above(r) ? "above" : "below";
  return out;
}

export const MONTH_DAYS = 30;

/** Calendar days since the start (the start day counts as day 1) to the last session. */
export function testDays(s: Summary): number {
  return Math.max(0, daysBetween(s.start, s.last_day) + 1);      // 0 before a phase's first session
}

export function sampleSmall(s: Summary): boolean {
  return testDays(s) < MONTH_DAYS;
}
