import { useEffect, useState } from "react";
import type { FeedItem, HealthDay, PhasesDoc, ReportIndex, RulesDoc, SiteConfig, StatusDoc, StrategyDoc, Summary } from "./types";
import { iso } from "./format";

// The data files are pushed by the engine after every session. summary.json is always re-validated (no-cache);
// the other files carry the summary's update time, so a new day never shows a stale file.

const cache = new Map<string, Promise<unknown>>();
let version = "";
// Each phase of the test has its own folder (data/phase1, data/phase2): nothing of one is ever mixed into the other.
let base = "data/phase2/";

export function setPhase(id: string) {
  base = `data/${id}/`;
  version = "";
}

/** The worker answered from its saved copy (no internet, or a very slow one). */
export let offline = false;

/** Forget what was read: the next reads go to the network (the app came back to the front). */
export function forget() {
  cache.clear();
}

export const loadStatus = () => load<StatusDoc>("data/status.json", true);
export const loadHealth = (day: string) => load<HealthDay>(`data/health/${day}.json`, true);
export const loadHealthIndex = () => load<{ days: { day: string; status: "ok" | "fault"; faults: number }[] }>("data/health/index.json", true);

/** Every strategy of the running stages into the worker's copy, so that all of it opens without internet. */
export function saveForOffline(ph: PhasesDoc) {
  const sw = navigator.serviceWorker;
  if (!sw) return;
  if (!sw.controller) {
    // the first visit: the worker takes over only now, after the page already read its data without it
    sw.addEventListener("controllerchange", () => saveForOffline(ph), { once: true });
    return;
  }
  for (const f of ["data/status.json", "data/phases.json", "data/health/index.json", "config.json"]) fetch(f).catch(() => {});
  for (const p of ph.phases.filter((x) => x.active))
    fetch(`data/${p.id}/summary.json`)
      .then((r) => r.json())
      .then((s: Summary) => Promise.all([...s.rows.map((r) => `s/${r.name}`), "feed", "reports", "rules"].map((f) => fetch(`data/${p.id}/${f}.json`))))
      .catch(() => {});
}

export const loadPhases = () => load<PhasesDoc>("data/phases.json", true);

function load<T>(path: string, fresh = false): Promise<T> {
  const url = fresh ? `${path}?t=${Date.now()}` : `${path}?v=${encodeURIComponent(version)}`;
  const key = fresh ? path : url;
  if (!cache.has(key)) {
    const p = fetch(url, { cache: fresh ? "no-cache" : "default" }).then((r) => {
      if (!r.ok) throw new Error(`${path}: ${r.status}`);
      if (path === "data/status.json") offline = r.headers.get("X-Saved") === "1";
      return r.json();
    });
    p.catch(() => cache.delete(key));
    cache.set(key, p);
  }
  return cache.get(key) as Promise<T>;
}

export function loadSummary(): Promise<Summary> {
  return load<Summary>(`${base}summary.json`, true).then((s) => {
    version = s.updated_utc;
    for (const r of s.rows) r.label = iso(r.label);
    return s;
  });
}

export const loadStrategy = (name: string) =>
  load<StrategyDoc>(`${base}s/${name}.json`).then((d) => {
    d.label = iso(d.label);
    return d;
  });
export const loadFeed = () =>
  load<{ items: FeedItem[] }>(`${base}feed.json`).then((f) => {
    for (const x of f.items) for (const o of [x.best, x.worst, x.best_trade, ...x.strats]) if (o) o.label = iso(o.label);
    return f;
  });
export const loadReports = () => load<ReportIndex>(`${base}reports.json`);
export const loadReport = (id: string) => load<{ id: string; kind: string; day: string; html: string }>(`${base}r/${id}.json`);
export const loadRules = () => load<RulesDoc>(`${base}rules.json`);

const DEFAULT_CONFIG: SiteConfig = { status_badges: false };
export function loadConfig(): Promise<SiteConfig> {
  return load<Partial<SiteConfig>>("config.json", true)
    .then((c) => ({ ...DEFAULT_CONFIG, ...c }))
    .catch(() => DEFAULT_CONFIG);
}

export type Async<T> = { data?: T; error?: string; loading: boolean };

export function useAsync<T>(fn: () => Promise<T>, deps: unknown[]): Async<T> {
  const [st, setSt] = useState<Async<T>>({ loading: true });
  useEffect(() => {
    let live = true;
    setSt((s) => ({ data: s.data, loading: true }));
    fn().then(
      (data) => live && setSt({ data, loading: false }),
      (e) => live && setSt({ error: String(e?.message || e), loading: false }),
    );
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return st;
}

export function useStrategies(names: string[]): Record<string, StrategyDoc> {
  const [docs, setDocs] = useState<Record<string, StrategyDoc>>({});
  const key = names.join(",");
  useEffect(() => {
    let live = true;
    Promise.all(names.map((n) => loadStrategy(n).then((d) => [n, d] as const))).then((xs) => {
      if (live) setDocs(Object.fromEntries(xs));
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return docs;
}
