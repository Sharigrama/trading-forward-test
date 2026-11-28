import { useEffect, useState } from "react";
import type { FeedItem, ReportIndex, SiteConfig, StrategyDoc, Summary } from "./types";
import { iso } from "./format";

// The data files are pushed by the engine after every session. summary.json is always re-validated (no-cache);
// the other files carry the summary's update time, so a new day never shows a stale file.

const cache = new Map<string, Promise<unknown>>();
let version = "";

function load<T>(path: string, fresh = false): Promise<T> {
  const url = fresh ? `${path}?t=${Date.now()}` : `${path}?v=${encodeURIComponent(version)}`;
  const key = fresh ? path : url;
  if (!cache.has(key)) {
    const p = fetch(url, { cache: fresh ? "no-cache" : "default" }).then((r) => {
      if (!r.ok) throw new Error(`${path}: ${r.status}`);
      return r.json();
    });
    p.catch(() => cache.delete(key));
    cache.set(key, p);
  }
  return cache.get(key) as Promise<T>;
}

export function loadSummary(): Promise<Summary> {
  return load<Summary>("data/summary.json", true).then((s) => {
    version = s.updated_utc;
    for (const r of s.rows) r.label = iso(r.label);
    return s;
  });
}

export const loadStrategy = (name: string) =>
  load<StrategyDoc>(`data/s/${name}.json`).then((d) => {
    d.label = iso(d.label);
    return d;
  });
export const loadFeed = () =>
  load<{ items: FeedItem[] }>("data/feed.json").then((f) => {
    for (const x of f.items) for (const o of [x.best, x.worst, x.best_trade, ...x.strats]) if (o) o.label = iso(o.label);
    return f;
  });
export const loadReports = () => load<ReportIndex>("data/reports.json");
export const loadReport = (id: string) => load<{ id: string; kind: string; day: string; html: string }>(`data/r/${id}.json`);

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
