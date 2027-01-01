import type { SiteConfig } from "./types";

// Notifications. The phone's registration goes to the computer encrypted (AES-GCM) with the secret of the QR code the
// computer showed, straight to the computer inside the user's own Tailscale network. The address and the secret are only in
// the QR code and on the phone: nothing of it is in the site or its repository.

export interface Switches {
  report: boolean;
  fault: boolean;
  decision: boolean;
  time: "night" | "morning";
}
interface Link {
  a: string; // the computer's address in the private network
  s: string; // the secret
}
const LINK = "push.link";
const SW = "push.switches";
const SENT = "push.unsent"; // a change that did not reach the computer yet
export const DEFAULTS: Switches = { report: true, fault: true, decision: true, time: "night" };

const un64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4)), (c) => c.charCodeAt(0));
const to64 = (b: Uint8Array) => {
  let s = "";
  b.forEach((x) => (s += String.fromCharCode(x)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const read = <T,>(k: string): T | null => {
  try {
    return JSON.parse(localStorage.getItem(k) || "null") as T | null;
  } catch {
    return null;
  }
};

export const supported = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
export const paired = () => read<Link>(LINK) != null;
export const switches = (): Switches => ({ ...DEFAULTS, ...(read<Switches>(SW) || {}) });
export const waiting = () => read<number>(SENT);
export const installed = () => window.matchMedia("(display-mode: standalone)").matches;

/** The QR code's link: keep it and take it out of the address bar. */
export function pairWith(code: string): boolean {
  try {
    const l = JSON.parse(new TextDecoder().decode(un64(code))) as Link;
    if (!/^https:\/\/[a-z0-9.-]+\.ts\.net:\d+$/.test(l.a) || un64(l.s).length !== 32) return false;
    localStorage.setItem(LINK, JSON.stringify(l));
    localStorage.setItem(SENT, "1"); // paired again: the computer does not know this registration yet
    return true;
  } catch {
    return false;
  }
}

async function send(body: Record<string, unknown>) {
  const l = read<Link>(LINK);
  if (!l) throw new Error("הטלפון עוד לא חובר למחשב");
  const ts = Date.now();
  const key = await crypto.subtle.importKey("raw", un64(l.s), "AES-GCM", false, ["encrypt"]);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const enc = new TextEncoder();
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: enc.encode("fwd-1") }, key, enc.encode(JSON.stringify({ ...body, ts }))));
  const out = new Uint8Array(12 + ct.length);
  out.set(iv);
  out.set(ct, 12);
  let r: Response;
  try {
    r = await fetch(l.a + "/m", { method: "POST", body: to64(out), signal: AbortSignal.timeout(15000) });
  } catch {
    throw new Error("הטלפון לא מגיע למחשב. צריך שהמחשב יהיה דלוק וש-Tailscale יהיה מחובר בטלפון. אם Chrome מבקש גישה לרשת המקומית, מאשרים");
  }
  if (r.status === 403) throw new Error("הקוד כבר לא בתוקף. במחשב פותחים שוב את חיבור הטלפון וסורקים");
  if (!r.ok) throw new Error("המחשב לא הצליח לשמור. אפשר לנסות שוב בעוד דקה");
  localStorage.removeItem(SENT);
}

export async function subscription(): Promise<PushSubscription | null> {
  if (!supported()) return null;
  const reg = await navigator.serviceWorker.getRegistration();
  return reg ? reg.pushManager.getSubscription() : null;
}

export async function turnOn(cfg: SiteConfig): Promise<void> {
  if (!supported()) throw new Error("הדפדפן הזה לא תומך בהתראות. צריך Chrome באנדרואיד");
  if (!cfg.push_key) throw new Error("ההתראות עוד לא הופעלו באתר");
  if ((await Notification.requestPermission()) !== "granted")
    throw new Error("ההתראות חסומות בטלפון. לחיצה ארוכה על האייקון ← פרטי האפליקציה ← התראות ← הפעלה, ואז לנסות שוב");
  const reg = await navigator.serviceWorker.ready;
  const key = un64(cfg.push_key);
  let sub = await reg.pushManager.getSubscription();
  const old = sub?.options.applicationServerKey;
  if (sub && old && to64(new Uint8Array(old)) !== to64(key)) {
    await sub.unsubscribe();
    sub = null;
  }
  sub = sub ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }));
  try {
    await send({ sub: sub.toJSON(), settings: switches() });
  } catch (e) {
    await sub.unsubscribe(); // the computer does not know this phone: the button stays
    throw e;
  }
}

export async function turnOff(): Promise<void> {
  const sub = await subscription();
  await sub?.unsubscribe(); // enough by itself: the push service refuses from now on, and the computer drops the phone
  await send({ off: true, settings: switches() }).catch(() => {});
}

export async function saveSwitches(s: Switches): Promise<void> {
  localStorage.setItem(SW, JSON.stringify(s));
  const sub = await subscription();
  if (!sub || !paired()) return;
  localStorage.setItem(SENT, "1");
  await send({ sub: sub.toJSON(), settings: s });
}

/** A change that did not reach the computer (it was off) goes out again when the app is open. -> nothing is waiting */
export async function confirm(): Promise<boolean> {
  if (!waiting()) return true;
  const sub = await subscription();
  if (!sub) return true;
  await send({ sub: sub.toJSON(), settings: switches() });
  return true;
}
