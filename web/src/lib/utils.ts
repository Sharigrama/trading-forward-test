import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function tone(x: number | null | undefined): string {
  if (x == null || !isFinite(x) || Math.abs(x) < 1e-9) return "text-muted";
  return x > 0 ? "text-gain" : "text-loss";
}
