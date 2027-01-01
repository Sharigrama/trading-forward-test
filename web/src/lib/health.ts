import * as React from "react";
import type { StatusDoc } from "./types";

// The state of the bot as the phone judges it: the file's own status, and the clock against the coming sessions in it.
// A bot (or a computer) that died cannot write "I am dead": its silence after the due time is the fault.

export interface Verdict {
  ok: boolean;
  title: string;
  faults: { title: string; text: string; stage?: string }[];
}

const MIN = 60000;
const dayText = (iso: string) => iso.split("-").reverse().map(Number).join(".");

export function silence(d: StatusDoc, now = Date.now()): { title: string; text: string } | null {
  const due = d.sessions.filter((s) => Date.parse(s.due_utc) + 15 * MIN < now);
  const last = due[due.length - 1];
  if (last && d.date < last.day)
    return { title: "הבוט לא דיווח", text: `אין דוח ליום המסחר ${dayText(last.day)}. ייתכן שהמחשב כבוי, בלי אינטרנט, או שהבוט נתקע.` };
  const cur = d.sessions.find((s) => Date.parse(s.alive_by_utc) < now && now < Date.parse(s.close_utc));
  if (cur && (d.live.day || "") < cur.day)
    return { title: "הבוט לא פועל עכשיו", text: "השוק פתוח והבוט לא דיווח שהוא עלה. כדאי לבדוק שהמחשב דלוק ומחובר לאינטרנט." };
  return null;
}

/** offline: the saved copy says nothing about now, so silence is not judged. */
export function verdict(d: StatusDoc, offline: boolean): Verdict {
  const faults: Verdict["faults"] = [];
  const s = offline ? null : silence(d);
  if (s) faults.push(s);
  for (const st of d.stages) {
    const stage = d.stages.length > 1 ? st.name : undefined;
    for (const f of st.live || []) faults.push({ title: f.title, text: f.text, stage });
    for (const f of st.faults) faults.push({ title: f.title, text: f.text, stage });
  }
  return { ok: faults.length === 0, title: faults.length ? "יש תקלה" : "הבוט תקין", faults };
}

export function marketOpen(d: StatusDoc, now = Date.now()): boolean {
  return d.sessions.some((s) => Date.parse(s.open_utc) <= now && now < Date.parse(s.close_utc));
}

/** A tick every minute, so that the verdict follows the clock while the app stays open. */
export function useMinute(): number {
  const [t, set] = React.useState(Date.now());
  React.useEffect(() => {
    const i = setInterval(() => set(Date.now()), MIN);
    return () => clearInterval(i);
  }, []);
  return t;
}
