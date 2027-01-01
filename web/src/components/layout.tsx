import * as React from "react";
import { Archive, Clock, GitCompareArrows, Home, Layers, Moon, Newspaper, ScrollText, Settings, Sun, WifiOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { useThemeCtx } from "@/lib/themeContext";
import type { Route } from "@/lib/router";
import type { PhasesDoc, Summary } from "@/lib/types";
import { dayFull, weekday } from "@/lib/format";
import { Num } from "./bits";

const NAV = [
  { key: "home", href: "#/", label: "בית", icon: Home },
  { key: "phase", href: "#/phase", label: "אסטרטגיות", icon: Layers },
  { key: "compare", href: "#/compare", label: "השוואה", icon: GitCompareArrows },
  { key: "updates", href: "#/updates", label: "עדכונים", icon: Newspaper },
  { key: "settings", href: "#/settings", label: "הגדרות", icon: Settings },
] as const;

function activeKey(r: Route): string {
  if (r.page === "compare") return "compare";
  if (r.page === "updates" || r.page === "report") return "updates";
  if (r.page === "rules" || r.page === "phase" || r.page === "strategy") return "phase";
  if (r.page === "settings" || r.page === "pair") return "settings";
  return "home";
}

function ThemeButton() {
  const { theme, toggle } = useThemeCtx();
  return (
    <button
      onClick={toggle}
      aria-label={theme === "dark" ? "מעבר למצב בהיר" : "מעבר למצב כהה"}
      title={theme === "dark" ? "מצב בהיר" : "מצב כהה"}
      className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface text-muted transition-colors hover:text-foreground"
    >
      {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

export function Header({ route }: { route: Route }) {
  const act = activeKey(route);
  return (
    <header className="pt-safe sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-6">
        <a href="#/" className="flex min-w-0 items-center gap-2.5">
          <img src="./icon-192.png" alt="" className="h-8 w-8 shrink-0" />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[0.95rem] font-bold">בוט המסחר</span>
            <span className="block truncate text-[0.68rem] text-faint">חשבונות דמו בלבד</span>
          </span>
        </a>
        <nav className="hidden items-center gap-1 md:flex" aria-label="ניווט ראשי">
          {NAV.map((n) => (
            <a
              key={n.key}
              href={n.href}
              className={cn(
                "flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-colors",
                act === n.key ? "bg-surface-2 text-foreground" : "text-muted hover:text-foreground",
              )}
            >
              <n.icon className="h-4 w-4" />
              {n.label}
            </a>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <span className="hidden rounded-full border border-warn/30 bg-warn-soft px-2.5 py-1 text-[0.68rem] font-semibold text-warn sm:inline">
            PAPER · כסף לא אמיתי
          </span>
          <ThemeButton />
        </div>
      </div>
    </header>
  );
}

/** No internet: what is on the screen is the last copy, and when it was made. */
export function OfflineBar({ updated }: { updated: string }) {
  return (
    <div className="flex items-center justify-center gap-2 border-b border-warn/30 bg-warn-soft px-4 py-2 text-[0.82rem] font-medium text-warn">
      <WifiOff className="h-4 w-4" />
      <span>
        אין אינטרנט. הנתונים מ-<Num>{`${updated.slice(8, 10)}.${updated.slice(5, 7)} ${updated.slice(11, 16)}`}</Num>
      </span>
    </div>
  );
}

export function BottomNav({ route }: { route: Route }) {
  const act = activeKey(route);
  return (
    <nav
      aria-label="ניווט"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/85 backdrop-blur-xl md:hidden"
    >
      <div className="mx-auto grid h-16 max-w-md grid-cols-5">
        {NAV.map((n) => {
          const on = act === n.key;
          return (
            <a key={n.key} href={n.href} className="flex flex-col items-center justify-center gap-1" aria-current={on ? "page" : undefined}>
              <span
                className={cn(
                  "flex h-8 w-14 items-center justify-center rounded-full transition-all duration-300",
                  on ? "bg-primary-soft text-primary" : "text-faint",
                )}
              >
                <n.icon className="h-[1.2rem] w-[1.2rem]" strokeWidth={on ? 2.4 : 2} />
              </span>
              <span className={cn("text-[0.68rem] font-medium", on ? "text-foreground" : "text-faint")}>{n.label}</span>
            </a>
          );
        })}
      </div>
    </nav>
  );
}

/** The switch between the phases of the test: each one has its own data, nothing is ever mixed. */
export function PhaseBar({ phases, phase, onChange }: { phases: PhasesDoc; phase: string; onChange: (id: string) => void }) {
  if (phases.phases.length < 2) return null;
  const cur = phases.phases.find((p) => p.id === phase);
  const archived = cur?.frozen;
  return (
    <div className="border-b border-border bg-surface/60">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2 sm:px-6">
        <div className="no-scrollbar inline-flex max-w-full overflow-x-auto rounded-xl border border-border bg-surface p-0.5" role="tablist" aria-label="שלב">
          {phases.phases.map((p) => (
            <button
              key={p.id}
              role="tab"
              aria-selected={p.id === phase}
              onClick={() => onChange(p.id)}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[0.6rem] px-3 py-1.5 text-[0.8rem] font-medium transition-all",
                p.id === phase ? "bg-surface-2 text-foreground shadow-sm" : "text-muted hover:text-foreground",
              )}
            >
              {p.frozen && <Archive className="h-3.5 w-3.5" />}
              {(p.name || `שלב ${p.n}`).replace(" (ארכיון)", "")}
              {p.frozen && <span className="text-[0.7rem] text-faint">ארכיון</span>}
            </button>
          ))}
        </div>
        <a href="#/rules" className="ms-auto inline-flex items-center gap-1 text-[0.8rem] font-medium text-primary">
          <ScrollText className="h-3.5 w-3.5" />
          חוקי השלב
        </a>
        {cur && (
          <span className={cn("basis-full text-[0.75rem] sm:order-none sm:basis-auto", archived ? "font-medium text-warn" : "text-muted")}>
            {archived ? (
              <>
                ארכיון: {cur.label} · <Num>{dayFull(cur.start)}</Num> עד <Num>{dayFull(cur.end || cur.last_day || cur.start)}</Num> · נפרד
                לגמרי מהשלב הפעיל
              </>
            ) : (
              <>
                {cur.label} · מ-<Num>{dayFull(cur.start)}</Num>
                {cur.min_end && (
                  <>
                    {" "}
                    · לפחות עד <Num>{dayFull(cur.min_end)}</Num>
                  </>
                )}
              </>
            )}
          </span>
        )}
      </div>
    </div>
  );
}

/** The last update, at the top of every page. */
export function UpdatedBar({ s, className }: { s: Summary; className?: string }) {
  const ageH = (Date.now() - Date.parse(s.updated_utc)) / 3600000;
  const fresh = ageH < 30;
  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.75rem] text-muted", className)}>
      <span className="inline-flex items-center gap-1.5">
        <span className="relative flex h-2 w-2">
          {fresh && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gain opacity-50" />}
          <span className={cn("relative inline-flex h-2 w-2 rounded-full", fresh ? "bg-gain" : "bg-warn")} />
        </span>
        עודכן <Num>{s.updated_il}</Num>
      </span>
      <span className="inline-flex items-center gap-1 text-faint">
        <Clock className="h-3 w-3" />
        יום מסחר אחרון: {weekday(s.last_day)} <Num>{dayFull(s.last_day)}</Num>
      </span>
    </div>
  );
}

export function Page({ children, className }: { children: React.ReactNode; className?: string }) {
  return <main className={cn("mx-auto max-w-6xl px-4 pb-28 pt-4 sm:px-6 sm:pt-6 md:pb-16", className)}>{children}</main>;
}

export function Footer() {
  return (
    <footer className="mx-auto hidden max-w-6xl px-6 pb-10 text-center text-[0.75rem] text-faint md:block">
      מתעדכן אוטומטית אחרי כל יום מסחר · חשבון דמו בלבד, אין כאן כסף אמיתי ואין המלצה לפעול
    </footer>
  );
}
