import * as React from "react";
import { AlertTriangle } from "lucide-react";
import { BottomNav, Footer, Header, Page, PhaseBar } from "@/components/layout";
import { Skeleton } from "@/components/bits";
import { loadConfig, loadPhases, loadSummary, setPhase, useAsync } from "@/lib/data";
import { useRoute } from "@/lib/router";
import { ThemeProvider } from "@/lib/themeContext";
import type { PhasesDoc, SiteConfig, Summary } from "@/lib/types";
import Home from "@/pages/Home";

const Strategy = React.lazy(() => import("@/pages/Strategy"));
const Compare = React.lazy(() => import("@/pages/Compare"));
const Updates = React.lazy(() => import("@/pages/Updates"));
const Report = React.lazy(() => import("@/pages/Report"));
const Rules = React.lazy(() => import("@/pages/Rules"));

export interface AppData {
  s: Summary;
  cfg: SiteConfig;
  phases: PhasesDoc;
  phase: string;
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

function Routes({ data, onPhase }: { data: AppData; onPhase: (id: string) => void }) {
  const route = useRoute();
  React.useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [route.page, route.page === "strategy" ? route.name : "", route.page === "report" ? route.id : ""]);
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
      el = <Home data={data} />;
  }
  return (
    <>
      <Header route={route} />
      <PhaseBar phases={data.phases} phase={data.phase} onChange={onPhase} />
      <React.Suspense fallback={<Loading />}>{el}</React.Suspense>
      <Footer />
      <BottomNav route={route} />
    </>
  );
}

const PHASE_KEY = "fwd.phase";

function Failed() {
  return (
    <Page>
      <div className="mx-auto mt-16 max-w-sm text-center">
        <AlertTriangle className="mx-auto mb-3 h-8 w-8 text-warn" />
        <p className="font-semibold">לא הצלחתי לטעון את הנתונים</p>
        <p className="mt-1 text-sm text-muted">נסה לרענן את הדף בעוד רגע.</p>
      </div>
    </Page>
  );
}

export default function App() {
  const ph = useAsync(() => loadPhases(), []);
  const [phase, setPhaseId] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (!ph.data || phase) return;
    let want = ph.data.current;
    try {
      const saved = sessionStorage.getItem(PHASE_KEY);
      if (saved && ph.data.phases.some((p) => p.id === saved)) want = saved;
    } catch {
      /* ignore */
    }
    setPhaseId(want);
  }, [ph.data, phase]);
  const st = useAsync(() => {
    if (!phase) return new Promise<never>(() => {});
    setPhase(phase);
    return Promise.all([loadSummary(), loadConfig()]);
  }, [phase]);
  const onPhase = React.useCallback((id: string) => {
    try {
      sessionStorage.setItem(PHASE_KEY, id);
    } catch {
      /* ignore */
    }
    setPhaseId(id);
  }, []);
  const ready = st.data && ph.data && phase && st.data[0].phase?.id === phase;
  return (
    <ThemeProvider>
      {ready ? (
        <Routes data={{ s: st.data![0], cfg: st.data![1], phases: ph.data!, phase: phase! }} onPhase={onPhase} />
      ) : ph.error || st.error ? (
        <Failed />
      ) : (
        <Loading />
      )}
    </ThemeProvider>
  );
}
