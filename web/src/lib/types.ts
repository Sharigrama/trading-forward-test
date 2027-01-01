// The shapes of the JSON files export.py writes (data/summary.json, data/s/<name>.json, data/feed.json, ...)

export type Kind = "intraday" | "swing";

export interface Row {
  name: string;
  label: string;
  kind: Kind;
  start: string;
  n_days: number;
  spy_same: number | null;
  qqq_same: number | null;
  side: string | null;
  one_liner: string | null;
  n: number;
  pnl: number;
  ret_pct: number;
  win_pct: number | null;
  pf: number | null;
  pf_inf: boolean;
  max_dd: number;
  max_dd_pct: number;
  avg_r: number | null;
  total_r: number;
  verdict: string;
  open: number;
  long: number;
  short: number;
  curve: (number | null)[];
  fidelity?: Fidelity | null;
}

/** "full": the signals do not depend on IEX's partial volume; "approx": they do. */
export interface Fidelity {
  class: "full" | "approx";
  why: string;
}

export interface EarningsStatus {
  day: string;
  mode: "av" | "av_cache" | "sec_projection" | string;
  av_day: string | null;
  symbols: number | null;
  gaps: [string, string][];
  backup: { day: string; mode: string }[];
}

export interface Summary {
  updated_utc: string;
  updated_il: string;
  last_day: string;
  start: string;
  swing_start: string;
  n_days: number;
  n_strategies: number;
  cfg: {
    capital: number;
    budget: number;
    risk: number;
    commission: number;
    max_shares: number;
    margin: number;
    margin_intraday: number;
    paper: boolean;
  };
  account: {
    equity: number | null;
    ret_pct: number | null;
    cash: number | null;
    open_positions: number;
    books_net: number;
    books_ret_pct: number;
    commissions: number;
    trades: number;
    unreal: number;
  };
  bench: { SPY?: number; QQQ?: number };
  curve: { dates: string[]; account: (number | null)[]; SPY: (number | null)[]; QQQ: (number | null)[] };
  rows: Row[];
  info_stale: string[];
  phase?: PhaseMeta;
  alerts?: Alert[];
  earnings?: EarningsStatus | null;
  fixes?: Fix[];
  split?: Split | null;
}

/** A dated correction of the bot: the results before and after it are shown apart. */
export interface Fix {
  date: string;
  title: string;
  items: string[];
  touched: boolean | null;
}
export interface Split {
  date: string;
  before: Agg;
  after: Agg;
}

/** One phase of the forward test (data/phases.json; each phase has its own data/<id>/ folder). */
export interface PhaseMeta {
  n: number;
  id: string;
  label: string;
  start: string;
  min_end: string | null;
  frozen: boolean;
  end: string | null;
  n_days?: number;
  last_day?: string;
  ret_pct?: number;
  name?: string;
  active?: boolean;
  account_pct?: number | null;
  spy_pct?: number | null;
  n_strategies?: number;
  trades?: number;
  curve?: { dates: string[]; account: (number | null)[]; SPY: (number | null)[] };
}

// ------------------------------------------------------------------ data/status.json (site_status.py)
export interface Finding {
  code: string;
  title: string;
  text: string;
}
export interface StageState {
  id: string;
  name: string;
  day: string;
  status: "ok" | "fault";
  result: { usd: number | null; pct: number | null; closed: number; closed_usd: number } | null;
  faults: Finding[];
  infos: Finding[];
  live?: Finding[];
  new?: boolean;
}
export interface Decision {
  id: string;
  title: string;
  why: string;
  options: string[];
  recommend: string;
  stage: string | null;
  urgent: boolean;
  since: string;
}
export interface StatusDoc {
  date: string;
  updated: string;
  updated_utc: string;
  status: "ok" | "fault";
  headline: string;
  complete: boolean;
  stages: StageState[];
  spy_pct: number | null;
  decisions: Decision[];
  live: { day: string | null };
  sessions: { day: string; open_utc: string; close_utc: string; due_utc: string; alive_by_utc: string }[];
}
export interface HealthDay {
  day: string;
  stages: { stage: string; name: string; status: "ok" | "fault"; faults: Finding[]; infos: Finding[]; result: StageState["result"] }[];
}

export interface PhasesDoc {
  current: string;
  phases: PhaseMeta[];
}

/** A trade held back for review (a fill far from the market) or a correction of the fill audit. */
export interface Alert {
  day: string;
  strategy: string;
  symbol: string;
  kind: "price" | "corrected" | string;
  open: boolean;
  resolution: string | null;
  detail: Record<string, unknown>;
}

export interface RulesDoc {
  phase: number;
  title: string;
  sections: { title: string; items: string[] }[];
}

export interface Trade {
  id: number;
  d: string;
  t_in: string;
  d_out: string;
  t_out: string;
  sym: string;
  dir: number;
  qty: number;
  px_in: number;
  px_out: number;
  stop: number | null;
  target: number | null;
  gross: number;
  comm: number;
  net: number;
  r: number | null;
  r_g: number | null;
  risk: number | null;
  reason: string;
  mins: number | null;
  sess: number | null;
  sized: string;
  late: boolean;
  leg: string | null;
}

export interface Agg {
  n: number;
  pnl: number;
  win_pct: number | null;
  avg_r: number | null;
  label?: string;
}

export interface Stats {
  n: number;
  pnl: number;
  ret_pct: number;
  total_r: number;
  avg_r: number | null;
  avg_r_gross: number | null;
  sd_r: number | null;
  t: number | null;
  win_pct: number | null;
  pf: number | null;
  pf_inf: boolean;
  max_dd: number;
  max_dd_pct: number;
  long: number;
  short: number;
  commissions: number;
  slippage: number;
  exposure: number;
  open: number;
  verdict: string;
  n_shrunk: number;
  pct_shrunk: number | null;
  n_cap_missed: number;
  missed: number;
  missed_money: number;
  missed_system: number;
  skip_rule: number;
  bt_pnl: number;
  bt_n: number;
  gap_through: number;
  days_in: number;
  weeks_up: number;
  weeks_down: number;
  n_need: number | null;
}

export interface Extra {
  avg_win: number | null;
  avg_loss: number | null;
  best: number | null;
  worst: number | null;
  expectancy: number | null;
  payoff: number | null;
  streaks: { max_win: number; max_loss: number; current: number };
  max_gross: number;
  cap_x: number;
  max_margin_x: number;
  gross_total: number;
  unreal: number;
}

export interface OpenPos {
  sym: string;
  dir: number;
  qty: number;
  px_in: number;
  d: string;
  stop: number | null;
  target: number | null;
  last: number | null;
  last_d: string | null;
  unreal: number | null;
}

export interface StrategyDoc {
  name: string;
  label: string;
  kind: Kind;
  variant: string;
  start: string;
  base: string | null;
  info: {
    one_liner: string | null;
    idea: string | null;
    entry: string[] | null;
    exit: string[] | null;
    side: string | null;
    timeframe: string | null;
    universe: string | null;
  };
  info_ok: boolean;
  fidelity?: Fidelity | null;
  risk: string[];
  stats: Stats;
  extra: Extra;
  curve: {
    dates: string[];
    pnl: number[];
    pct: number[];
    dd: number[];
    dd_pct: number[];
    SPY: (number | null)[];
    QQQ: (number | null)[];
  };
  sides: { long?: Agg; short?: Agg };
  weekdays: Agg[];
  symbols: Agg[];
  holds: Agg[];
  r_hist: { label: string; n: number }[];
  daily: { d: string; pnl: number; pct: number; n: number }[];
  weeks: { week: string; pnl: number; pct: number; n: number }[];
  open: OpenPos[];
  trades: Trade[];
  fixes?: Fix[];
  split?: Split | null;
}

export interface FeedStrat {
  name: string;
  label: string;
  n: number;
  pnl: number;
}
export interface FeedTrade {
  strategy: string;
  label: string;
  sym: string;
  dir: number;
  net: number;
  r: number | null;
}
export interface FeedItem {
  kind: "daily" | "weekly";
  id: string;
  day: string;
  day_no?: number;
  week_start?: string;
  n_sessions?: number;
  complete?: boolean;
  report: string | null;
  pnl: number;
  n: number;
  wins: number;
  n_strats: number;
  acct: number | null;
  acct_pct: number | null;
  equity: number | null;
  SPY: number | null;
  QQQ: number | null;
  best: FeedStrat | null;
  worst: FeedStrat | null;
  best_trade: FeedTrade | null;
  worst_trade: FeedTrade | null;
  strats: FeedStrat[];
}

export interface ReportIndex {
  reports: { id: string; kind: "daily" | "weekly"; day: string; title: string }[];
}

export interface SiteConfig {
  status_badges: boolean;
  push_key?: string;
}
