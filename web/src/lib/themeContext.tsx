import * as React from "react";
import { useCssVars, useTheme, type Theme } from "./theme";

const VARS = ["s1", "s2", "s3", "s4", "s5", "s6", "s7", "s8", "bench-spy", "bench-qqq", "gain", "loss", "muted", "axis", "surface", "foreground", "primary", "warn"];

interface Ctx {
  theme: Theme;
  toggle: () => void;
  vars: Record<string, string>;
}

const ThemeCtx = React.createContext<Ctx>({ theme: "dark", toggle: () => {}, vars: {} });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, toggle] = useTheme();
  const vars = useCssVars(VARS, theme);
  const value = React.useMemo(() => ({ theme, toggle, vars }), [theme, toggle, vars]);
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>;
}

export const useThemeCtx = () => React.useContext(ThemeCtx);
export const useThemeVars = () => React.useContext(ThemeCtx).vars;
