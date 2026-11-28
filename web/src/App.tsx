import * as React from "react";
import { AlertTriangle } from "lucide-react";
import { BottomNav, Footer, Header, Page } from "@/components/layout";
import { Skeleton } from "@/components/bits";
import { loadConfig, loadSummary, useAsync } from "@/lib/data";
import { useRoute } from "@/lib/router";
import { ThemeProvider } from "@/lib/themeContext";
import type { SiteConfig, Summary } from "@/lib/types";
import Home from "@/pages/Home";

const Strategy = React.lazy(() => import("@/pages/Strategy"));
const Compare = React.lazy(() => import("@/pages/Compare"));
const Updates = React.lazy(() => import("@/pages/Updates"));
const Report = React.lazy(() => import("@/pages/Report"));

export interface AppData {
  s: Summary;
  cfg: SiteConfig;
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

function Routes({ data }: { data: AppData }) {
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
    default:
      el = <Home data={data} />;
  }
  return (
    <>
      <Header route={route} />
      <React.Suspense fallback={<Loading />}>{el}</React.Suspense>
      <Footer />
      <BottomNav route={route} />
    </>
  );
}

export default function App() {
  const st = useAsync(() => Promise.all([loadSummary(), loadConfig()]), []);
  return (
    <ThemeProvider>
      {st.data ? (
        <Routes data={{ s: st.data[0], cfg: st.data[1] }} />
      ) : st.error ? (
        <Page>
          <div className="mx-auto mt-16 max-w-sm text-center">
            <AlertTriangle className="mx-auto mb-3 h-8 w-8 text-warn" />
            <p className="font-semibold">לא הצלחתי לטעון את הנתונים</p>
            <p className="mt-1 text-sm text-muted">נסה לרענן את הדף בעוד רגע.</p>
          </div>
        </Page>
      ) : (
        <Loading />
      )}
    </ThemeProvider>
  );
}
