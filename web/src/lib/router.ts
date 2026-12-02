import { useEffect, useState } from "react";

// A tiny hash router: GitHub Pages serves one index.html, so every route lives after the '#'.
//   #/                      home
//   #/s/<name>[/<tab>]      a strategy
//   #/compare[?s=a,b,c]     compare
//   #/updates               the feed
//   #/updates/r/<id>        one archived report
//   #/rules                 the phase's rules

export type Route =
  | { page: "home" }
  | { page: "strategy"; name: string; tab: string }
  | { page: "compare"; picks: string[] }
  | { page: "updates" }
  | { page: "report"; id: string }
  | { page: "rules" };

export function parse(hash: string): Route {
  const h = hash.replace(/^#/, "") || "/";
  const [path, query = ""] = h.split("?");
  const parts = path.split("/").filter(Boolean);
  const q = new URLSearchParams(query);
  if (parts[0] === "s" && parts[1]) return { page: "strategy", name: parts[1], tab: parts[2] || "about" };
  if (parts[0] === "compare") return { page: "compare", picks: (q.get("s") || "").split(",").filter(Boolean) };
  if (parts[0] === "updates" && parts[1] === "r" && parts[2]) return { page: "report", id: parts[2] };
  if (parts[0] === "updates") return { page: "updates" };
  if (parts[0] === "rules") return { page: "rules" };
  return { page: "home" };
}

export function useRoute(): Route {
  const [r, setR] = useState(() => parse(window.location.hash));
  useEffect(() => {
    const on = () => setR(parse(window.location.hash));
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  return r;
}

export function go(to: string, replace = false) {
  const h = to.startsWith("#") ? to : `#${to}`;
  if (replace) {
    history.replaceState(null, "", h);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  } else window.location.hash = h;
}
