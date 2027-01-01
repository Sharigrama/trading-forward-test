import * as React from "react";
import { AlertTriangle } from "lucide-react";
import { BottomNav, Footer, Header, OfflineBar, Page, PhaseBar } from "@/components/layout";
import { Skeleton } from "@/components/bits";
import { startWorker, useComeback } from "@/lib/app";
import { forget, loadConfig, loadPhases, loadStatus, loadSummary, offline, saveForOffline, setPhase, useAsync } from "@/lib/data";
import { go, useRoute, type Route } from "@/lib/router";
import { pairWith } from "@/lib/push";
import { ThemeProvider } from "@/lib/themeContext";
import type { PhasesDoc, SiteConfig, StatusDoc, Summary } from "@/lib/types";
import Overview from "@/pages/Overview";

const PhaseHome = React.lazy(() => import("@/pages/Home"));
const Strategy = React.lazy(() => import("@/pages/Strategy"));
const Compare = React.lazy(() => import("@/pages/Compare"));
const Updates = React.lazy(() => import("@/pages/Updates"));
const Report = React.lazy(() => import("@/pages/Report"));
const Rules = React.lazy(() => import("@/pages/Rules"));
const Health = React.lazy(() => import("@/pages/Health"));
const Decisions = React.lazy(() => import("@/pages/Decisions"));
const Settings = React.lazy(() => import("@/pages/Settings"));

export interface AppData {
  s: Summary;
  cfg: SiteConfig;
  phases: PhasesDoc;
  phase: string;
}
/** What the pages about all the stages read. */
export interface TopData {
  status: StatusDoc | null;
  phases: PhasesDoc;
  cfg: SiteConfig;
  offline: boolean;
  openPhase: (id: string) => void;
}

function Loading() {
  return (
    <Page>
      <Skeleton className="mb-4 h-4 w-48" />
      <Skeleton className="mb-4 h-44" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-40" />
        ))}
      </div>
    </Page>
  );
}

const PHASE_KEY = "fwd.phase";

function Failed() {
  return (
    <Page>
      <div className="mx-auto mt-16 max-w-sm text-center">
        <AlertTriangle className="mx-auto mb-3 h-8 w-8 text-warn" />
        <p className="font-semibold">לא הצלחתי לטעון את הנתונים</p>
        <p className="mt-1 text-sm text-muted">כדאי לבדוק את החיבור לאינטרנט ולפתוח שוב.</p>
      </div>
    </Page>
  );
}

/** The pages of one stage: its summary is read first, and the stage can be switched on top. */
function PhasePages({ route, top, phase, onPhase, tick }: { route: Route; top: TopData; phase: string; onPhase: (id: string) => void; tick: number }) {
  const st = useAsync(() => {
    setPhase(phase);
    return loadSummary();
  }, [phase, tick]);
  const s = st.data?.phase?.id === phase ? st.data : undefined;
  if (!s) return st.error ? <Failed /> : <Loading />;
  const data: AppData = { s, cfg: top.cfg, phases: top.phases, phase };
  let el: React.ReactNode;
  switch (route.page) {
    case "strategy":
      el = <Strategy data={data} name={route.name} tab={route.tab} />;
      break;
    case "compare":
      el = <Compare data={data} picks={route.picks} />;
      break;
    case "updates":
      el = <Updates data={data} />;
      break;
    case "report":
      el = <Report data={data} id={route.id} />;
      break;
    case "rules":
      el = <Rules data={data} />;
      break;
    default:
      el = <PhaseHome data={data} />;
  }
  return (
    <>
      <PhaseBar phases={top.phases} phase={phase} onChange={onPhase} />
      <React.Suspense fallback={<Loading />}>{el}</React.Suspense>
    </>
  );
}

function Shell() {
  const route = useRoute();
  const [tick, again] = React.useReducer((x: number) => x + 1, 0);
  useComeback(() => {
    forget();
    again();
  });
  const base = useAsync(() => Promise.all([loadPhases(), loadConfig(), loadStatus().catch(() => null)]), [tick]);
  const [phase, setPhaseId] = React.useState<string | null>(null);
  const phases = base.data?.[0];
  React.useEffect(() => {
    if (!phases || phase) return;
    let want = phases.current;
    try {
      const saved = sessionStorage.getItem(PHASE_KEY);
      if (saved && phases.phases.some((p) => p.id === saved)) want = saved;
    } catch {
      /* ignore */
    }
    setPhaseId(want);
    setTimeout(() => saveForOffline(phases), 3000);
  }, [phases, phase]);
  const onPhase = React.useCallback((id: string) => {
    try {
      sessionStorage.setItem(PHASE_KEY, id);
    } catch {
      /* ignore */
    }
    setPhaseId(id);
  }, []);
  React.useEffect(() => {
    if (route.page !== "pair") return;
    pairWith(route.code);
    go("/settings", true);
  }, [route]);
  React.useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [route.page, route.page === "strategy" ? route.name : "", route.page === "report" ? route.id : ""]);

  let el: React.ReactNode;
  if (!base.data || !phase) el = base.error ? <Failed /> : <Loading />;
  else {
    const top: TopData = {
      status: base.data[2],
      phases: base.data[0],
      cfg: base.data[1],
      offline,
      openPhase: (id) => {
        onPhase(id);
        go("/phase");
      },
    };
    const page =
      route.page === "home" ? <Overview top={top} />
      : route.page === "health" ? <Health top={top} day={route.day} />
      : route.page === "decisions" ? <Decisions top={top} id={route.id} />
      : route.page === "settings" || route.page === "pair" ? <Settings top={top} />
      : <PhasePages route={route} top={top} phase={phase} onPhase={onPhase} tick={tick} />;
    el = (
      <>
        {offline && base.data[2] && <OfflineBar updated={base.data[2].updated} />}
        <React.Suspense fallback={<Loading />}>{page}</React.Suspense>
      </>
    );
  }
  return (
    <>
      <Header route={route} />
      {el}
      <Footer />
      <BottomNav route={route} />
    </>
  );
}

startWorker();

export default function App() {
  return (
    <ThemeProvider>
      <Shell />
    </ThemeProvider>
  );
}
