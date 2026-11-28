import * as React from "react";
import { ArrowDown, ArrowUp, Search, X } from "lucide-react";
import type { Trade } from "@/lib/types";
import { dayFull, dayShort, dirText, holdText, money, pct, price, rMult } from "@/lib/format";
import { cn, tone } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Empty, Num, Segmented } from "./bits";

type SortKey = "date" | "pnl" | "r" | "sym";
type Dir = "all" | "long" | "short";
type Res = "all" | "win" | "loss";

const pctOf = (t: Trade) => (t.px_in && t.qty ? (100 * t.net) / (t.px_in * t.qty) : null);

function DirBadge({ d }: { d: number }) {
  return (
    <Badge variant={d > 0 ? "gain" : "loss"} className="gap-0.5 px-1.5">
      {d > 0 ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />}
      {dirText(d)}
    </Badge>
  );
}

export function TradesView({ trades, swing }: { trades: Trade[]; swing: boolean }) {
  const [q, setQ] = React.useState("");
  const [dir, setDir] = React.useState<Dir>("all");
  const [res, setRes] = React.useState<Res>("all");
  const [sort, setSort] = React.useState<{ k: SortKey; desc: boolean }>({ k: "date", desc: true });

  const rows = React.useMemo(() => {
    const qq = q.trim().toUpperCase();
    const xs = trades.filter(
      (t) =>
        (!qq || t.sym.includes(qq)) &&
        (dir === "all" || (dir === "long" ? t.dir > 0 : t.dir < 0)) &&
        (res === "all" || (res === "win" ? t.net > 0 : t.net <= 0)),
    );
    const key = (t: Trade): number | string =>
      sort.k === "date" ? `${t.d_out || t.d} ${t.t_out}` : sort.k === "pnl" ? t.net : sort.k === "r" ? (t.r ?? -99) : t.sym;
    return [...xs].sort((a, b) => {
      const A = key(a);
      const B = key(b);
      const c = A < B ? -1 : A > B ? 1 : 0;
      return sort.desc ? -c : c;
    });
  }, [trades, q, dir, res, sort]);

  const total = rows.reduce((a, t) => a + t.net, 0);
  const setK = (k: SortKey) => setSort((s) => ({ k, desc: s.k === k ? !s.desc : k !== "sym" }));
  const SortBtn = ({ k, children, className }: { k: SortKey; children: React.ReactNode; className?: string }) => (
    <button onClick={() => setK(k)} className={cn("inline-flex cursor-pointer items-center gap-0.5 hover:text-foreground", className)}>
      {children}
      {sort.k === k && (sort.desc ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />)}
    </button>
  );

  if (!trades.length) return <Empty>עוד אין טריידים סגורים לאסטרטגיה הזאת.</Empty>;

  return (
    <div>
      {/* filters: one row above the list */}
      <div className="mb-3 flex flex-wrap items-center gap-2" data-noswipe>
        <div className="relative min-w-0 flex-1 basis-40">
          <Search className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 text-faint" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="חיפוש מניה"
            dir="rtl"
            className="h-9 w-full rounded-xl border border-border bg-surface pr-9 pl-8 text-sm outline-none placeholder:text-faint focus:border-primary/50"
          />
          {q && (
            <button onClick={() => setQ("")} className="absolute top-1/2 left-2 -translate-y-1/2 cursor-pointer text-faint" aria-label="ניקוי">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <Segmented<Dir>
          value={dir}
          onChange={setDir}
          options={[
            { value: "all", label: "הכול" },
            { value: "long", label: "לונג" },
            { value: "short", label: "שורט" },
          ]}
        />
        <Segmented<Res>
          value={res}
          onChange={setRes}
          options={[
            { value: "all", label: "הכול" },
            { value: "win", label: "רווח" },
            { value: "loss", label: "הפסד" },
          ]}
        />
      </div>
      <div className="mb-2 flex items-center justify-between text-[0.78rem] text-muted">
        <span>
          <Num>{rows.length}</Num> טריידים · סה״כ <Num className={cn("font-semibold", tone(total))}>{money(total)}</Num>
        </span>
        {/* mobile sort */}
        <div className="flex items-center gap-2 md:hidden">
          <span className="text-faint">מיון:</span>
          <SortBtn k="date">תאריך</SortBtn>
          <SortBtn k="pnl">רווח</SortBtn>
          <SortBtn k="r">R</SortBtn>
        </div>
      </div>

      {!rows.length && <Empty>אין טריידים שמתאימים לסינון.</Empty>}

      {/* mobile: cards */}
      <div className="space-y-2 md:hidden">
        {rows.map((t) => (
          <Card key={t.id} className="p-3.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-base font-bold">
                  <Num>{t.sym}</Num>
                </span>
                <DirBadge d={t.dir} />
              </div>
              <div className="text-left">
                <Num className={cn("block text-base font-bold", tone(t.net))}>{money(t.net)}</Num>
                <Num className={cn("block text-[0.72rem]", tone(t.net))}>
                  {pct(pctOf(t))} · {rMult(t.r)}
                </Num>
              </div>
            </div>
            <div className="mt-2.5 grid grid-cols-3 gap-2 text-[0.72rem]">
              <div>
                <div className="text-faint">כניסה</div>
                <Num className="font-medium">{price(t.px_in)}</Num>
                <div className="text-faint">
                  <Num>
                    {dayShort(t.d)} {t.t_in}
                  </Num>
                </div>
              </div>
              <div>
                <div className="text-faint">יציאה</div>
                <Num className="font-medium">{price(t.px_out)}</Num>
                <div className="text-faint">
                  <Num>
                    {dayShort(t.d_out || t.d)} {t.t_out}
                  </Num>
                </div>
              </div>
              <div>
                <div className="text-faint">כמות</div>
                <Num className="font-medium">{t.qty}</Num>
                <div className="text-faint">{holdText(t.mins, t.sess, swing)}</div>
              </div>
            </div>
            <div className="mt-2 flex items-center gap-1.5 text-[0.7rem] text-faint">
              <span>יציאה: {t.reason}</span>
              {t.sized.startsWith("shrunk") && <Badge variant="warn">הוקטן לתקרה</Badge>}
              {t.leg && <Badge variant="outline">{t.leg.toUpperCase()}</Badge>}
            </div>
          </Card>
        ))}
      </div>

      {/* desktop: table */}
      {!!rows.length && (
        <Card className="hidden overflow-hidden md:block">
          <div className="overflow-x-auto">
            <table className="w-full text-[0.82rem] tnum">
              <thead className="bg-surface-2 text-[0.75rem] text-muted">
                <tr className="[&>th]:px-3 [&>th]:py-2.5 [&>th]:text-start [&>th]:font-medium [&>th]:whitespace-nowrap">
                  <th>
                    <SortBtn k="date">תאריך</SortBtn>
                  </th>
                  <th>
                    <SortBtn k="sym">מניה</SortBtn>
                  </th>
                  <th>כיוון</th>
                  <th>כניסה</th>
                  <th>יציאה</th>
                  <th>כמות</th>
                  <th>החזקה</th>
                  <th>
                    <SortBtn k="pnl">רווח $</SortBtn>
                  </th>
                  <th>%</th>
                  <th>
                    <SortBtn k="r">R</SortBtn>
                  </th>
                  <th>סיבת יציאה</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((t) => (
                  <tr key={t.id} className="border-t border-border transition-colors hover:bg-surface-2/50 [&>td]:px-3 [&>td]:py-2.5 [&>td]:whitespace-nowrap">
                    <td>
                      <Num>{dayFull(t.d)}</Num>
                      <span className="ms-1.5 text-faint">
                        <Num>{t.t_in}</Num>
                      </span>
                    </td>
                    <td className="font-semibold">
                      <Num>{t.sym}</Num>
                    </td>
                    <td>
                      <DirBadge d={t.dir} />
                    </td>
                    <td>
                      <Num>{price(t.px_in)}</Num>
                    </td>
                    <td>
                      <Num>{price(t.px_out)}</Num>
                      {t.d_out && t.d_out !== t.d && (
                        <span className="ms-1.5 text-faint">
                          <Num>{dayShort(t.d_out)}</Num>
                        </span>
                      )}
                    </td>
                    <td>
                      <Num>{t.qty}</Num>
                    </td>
                    <td className="text-muted">{holdText(t.mins, t.sess, swing)}</td>
                    <td className={cn("font-semibold", tone(t.net))}>
                      <Num>{money(t.net)}</Num>
                    </td>
                    <td className={tone(t.net)}>
                      <Num>{pct(pctOf(t))}</Num>
                    </td>
                    <td className={tone(t.r)}>
                      <Num>{rMult(t.r)}</Num>
                    </td>
                    <td className="text-muted">
                      {t.reason}
                      {t.sized.startsWith("shrunk") && (
                        <Badge variant="warn" className="ms-1.5">
                          הוקטן
                        </Badge>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
      <p className="mt-2 text-[0.72rem] text-faint">רווח אחרי עמלה של $1.50 לכל פקודה. % = הרווח הנקי ביחס לסכום שהושקע בכניסה.</p>
    </div>
  );
}
