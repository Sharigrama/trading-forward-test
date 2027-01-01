/// <reference types="vite/client" />
import * as React from "react";

// The installed app: the worker, the offline mark, and the install prompt.

export function startWorker() {
  if (!("serviceWorker" in navigator) || !import.meta.env.PROD) return;
  navigator.serviceWorker.register("sw.js").catch(() => {});
  navigator.serviceWorker.addEventListener("message", (e) => {
    const to = (e.data || {}).goto;
    if (typeof to === "string" && to.startsWith("#/")) window.location.hash = to;
  });
}

interface InstallEvent extends Event {
  prompt: () => Promise<void>;
}
let ask: InstallEvent | null = null;
const listeners = new Set<() => void>();
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  ask = e as InstallEvent;
  listeners.forEach((f) => f());
});
window.addEventListener("appinstalled", () => {
  ask = null;
  listeners.forEach((f) => f());
});

/** Chrome's own install dialog, when it is ready to show it. */
export function useInstall(): (() => void) | null {
  const [, tick] = React.useReducer((x: number) => x + 1, 0);
  React.useEffect(() => {
    listeners.add(tick);
    return () => void listeners.delete(tick);
  }, []);
  return ask ? () => void ask?.prompt() : null;
}

/** The app comes back to the front after a while -> fresh data. */
export function useComeback(fn: () => void) {
  const f = React.useRef(fn);
  f.current = fn;
  React.useEffect(() => {
    let left = Date.now();
    const on = () => {
      if (document.visibilityState === "hidden") left = Date.now();
      else if (Date.now() - left > 60000) f.current();
    };
    const net = () => f.current();
    document.addEventListener("visibilitychange", on);
    window.addEventListener("online", net);
    return () => {
      document.removeEventListener("visibilitychange", on);
      window.removeEventListener("online", net);
    };
  }, []);
}
