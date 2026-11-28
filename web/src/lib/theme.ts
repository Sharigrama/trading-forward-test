import { useCallback, useEffect, useState } from "react";

export type Theme = "dark" | "light";

function read(): Theme {
  try {
    return localStorage.getItem("theme") === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(read);
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    const meta = document.querySelector('meta[name="theme-color"]') as HTMLMetaElement | null;
    if (meta) meta.content = theme === "dark" ? "#0b0d12" : "#f6f7f9";
    try {
      localStorage.setItem("theme", theme);
    } catch {
      /* private mode: the choice lasts this visit only */
    }
  }, [theme]);
  const toggle = useCallback(() => setTheme((t) => (t === "dark" ? "light" : "dark")), []);
  return [theme, toggle];
}

/** Chart colors must be real values (SVG attributes), read from the CSS tokens after the theme changes. */
export function useCssVars(names: string[], theme: Theme): Record<string, string> {
  const [v, setV] = useState<Record<string, string>>({});
  useEffect(() => {
    const cs = getComputedStyle(document.documentElement);
    setV(Object.fromEntries(names.map((n) => [n, cs.getPropertyValue(`--${n}`).trim()])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, names.join(",")]);
  return v;
}
