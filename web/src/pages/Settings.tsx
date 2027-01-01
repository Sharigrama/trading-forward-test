import * as React from "react";
import { Bell, Download, Smartphone } from "lucide-react";
import type { TopData } from "@/App";
import { Page } from "@/components/layout";
import { Segmented } from "@/components/bits";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useInstall } from "@/lib/app";
import { confirm, installed, paired, saveSwitches, subscription, supported, switches, turnOff, turnOn, waiting, type Switches } from "@/lib/push";
import { cn } from "@/lib/utils";

function Toggle({ on, label, sub, disabled, onChange }: { on: boolean; label: string; sub?: string; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-start disabled:opacity-45"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[0.95rem] font-medium">{label}</span>
        {sub && <span className="block text-[0.78rem] leading-snug text-muted">{sub}</span>}
      </span>
      <span className={cn("relative h-7 w-12 shrink-0 rounded-full transition-colors", on ? "bg-primary" : "bg-surface-2 border border-border")}>
        <span className={cn("absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all", on ? "start-6" : "start-1")} />
      </span>
    </button>
  );
}

export default function Settings({ top }: { top: TopData }) {
  const install = useInstall();
  const [on, setOn] = React.useState<boolean | null>(null);
  const [sw, setSw] = React.useState<Switches>(switches);
  const [busy, setBusy] = React.useState(false);
  const [err, setErr] = React.useState("");
  const [sent, setSent] = React.useState(waiting() != null);
  const check = React.useCallback(() => {
    subscription().then((s) => setOn(!!s && paired() && Notification.permission === "granted"), () => setOn(false));
    confirm().then((ok) => setSent(!ok), () => {});
  }, []);
  React.useEffect(() => {
    check();
    const i = setInterval(check, 15000);
    return () => clearInterval(i);
  }, [check]);
  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setErr("");
    try {
      await fn();
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
      setSent(waiting() != null);
      check();
    }
  };
  const change = (p: Partial<Switches>) => {
    const s = { ...sw, ...p };
    setSw(s);
    void run(() => saveSwitches(s));
  };
  const link = paired();
  return (
    <Page>
      <div className="mx-auto max-w-2xl space-y-4">
        <h1 className="text-xl font-bold">הגדרות</h1>
        {!installed() && (
          <Card className="p-4">
            <div className="flex items-center gap-2 text-[1rem] font-bold">
              <Download className="h-5 w-5 text-primary" />
              התקנה במסך הבית
            </div>
            {install ? (
              <Button className="mt-3 w-full" onClick={install}>
                התקנת האפליקציה
              </Button>
            ) : (
              <p className="mt-1.5 text-[0.88rem] leading-relaxed text-muted">ב-Chrome: שלוש הנקודות למעלה ← "הוספה למסך הבית" ← "התקנה".</p>
            )}
          </Card>
        )}
        <Card className="overflow-hidden">
          <div className="flex items-center gap-2 px-4 pt-4 text-[1rem] font-bold">
            <Bell className="h-5 w-5 text-primary" />
            התראות
          </div>
          {!supported() ? (
            <p className="p-4 text-[0.88rem] text-muted">הדפדפן הזה לא תומך בהתראות. צריך Chrome באנדרואיד.</p>
          ) : !link ? (
            <div className="flex gap-3 p-4 text-[0.88rem] leading-relaxed text-muted">
              <Smartphone className="mt-0.5 h-5 w-5 shrink-0" />
              <span>קודם מחברים את הטלפון למחשב: במחשב פותחים את "חיבור הטלפון", וסורקים את הקוד עם המצלמה של הטלפון.</span>
            </div>
          ) : on === false ? (
            <div className="p-4">
              <Button className="w-full" disabled={busy} onClick={() => run(() => turnOn(top.cfg))}>
                {busy ? "רגע..." : "הפעלת התראות"}
              </Button>
            </div>
          ) : on ? (
            <div className="mt-1 divide-y divide-border">
              <Toggle on label="התראות בטלפון הזה" disabled={busy} onChange={() => run(turnOff)} />
              <Toggle on={sw.report} label="הדוח היומי" sub="שורה אחת: מצב הבוט והתוצאה של היום" disabled={busy} onChange={(v) => change({ report: v })} />
              {sw.report && (
                <div className="flex items-center justify-between gap-3 px-4 py-3">
                  <span className="text-[0.88rem] text-muted">מתי לשלוח את הדוח</span>
                  <Segmented<Switches["time"]>
                    value={sw.time}
                    onChange={(v) => change({ time: v })}
                    options={[
                      { value: "night", label: "בלילה" },
                      { value: "morning", label: "בבוקר, 08:00" },
                    ]}
                  />
                </div>
              )}
              <Toggle on={sw.fault} label="תקלה שדורשת טיפול" sub="נשלחת מיד, גם באמצע היום" disabled={busy} onChange={(v) => change({ fault: v })} />
              <Toggle on={sw.decision} label="משהו מחכה להחלטה שלי" sub="נשלחת מיד" disabled={busy} onChange={(v) => change({ decision: v })} />
            </div>
          ) : (
            <p className="p-4 text-[0.88rem] text-muted">בודק...</p>
          )}
          {err && <p className="px-4 pb-4 text-[0.85rem] font-medium text-loss">{err}</p>}
          {sent && !err && <p className="px-4 pb-4 pt-2 text-[0.8rem] text-warn">השינוי עוד לא הגיע למחשב. הוא יישלח שוב כשהאפליקציה פתוחה והמחשב דלוק.</p>}
        </Card>
        <Card className="p-4">
          <div className="text-[0.95rem] font-bold">מתי התראה לא תגיע</div>
          <ul className="mt-2 list-disc space-y-1.5 ps-5 text-[0.86rem] leading-relaxed text-muted">
            <li>כשהמחשב כבוי או בלי אינטרנט, הבוט לא יכול לשלוח. שרת חינמי בענן בודק במקומו שלוש פעמים ביום מסחר, ומודיע אם הבוט שותק.</li>
            <li>כשהטלפון בלי אינטרנט, ההתראה מחכה ומגיעה כשהוא מתחבר, עד 12 שעות.</li>
            <li>כשההתראות של Chrome או של האפליקציה חסומות בהגדרות הטלפון.</li>
          </ul>
        </Card>
      </div>
    </Page>
  );
}
