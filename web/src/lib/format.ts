// Numbers and dates, the same way everywhere. Signs are explicit, minus is a real minus sign.

const MINUS = "−";

export function sign(x: number | null | undefined): -1 | 0 | 1 {
  if (x == null || !isFinite(x) || Math.abs(x) < 1e-9) return 0;
  return x > 0 ? 1 : -1;
}

export function money(x: number | null | undefined, opts: { signed?: boolean; digits?: number } = {}): string {
  if (x == null || !isFinite(x)) return "–";
  const { signed = true, digits } = opts;
  const a = Math.abs(x);
  const d = digits ?? (a >= 1000 ? 0 : 2);
  const s = a.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });
  const pre = x < 0 && a >= 0.005 ? MINUS : signed && x > 0 && a >= 0.005 ? "+" : "";
  return `${pre}$${s}`;
}

export function moneyPlain(x: number | null | undefined, digits = 0): string {
  return money(x, { signed: false, digits });
}

export function pct(x: number | null | undefined, digits = 2, signed = true): string {
  if (x == null || !isFinite(x)) return "–";
  const a = Math.abs(x);
  const s = a.toFixed(digits);
  const zero = Number(s) === 0;
  const pre = zero ? "" : x < 0 ? MINUS : signed ? "+" : "";
  return `${pre}${s}%`;
}

export function num(x: number | null | undefined, digits = 2, signed = false): string {
  if (x == null || !isFinite(x)) return "–";
  const a = Math.abs(x);
  const s = a.toFixed(digits);
  const zero = Number(s) === 0;
  const pre = zero ? "" : x < 0 ? MINUS : signed ? "+" : "";
  return `${pre}${s}`;
}

export function rMult(x: number | null | undefined, digits = 2): string {
  if (x == null || !isFinite(x)) return "–";
  return `${num(x, digits, true)}R`;
}

export function price(x: number | null | undefined): string {
  if (x == null || !isFinite(x)) return "–";
  return x.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

const MONTHS = ["ינו׳", "פבר׳", "מרץ", "אפר׳", "מאי", "יוני", "יולי", "אוג׳", "ספט׳", "אוק׳", "נוב׳", "דצמ׳"];
const DAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];

export function parseDay(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** 27.11 */
export function dayShort(iso: string): string {
  const d = parseDay(iso);
  return `${d.getUTCDate()}.${d.getUTCMonth() + 1}`;
}

/** 27.11.2026 */
export function dayFull(iso: string): string {
  const d = parseDay(iso);
  return `${d.getUTCDate()}.${d.getUTCMonth() + 1}.${d.getUTCFullYear()}`;
}

/** 27 נוב׳ */
export function dayMonth(iso: string): string {
  const d = parseDay(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

export function weekday(iso: string): string {
  return DAYS[parseDay(iso).getUTCDay()];
}

export function daysBetween(a: string, b: string): number {
  return Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / 86400000);
}

export function addDays(iso: string, n: number): string {
  const d = parseDay(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function holdText(mins: number | null, sess: number | null, swing: boolean): string {
  if (swing || (sess != null && sess > 0)) {
    const n = sess ?? 0;
    return n <= 0 ? "אותו יום" : n === 1 ? "יום אחד" : `${n} ימים`;
  }
  if (mins == null) return "–";
  if (mins < 60) return `${Math.round(mins)} דק׳`;
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  return m ? `${h}:${String(m).padStart(2, "0")} שע׳` : `${h} שע׳`;
}

export const dirText = (d: number) => (d > 0 ? "לונג" : "שורט");

// A Latin run inside a Hebrew name ("התיק המשולב (TOM+IBS+RSI2)", "פריצת PDH / PDL") is wrapped in a left-to-right
// isolate, so the parentheses and the slashes around it stay where they belong.
const LATIN_RUN = /[A-Za-z][\w+.&'-]*(?:\s?\([\w+ ]+\))?(?:[ :/+&-]+[A-Za-z0-9][\w+.&'-]*(?:\s?\([\w+ ]+\))?)*/g;
export function iso(s: string): string {
  if (!s || s.includes("\u2066") || !/[\u0590-\u05FF]/.test(s)) return s;
  return s.replace(LATIN_RUN, (m) => `\u2066${m}\u2069`);
}
