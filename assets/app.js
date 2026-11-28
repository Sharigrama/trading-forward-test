/* The forward-test dashboard: a static page over data/*.json (written by export.py after every trading day). */
(function () {
  "use strict";
  var $app = document.getElementById("app");
  var S = null;                         // summary.json
  var cache = {};
  var ver = "";

  // ------------------------------------------------------------ formatting
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function n2(x, d) { return Number(x).toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }); }
  function cls(x) { return x == null || Math.abs(x) < 1e-9 ? "" : (x > 0 ? "pos" : "neg"); }
  function usd(x, sign, d) {
    if (x == null) return "<span class='num'>-</span>";
    d = d == null ? 2 : d;
    var s = (sign && x > 0 ? "+" : x < 0 ? "-" : "") + "$" + n2(Math.abs(x), d);
    return "<span class='num" + (sign ? " " + cls(x) : "") + "'>" + s + "</span>";
  }
  function pct(x, sign, d) {
    if (x == null) return "<span class='num'>-</span>";
    d = d == null ? 2 : d;
    var s = (sign && x > 0 ? "+" : x < 0 ? "-" : "") + n2(Math.abs(x), d) + "%";
    return "<span class='num" + (sign ? " " + cls(x) : "") + "'>" + s + "</span>";
  }
  function num(x, d, sign) {
    if (x == null) return "<span class='num'>-</span>";
    var s = (sign && x > 0 ? "+" : x < 0 ? "-" : "") + n2(Math.abs(x), d == null ? 2 : d);
    return "<span class='num" + (sign ? " " + cls(x) : "") + "'>" + s + "</span>";
  }
  function rr(x) { return x == null ? "<span class='num'>-</span>" : "<span class='num " + cls(x) + "'>" + (x > 0 ? "+" : x < 0 ? "-" : "") + n2(Math.abs(x), 2) + "R</span>"; }
  function plain(x, d) { return x == null ? "-" : n2(x, d == null ? 2 : d); }
  function dm(iso) { if (!iso) return ""; var p = iso.split("-"); return p[2] + "." + p[1]; }
  function dmy(iso) { if (!iso) return ""; var p = iso.split("-"); return p[2] + "." + p[1] + "." + p[0]; }
  function pf(row) { return row.pf_inf ? "<span class='num'>∞</span>" : num(row.pf, 2); }
  function holdTxt(t) {
    if (t.sess) return t.sess + (t.sess === 1 ? " יום" : " ימים");
    if (t.mins == null) return "-";
    if (t.mins < 60) return Math.round(t.mins) + " דק'";
    return n2(t.mins / 60, 1) + " ש'";
  }
  var KIND = { intraday: "יומית", swing: "סווינג" };

  // ------------------------------------------------------------ the glossary (a tooltip on every number)
  var TIPS = {
    equity: "שווי החשבון כפי ש-Alpaca מדווחת בסוף יום המסחר האחרון: מזומן + שווי הפוזיציות הפתוחות. בחשבון הדמו אין עמלה על פקודות, אבל Alpaca מנכה עמלות רגולציה קטנות.",
    acct_ret: "שינוי שווי החשבון מאז ההתחלה ($100,000), באחוזים.",
    bench: "כמה הייתם מרוויחים אם הייתם קונים את המדד ביום שלפני תחילת הבדיקה ומחזיקים עד היום (קנה והחזק).",
    books: "סכום הרווח הנקי של כל הטריידים הסגורים של כל האסטרטגיות, אחרי עמלה של $1.50 לכל פקודה (העמלה של הברוקר שלך). זה המספר שמשקף מסחר אמיתי.",
    comm: "סך העמלות המחושבות: $1.50 לכל פקודה שהתמלאה (עד 200 מניות לפקודה), כלומר $3 לטרייד רגיל. כבר מנוכות מהרווח הנקי.",
    trades: "מספר הטריידים הסגורים (כניסה ויציאה). טרייד פתוח נספר רק אחרי שהוא נסגר.",
    days: "ימי מסחר שבהם המערכת רצה מאז תחילת הבדיקה.",
    open: "פוזיציות שעדיין פתוחות (רק באסטרטגיות סווינג; היומיות נסגרות עד סוף היום).",
    ret: "רווח או הפסד נטו (אחרי עמלות) של הטריידים הסגורים. באחוזים – ביחס לתקציב של האסטרטגיה (100 אלף חלקי 23 = $4,348).",
    win: "אחוז ההצלחה: כמה מהטריידים הסתיימו ברווח (אחרי עמלות).",
    pf: "Profit factor: סך הרווחים חלקי סך ההפסדים. מעל 1 – האסטרטגיה מרוויחה; מתחת ל-1 – מפסידה. ∞ = עדיין לא היה הפסד.",
    dd: "Max drawdown: הירידה הגדולה ביותר מהשיא לשפל ברווח המצטבר (לפי ימים). מראה כמה כואב היה הרגע הגרוע ביותר.",
    n: "מספר הטריידים הסגורים.",
    r: "R = הרווח של הטרייד חלקי הסכום שהיה בסיכון (הכמות × המרחק לסטופ). ‎+1R = הרווחת כמו שסיכנת, ‎-1R = הפסדת את כל הסיכון. ככה משווים בין טריידים בגדלים שונים.",
    r_g: "R ממוצע לפני העמלות. ההפרש מול 'אחרי עמלות' מראה כמה העמלות אוכלות מהיתרון.",
    t: "מדד סטטיסטי: כמה היתרון הממוצע בולט ביחס לרעש. 2 ומעלה = סימן ראשון ליתרון אמיתי ולא מזל. עם מעט טריידים זה עוד לא אומר הרבה.",
    verdict: "הכרעה לפי הכלל שקבעת: לפני חודשיים של בדיקה תמיד 'עוד לא מספיק נתונים'. 'יש היתכנות' = לפחות 20 טריידים, t ≥ 2, Profit factor מעל 1, וטריידים בלפחות 2 שבועות עלייה ו-2 שבועות ירידה של SPY.",
    curve: "הרווח המצטבר (נטו, לפי יום הסגירה) באחוזים מהתקציב של האסטרטגיה, מול SPY ו-QQQ באותם ימים (קנה והחזק). כל הקווים מתחילים מ-0.",
    ddchart: "כמה הרווח המצטבר נמצא מתחת לשיא הקודם שלו, בכל יום. 0 = בשיא.",
    sides: "התוצאות של טריידים בלונג (קנייה, מרוויח כשהמחיר עולה) מול שורט (מכירה בחסר, מרוויח כשהמחיר יורד).",
    weekday: "הרווח הנקי לפי יום הכניסה בשבוע.",
    symbol: "הרווח הנקי לפי נייר ערך.",
    hold: "הרווח הנקי לפי משך ההחזקה של הטרייד.",
    heat: "הרווח הנקי בכל יום מסחר, באחוזים מהתקציב. כחול = רווח, אדום = הפסד, אפור = יום בלי טריידים סגורים.",
    weeks: "הרווח הנקי בכל שבוע (שבוע מתחיל ביום שני).",
    avgwl: "רווח ממוצע בטרייד מרוויח מול הפסד ממוצע בטרייד מפסיד, והטרייד הטוב והגרוע ביותר.",
    expect: "תוחלת: הרווח הממוצע לטרייד (כולל מרוויחים ומפסידים), אחרי עמלות.",
    payoff: "יחס רווח/הפסד: הרווח הממוצע בטרייד מרוויח חלקי ההפסד הממוצע בטרייד מפסיד.",
    streak: "הרצף הארוך ביותר של טריידים מרוויחים או מפסידים ברצף, והרצף הנוכחי.",
    expo: "חשיפה ממוצעת: שווי הפוזיציות × זמן ההחזקה, חלקי התקציב והימים. 100% = כל התקציב מושקע כל הזמן.",
    margin: "השימוש המקסימלי במרג'ין: הסכום הגדול ביותר שהיה בפוזיציות פתוחות בבת אחת, ביחס לתקציב (פי X). התקרה: פי 4 ביומיות, פי 2 בסווינג.",
    shrunk: "סיגנלים שנכנסו בכמות קטנה מהמתוכנן כי לא היה מקום בתקרת המרג'ין, או שנחתכו ל-200 מניות.",
    missed: "סיגנלים שלא נשלחו: 'כסף' = תקרת המרג'ין או כמות קטנה מדי; 'מערכת' = נדחה, פג תוקף, איחור, אין שורט על המניה. 'לפי הכלל' = האסטרטגיה עצמה מדלגת (גם בבקטסט).",
    rhist: "התפלגות התוצאות ב-R: כמה טריידים הסתיימו בכל טווח.",
    bt: "הרווח של הבקטסט על אותם ימים בדיוק (אותו קוד, נתוני SIP אחרי הסגירה). הפער מראה את ההשפעה של מילויים, החלקה ונתונים בזמן אמת.",
    slip: "החלקה: מחיר המילוי בפועל מול המחיר התיאורטי, בדולרים. חיובי = שילמת יותר מהתיאוריה.",
    need: "כמה טריידים צריך כדי ש-t יגיע ל-2 אם הממוצע וסטיית התקן יישארו כמו עכשיו.",
    acct_curve: "השינוי באחוזים מאז ההתחלה. 'החשבון כולו' = שווי החשבון ב-Alpaca. כל אסטרטגיה – הרווח הנקי המצטבר שלה באחוזים מהתקציב שלה. אפשר לבחור איזו אסטרטגיה להדגיש.",
    unreal: "רווח או הפסד על הנייר בפוזיציות שעדיין פתוחות, לפי מחיר הסגירה האחרון. עוד לא נכלל בתשואה."
  };
  function tip(k) { return TIPS[k] ? "<button class='tip' type='button' data-tip='" + k + "' aria-label='הסבר'>?</button>" : ""; }
  var bubble = null;
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".tip");
    if (bubble) { bubble.remove(); bubble = null; }
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    bubble = document.createElement("div");
    bubble.className = "bubble";
    bubble.setAttribute("role", "tooltip");
    bubble.textContent = TIPS[b.getAttribute("data-tip")] || "";
    document.body.appendChild(bubble);
    var r = b.getBoundingClientRect(), w = Math.min(280, window.innerWidth - 32);
    bubble.style.maxWidth = w + "px";
    var left = r.left + r.width / 2 - bubble.offsetWidth / 2;
    left = Math.max(16, Math.min(left, window.innerWidth - bubble.offsetWidth - 16));
    bubble.style.left = left + window.scrollX + "px";
    bubble.style.top = r.bottom + window.scrollY + 6 + "px";
  }, true);
  window.addEventListener("scroll", function () { if (bubble) { bubble.remove(); bubble = null; } }, { passive: true });

  // ------------------------------------------------------------ data
  function get(path) {
    var url = path + (ver ? "?v=" + encodeURIComponent(ver) : "");
    if (cache[url]) return Promise.resolve(cache[url]);
    return fetch(url, { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error(r.status + " " + path);
      return r.json();
    }).then(function (j) { cache[url] = j; return j; });
  }
  function loadSummary() {
    return fetch("data/summary.json?t=" + Date.now(), { cache: "no-store" }).then(function (r) { return r.json(); })
      .then(function (j) { S = j; ver = j.updated_utc; header(); return j; });
  }
  function header() {
    var up = document.getElementById("updated");
    var age = (Date.now() - Date.parse(S.updated_utc)) / 36e5;
    var stale = age > 80 ? " <span class='stale'>(לא עודכן כבר " + Math.round(age / 24) + " ימים)</span>" : "";
    up.innerHTML = "<span class='dot'></span>עודכן לאחרונה: <span class='num'>" + esc(S.updated_il) + "</span> (שעון ישראל) · נתונים עד יום המסחר <span class='num'>" + dmy(S.last_day) + "</span>" + stale;
  }

  // ------------------------------------------------------------ charts
  function niceTicks(lo, hi, n) {
    if (lo === hi) { lo -= 1; hi += 1; }
    var span = hi - lo, step = Math.pow(10, Math.floor(Math.log10(span / n))), err = span / n / step;
    if (err >= 7.5) step *= 10; else if (err >= 3) step *= 5; else if (err >= 1.5) step *= 2;
    var a = Math.floor(lo / step) * step, b = Math.ceil(hi / step) * step, out = [];
    for (var v = a; v <= b + step / 2; v += step) out.push(Math.round(v / step) * step);
    return out;
  }
  function css(v) { return getComputedStyle(document.documentElement).getPropertyValue(v).trim() || v; }

  /* opts: {dates, series: [{name, color, values, ctx, area}], fmt, height} */
  function lineChart(host, opts) {
    var draw = function () {
      var W = Math.max(280, host.clientWidth), H = opts.height || (W < 500 ? 210 : 260);
      var m = { l: 44, r: 12, t: 10, b: 24 };
      var all = [];
      opts.series.forEach(function (s) { s.values.forEach(function (v) { if (v != null) all.push(v); }); });
      all.push(0);
      var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all);
      var ticks = niceTicks(lo, hi, 4), y0 = ticks[0], y1 = ticks[ticks.length - 1];
      var n = opts.dates.length;
      var X = function (i) { return m.l + (n <= 1 ? 0 : i * (W - m.l - m.r) / (n - 1)); };
      var Y = function (v) { return m.t + (y1 - v) * (H - m.t - m.b) / (y1 - y0 || 1); };
      var s = "<svg viewBox='0 0 " + W + " " + H + "' width='" + W + "' height='" + H + "' role='img' aria-label='" + esc(opts.label || "גרף") + "'>";
      s += "<g class='axis'>";
      ticks.forEach(function (t) {
        s += "<line x1='" + m.l + "' x2='" + (W - m.r) + "' y1='" + Y(t) + "' y2='" + Y(t) + "' stroke='" + (t === 0 ? css("--axis") : css("--grid")) + "' stroke-width='1'/>";
        s += "<text x='" + (m.l - 6) + "' y='" + (Y(t) + 4) + "' text-anchor='end'>" + opts.fmt(t) + "</text>";
      });
      var every = Math.max(1, Math.ceil(n / (W < 500 ? 5 : 9)));
      for (var i = 0; i < n; i++) {
        if (i % every && i !== n - 1) continue;
        if (i !== n - 1 && n - 1 - i < every * 0.6) continue;
        s += "<text x='" + X(i) + "' y='" + (H - 6) + "' text-anchor='middle'>" + dm(opts.dates[i]) + "</text>";
      }
      s += "</g>";
      var order = opts.series.slice().sort(function (a, b) { return (b.ctx ? 1 : 0) - (a.ctx ? 1 : 0); });
      order.forEach(function (se) {
        var d = "", pen = false, first = null, last = null;
        se.values.forEach(function (v, i) {
          if (v == null) { pen = false; return; }
          d += (pen ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1);
          pen = true; if (first == null) first = i; last = i;
        });
        if (!d) return;
        var col = css(se.color);
        if (se.area && first != null) {
          s += "<path d='" + d + "L" + X(last).toFixed(1) + " " + Y(0) + "L" + X(first).toFixed(1) + " " + Y(0) + "Z' fill='" + col + "' fill-opacity='0.12' stroke='none'/>";
        }
        s += "<path d='" + d + "' fill='none' stroke='" + col + "' stroke-width='" + (se.ctx ? 1.25 : 2) + "' stroke-linejoin='round' stroke-linecap='round'" + (se.ctx ? " opacity='0.9'" : "") + "/>";
        if (!se.ctx && last != null) s += "<circle cx='" + X(last) + "' cy='" + Y(se.values[last]) + "' r='4' fill='" + col + "' stroke='" + css("--surface") + "' stroke-width='2'/>";
      });
      s += "<g class='hov'></g><rect x='" + m.l + "' y='0' width='" + (W - m.l - m.r) + "' height='" + H + "' fill='transparent' class='ov'/></svg>";
      host.innerHTML = s + "<div class='ttip'></div>";
      var svg = host.querySelector("svg"), hov = host.querySelector(".hov"), tt = host.querySelector(".ttip");
      var show = function (ev) {
        var r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) * W / r.width;
        var i = Math.round((x - m.l) / ((W - m.l - m.r) / Math.max(1, n - 1)));
        i = Math.max(0, Math.min(n - 1, i));
        var g = "<line x1='" + X(i) + "' x2='" + X(i) + "' y1='" + m.t + "' y2='" + (H - m.b) + "' stroke='" + css("--axis") + "'/>";
        var rows = "";
        opts.series.forEach(function (se) {
          if (se.ctx) return;
          var v = se.values[i];
          if (v == null) return;
          g += "<circle cx='" + X(i) + "' cy='" + Y(v) + "' r='4' fill='" + css(se.color) + "' stroke='" + css("--surface") + "' stroke-width='2'/>";
          rows += "<div><span class='sw' style='background:" + css(se.color) + "'></span>" + esc(se.name) + ": <b>" + opts.tipFmt(v) + "</b></div>";
        });
        hov.innerHTML = g;
        tt.innerHTML = "<div class='muted'>" + dmy(opts.dates[i]) + "</div>" + rows;
        tt.style.display = "block";
        var px = X(i) * r.width / W, w = tt.offsetWidth;
        var left = px + 12 + w > r.width ? px - 12 - w : px + 12;
        tt.style.left = Math.max(0, left) + "px";
        tt.style.top = "4px";
      };
      var hide = function () { hov.innerHTML = ""; tt.style.display = "none"; };
      var ov = host.querySelector(".ov");
      ov.addEventListener("pointermove", show);
      ov.addEventListener("pointerdown", show);
      ov.addEventListener("pointerleave", hide);
    };
    draw();
    host._redraw = draw;
  }
  var resizeT = null;
  window.addEventListener("resize", function () {
    clearTimeout(resizeT);
    resizeT = setTimeout(function () { document.querySelectorAll(".chart").forEach(function (c) { if (c._redraw) c._redraw(); }); }, 150);
  });
  function legend(items) {
    return "<div class='legend'>" + items.map(function (it) { return "<span><i style='background:" + css(it.color) + "'></i>" + esc(it.name) + "</span>"; }).join("") + "</div>";
  }

  /* a diverging bar list: items [{label, sub, value, text}] */
  function barList(items, opt) {
    opt = opt || {};
    if (!items.length) return "<p class='muted small'>אין נתונים עדיין.</p>";
    var mx = Math.max.apply(null, items.map(function (x) { return Math.abs(x.value || 0); })) || 1;
    return "<div class='bars'>" + items.map(function (x) {
      var w = Math.abs(x.value || 0) / mx * (opt.single ? 100 : 50);
      var f = opt.single ? "<span class='fill' style='width:" + w + "%'></span>"
        : "<span class='fill " + ((x.value || 0) >= 0 ? "p" : "n") + "' style='width:" + w + "%'></span>";
      return "<div class='bar" + (opt.single ? " vbar" : "") + "' title='" + esc(x.title || "") + "'><span class='lab'>" + esc(x.label) + (x.sub ? " <small>" + esc(x.sub) + "</small>" : "") + "</span><span class='trk'>" + f + "</span><span class='val'>" + x.text + "</span></div>";
    }).join("") + "</div>";
  }

  /* a sortable table: cols [{k, h, f(row) -> html, v(row) -> sort value, cls}] */
  function table(host, cols, rows, sortK, dir) {
    var st = { k: sortK, d: dir || -1 };
    var draw = function () {
      var col = cols.filter(function (c) { return c.k === st.k; })[0];
      var rs = rows.slice();
      if (col) rs.sort(function (a, b) {
        var x = col.v ? col.v(a) : a[col.k], y = col.v ? col.v(b) : b[col.k];
        if (x == null) return 1; if (y == null) return -1;
        return (x > y ? 1 : x < y ? -1 : 0) * st.d;
      });
      var h = "<div class='tw'><table><thead><tr>" + cols.map(function (c) {
        return "<th class='sort" + (c.k === st.k ? (st.d > 0 ? " asc" : " desc") : "") + "' data-k='" + c.k + "'>" + c.h + "</th>";
      }).join("") + "</tr></thead><tbody>";
      h += rs.length ? rs.map(function (r) { return "<tr>" + cols.map(function (c) { return "<td" + (c.cls ? " class='" + c.cls + "'" : "") + ">" + (c.f ? c.f(r) : esc(r[c.k])) + "</td>"; }).join("") + "</tr>"; }).join("")
        : "<tr><td colspan='" + cols.length + "' class='muted'>אין טריידים להצגה.</td></tr>";
      host.innerHTML = h + "</tbody></table></div>";
      host.querySelectorAll("th.sort").forEach(function (th) {
        th.addEventListener("click", function () {
          var k = th.getAttribute("data-k");
          st.d = st.k === k ? -st.d : -1; st.k = k; draw();
        });
      });
    };
    draw();
    return function (newRows) { rows = newRows; draw(); };
  }

  // ------------------------------------------------------------ pages
  function setTab(t) { document.querySelectorAll("#tabs a").forEach(function (a) { a.classList.toggle("on", a.getAttribute("data-tab") === t); }); }

  function home() {
    setTab("home");
    var A = S.account, B = S.bench;
    var h = "<section class='card'>";
    h += "<div class='hero-label'>שווי החשבון (Alpaca, דמו) " + tip("equity") + "</div>";
    h += "<div class='hero'>" + usd(A.equity, false) + "</div>";
    h += "<div class='hero-d'>" + pct(A.ret_pct, true) + " מאז " + dmy(S.start) + " " + tip("acct_ret") + "</div>";
    h += "<div class='vs'><span>באותה תקופה: SPY <b>" + pct(B.SPY, true) + "</b></span><span>QQQ <b>" + pct(B.QQQ, true) + "</b></span>" + tip("bench") + "</div>";
    h += "<div class='tiles'>";
    h += tile("רווח נטו של האסטרטגיות", usd(A.books_net, true), pct(A.books_ret_pct, true) + " מ-$100,000, אחרי עמלות", "books");
    h += tile("עמלות", usd(A.commissions, false), "$1.50 לפקודה", "comm");
    h += tile("טריידים סגורים", num(A.trades, 0), S.n_strategies + " אסטרטגיות", "trades");
    h += tile("ימי מסחר", num(S.n_days, 0), "מאז " + dmy(S.start), "days");
    h += tile("פוזיציות פתוחות", num(A.open_positions, 0), A.unreal ? "על הנייר: " + usd(A.unreal, true) : "", "open");
    h += "</div>";
    h += "<p class='note'>העמלות של הברוקר שלך ($1.50 לכל פקודה עד 200 מניות) כבר מחושבות בכל הנתונים של האסטרטגיות. שווי החשבון של Alpaca לא כולל אותן (בדמו אין עמלה על פקודות), ולכן הוא שונה מסכום האסטרטגיות. אסטרטגיות הסווינג נמדדות מ-" + dmy(S.swing_start) + " (התחלה מחדש אחרי תיקון פקודות הפתיחה).</p>";
    if (S.info_stale && S.info_stale.length) h += "<p class='warn'>ההגדרה של " + esc(S.info_stale.join(", ")) + " השתנתה מאז שנכתב ההסבר – צריך לבדוק אותו מחדש.</p>";
    h += "</section>";

    var waiting = S.rows.every(function (r) { return r.verdict === "עוד לא מספיק נתונים"; });
    h += "<section class='card'><h2>דירוג האסטרטגיות " + tip("verdict") + "</h2><p class='sub'>לחיצה על אסטרטגיה פותחת את הדף שלה." + (waiting ? " כרגע כל האסטרטגיות ב\"עוד לא מספיק נתונים\": הכרעה אפשרית רק אחרי חודשיים של בדיקה." : "") + "</p>";
    h += "<div class='controls'><div class='chips' id='kchips'><button class='chip on' data-k=''>הכל</button><button class='chip' data-k='intraday'>יומיות</button><button class='chip' data-k='swing'>סווינג</button></div>";
    h += "<label class='ctl'>מיון <select id='rsort'><option value='pnl'>תשואה</option><option value='win_pct'>Win rate</option><option value='pf'>Profit factor</option><option value='max_dd'>Max drawdown</option><option value='n'>טריידים</option><option value='avg_r'>R ממוצע</option></select></label></div>";
    h += "<div class='rhead'><span>תשואה " + tip("ret") + "</span><span>Win rate " + tip("win") + "</span><span>PF " + tip("pf") + "</span><span>Max DD " + tip("dd") + "</span><span>טריידים " + tip("n") + "</span></div>";
    h += "<div class='rank' id='rank'></div></section>";

    h += "<section class='card'><h2>רווח מצטבר: כל האסטרטגיות מול SPY ו-QQQ " + tip("acct_curve") + "</h2>";
    h += "<div class='controls'><label class='ctl'>להדגיש <select id='hl'></select></label></div>";
    h += "<div id='lg'></div><div class='chart' id='ch'></div>";
    h += "<p class='sub' style='margin-top:6px'>קווים אפורים: שאר האסטרטגיות. באחוזים: האסטרטגיות – מהתקציב של כל אחת; החשבון – מ-$100,000.</p></section>";
    $app.innerHTML = h;

    var kind = "", key = "pnl";
    var drawRank = function () {
      var rows = S.rows.filter(function (r) { return !kind || r.kind === kind; });
      var v = function (r) { return key === "pf" ? (r.pf_inf ? 1e9 : r.pf) : key === "max_dd" ? -r.max_dd : r[key]; };
      rows.sort(function (a, b) { var x = v(a), y = v(b); if (x == null) return 1; if (y == null) return -1; return y - x; });
      document.getElementById("rank").innerHTML = rows.map(function (r, i) {
        return "<a class='rrow' href='#/s/" + r.name + "'><div class='h'><span class='i num'>" + (i + 1) + "</span><span class='n'>" + esc(r.label) + "</span><span class='k'>" + KIND[r.kind] + "</span><span class='chev'>‹</span></div>" +
          "<div class='d'>" + esc(r.one_liner) + "</div><div class='m'>" +
          (r.n ? "<div><b class='" + cls(r.pnl) + "'>" + usd(r.pnl, true, 0) + "</b>" + pct(r.ret_pct, true, 1) + "</div>" : "<div><b>-</b>אין עדיין</div>") +
          "<div><b>" + (r.win_pct == null ? "-" : pct(r.win_pct, false, 0)) + "</b></div>" +
          "<div><b>" + (r.n ? pf(r) : "-") + "</b></div>" +
          "<div><b>" + (r.n ? usd(-r.max_dd, false, 0) : "-") + "</b>" + (r.n ? pct(-r.max_dd_pct, false, 1) : "") + "</div>" +
          "<div><b class='num'>" + r.n + "</b>" + (r.n ? "<span class='num'>" + r.long + "L / " + r.short + "S</span>" : "") + "</div>" +
          "</div></a>";
      }).join("");
    };
    document.getElementById("kchips").addEventListener("click", function (e) {
      var b = e.target.closest(".chip"); if (!b) return;
      kind = b.getAttribute("data-k");
      this.querySelectorAll(".chip").forEach(function (c) { c.classList.toggle("on", c === b); });
      drawRank();
    });
    document.getElementById("rsort").addEventListener("change", function () { key = this.value; drawRank(); });
    drawRank();

    var sel = document.getElementById("hl");
    var byRet = S.rows.slice().sort(function (a, b) { return b.pnl - a.pnl; });
    sel.innerHTML = byRet.map(function (r) { return "<option value='" + r.name + "'>" + esc(r.label) + "</option>"; }).join("");
    var drawChart = function () {
      var hl = sel.value, C = S.curve, series = [];
      S.rows.forEach(function (r) { if (r.name !== hl) series.push({ name: r.label, color: "--ctx", values: r.curve, ctx: true }); });
      var hr = S.rows.filter(function (r) { return r.name === hl; })[0];
      series.push({ name: "החשבון כולו", color: "--ink", values: C.account });
      series.push({ name: "SPY", color: "--s2", values: C.SPY });
      series.push({ name: "QQQ", color: "--s3", values: C.QQQ });
      series.push({ name: hr.label, color: "--s1", values: hr.curve });
      document.getElementById("lg").innerHTML = legend([{ name: hr.label, color: "--s1" }, { name: "SPY", color: "--s2" }, { name: "QQQ", color: "--s3" }, { name: "החשבון כולו", color: "--ink" }, { name: "שאר האסטרטגיות", color: "--ctx" }]);
      lineChart(document.getElementById("ch"), { dates: C.dates, series: series, label: "רווח מצטבר באחוזים",
        fmt: function (v) { return (v > 0 ? "+" : "") + v + "%"; }, tipFmt: function (v) { return (v > 0 ? "+" : v < 0 ? "-" : "") + n2(Math.abs(v), 2) + "%"; } });
    };
    sel.addEventListener("change", drawChart);
    drawChart();
  }
  function tile(l, v, x, t) { return "<div class='tile'><div class='l'>" + l + " " + tip(t) + "</div><div class='v'>" + v + "</div><div class='x'>" + (x || "") + "</div></div>"; }

  function strategy(name) {
    setTab("home");
    $app.innerHTML = "<div class='loading'>טוען…</div>";
    get("data/s/" + name + ".json").then(function (D) {
      var st = D.stats, ex = D.extra, I = D.info, budget = S.cfg.budget;
      var h = "<a class='back' href='#/'>› חזרה לסקירה</a>";
      h += "<section class='card'><div class='title-row'><h2>" + esc(D.label) + "</h2><span class='badge-paper'>" + KIND[D.kind] + "</span><span class='verdict'>" + esc(st.verdict) + "</span>" + tip("verdict") + "</div>";
      h += "<p class='sub' style='margin-top:6px'>נמדדת מ-" + dmy(D.start) + " · תקציב " + usd(budget, false, 0) + "</p>";
      if (!D.info_ok) h += "<p class='warn'>ההגדרה של האסטרטגיה השתנתה מאז שנכתב ההסבר הזה – יש לבדוק אותו מחדש.</p>";
      h += "<p class='idea'>" + esc(I.idea) + "</p><dl class='kv'>";
      h += "<dt>כניסה</dt><dd><ul>" + I.entry.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></dd>";
      h += "<dt>יציאה</dt><dd><ul>" + I.exit.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></dd>";
      h += "<dt>כיוון</dt><dd>" + esc(I.side) + "</dd><dt>טווח זמן</dt><dd>" + esc(I.timeframe) + "</dd><dt>נכסים</dt><dd>" + esc(I.universe) + "</dd>";
      h += "<dt>ניהול סיכון</dt><dd><ul>" + D.risk.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "</ul></dd>";
      h += "</dl><p class='muted small' style='margin-bottom:0'>ההגדרה בקוד: <span class='num'>" + esc(D.variant) + "</span></p></section>";

      h += "<section class='card'><h2>תוצאות</h2><div class='tiles'>";
      h += tile("תשואה", usd(st.pnl, true), pct(st.ret_pct, true) + " מהתקציב", "ret");
      h += tile("Win rate", st.win_pct == null ? "-" : pct(st.win_pct, false, 0), st.n + " טריידים", "win");
      h += tile("Profit factor", st.n ? pf({ pf: st.pf, pf_inf: st.pf_inf }) : "-", "", "pf");
      h += tile("Max drawdown", usd(-st.max_dd, false), pct(-st.max_dd_pct, false) + " מהתקציב", "dd");
      h += tile("טריידים", num(st.n, 0), st.long + " לונג · " + st.short + " שורט", "n");
      h += tile("R ממוצע (אחרי עמלות)", num(st.avg_r, 3, true), "סה\"כ " + rr(st.total_r), "r");
      h += tile("R ממוצע (לפני עמלות)", num(st.avg_r_gross, 3, true), "סה\"כ " + rr(st.total_r_gross), "r_g");
      h += tile("t", num(st.t, 2), st.n_need ? "נדרשים כ-" + st.n_need + " טריידים" : "", "t");
      h += tile("עמלות", usd(st.commissions, false), "כבר מנוכות", "comm");
      h += tile("בקטסט באותם ימים", usd(st.bt_pnl, true), st.bt_n + " טריידים · פער " + usd(st.gap_bt, true), "bt");
      h += "</div></section>";

      h += "<section class='card'><h2>רווח מצטבר מול SPY ו-QQQ " + tip("curve") + "</h2>";
      h += legend([{ name: D.label, color: "--s1" }, { name: "SPY", color: "--s2" }, { name: "QQQ", color: "--s3" }]) + "<div class='chart' id='c1'></div>";
      h += "<h3>Drawdown " + tip("ddchart") + "</h3><div class='chart' id='c2'></div></section>";

      h += "<section class='card'><h2>פילוחים</h2><div class='two'>";
      h += "<div><h3>לונג מול שורט " + tip("sides") + "</h3>" + sidesTable(D.sides) + "</div>";
      h += "<div><h3>לפי יום בשבוע " + tip("weekday") + "</h3>" + barList(D.weekdays.map(function (w) { return { label: w.label, sub: w.n ? "(" + w.n + ")" : "", value: w.pnl, text: w.n ? usd(w.pnl, true, 0) : "<span class='muted'>-</span>" }; })) + "</div>";
      h += "<div><h3>לפי מניה " + tip("symbol") + "</h3>" + barList(D.symbols.slice(0, 15).map(function (x) { return { label: x.label, sub: "(" + x.n + ")", value: x.pnl, text: usd(x.pnl, true, 0) }; })) + (D.symbols.length > 15 ? "<p class='muted small'>מוצגות 15 הראשונות מתוך " + D.symbols.length + " (הכל בטבלת הטריידים).</p>" : "") + "</div>";
      h += "<div><h3>לפי משך החזקה " + tip("hold") + "</h3>" + barList(D.holds.map(function (x) { return { label: x.label, sub: "(" + x.n + ")", value: x.pnl, text: usd(x.pnl, true, 0) }; })) + "</div>";
      h += "</div>";
      h += "<h3>תשואה יומית " + tip("heat") + "</h3>" + heat(D.daily);
      h += "<h3>תשואה שבועית " + tip("weeks") + "</h3>" + weeksTable(D.weeks);
      h += "<div class='two'><div><h3>רווח והפסד ממוצעים " + tip("avgwl") + "</h3><div class='tiles'>";
      h += tile("רווח ממוצע", usd(ex.avg_win, true), "הטוב ביותר: " + usd(ex.best, true), "");
      h += tile("הפסד ממוצע", usd(ex.avg_loss, true), "הגרוע ביותר: " + usd(ex.worst, true), "");
      h += tile("תוחלת לטרייד", usd(ex.expectancy, true), "", "expect");
      h += tile("יחס רווח/הפסד", num(ex.payoff, 2), "", "payoff");
      h += "</div></div><div><h3>רצפים " + tip("streak") + "</h3><div class='tiles'>";
      h += tile("רצף רווחים ארוך", num(ex.streaks.max_win, 0), "טריידים", "");
      h += tile("רצף הפסדים ארוך", num(ex.streaks.max_loss, 0), "טריידים", "");
      var cur = ex.streaks.current;
      h += tile("הרצף הנוכחי", cur ? num(Math.abs(cur), 0) : "-", cur > 0 ? "רווחים" : cur < 0 ? "הפסדים" : "", "");
      h += "</div></div></div>";
      h += "<div class='two'><div><h3>חשיפה ומרג'ין " + tip("margin") + "</h3><div class='tiles'>";
      h += tile("שימוש מקסימלי במרג'ין", "<span class='num'>×" + n2(ex.max_margin_x, 2) + "</span>", "תקרה ×" + ex.cap_x + " · " + usd(ex.max_gross, false, 0), "margin");
      h += tile("חשיפה ממוצעת", pct(100 * st.exposure, false, 1), "", "expo");
      h += tile("הוקטנו / נחתכו", "<span class='num'>" + st.n_shrunk + " / " + st.n_200 + "</span>", st.pct_shrunk == null ? "" : pct(st.pct_shrunk, false, 0) + " מהסיגנלים", "shrunk");
      h += tile("לא נשלחו", "<span class='num'>" + st.missed_money + " / " + st.missed_system + "</span>", "כסף / מערכת · " + st.skip_rule + " לפי הכלל", "missed");
      h += tile("החלקה", usd(st.slippage, true), "", "slip");
      h += "</div></div><div><h3>התפלגות R " + tip("rhist") + "</h3>" + barList(D.r_hist.map(function (x) { return { label: x.label, value: x.n, text: "<span class='num'>" + x.n + "</span>" }; }), { single: true }) + "</div></div>";
      h += "</section>";

      if (D.open.length) {
        h += "<section class='card'><h2>פוזיציות פתוחות " + tip("unreal") + "</h2><div class='tw'><table><thead><tr><th>מניה</th><th>כיוון</th><th>מאז</th><th>כמות</th><th>כניסה</th><th>סגירה אחרונה</th><th>סטופ</th><th>יעד</th><th>על הנייר</th></tr></thead><tbody>";
        h += D.open.map(function (p) { return "<tr><td>" + esc(p.sym) + "</td><td>" + (p.dir > 0 ? "לונג" : "שורט") + "</td><td class='num'>" + dm(p.d) + "</td><td class='num'>" + p.qty + "</td><td>" + num(p.px_in, 2) + "</td><td>" + num(p.last, 2) + "</td><td>" + num(p.stop, 2) + "</td><td>" + num(p.target, 2) + "</td><td>" + usd(p.unreal, true) + "</td></tr>"; }).join("");
        h += "</tbody></table></div></section>";
      }

      h += "<section class='card'><h2>כל הטריידים</h2><p class='sub'>הרווח אחרי עמלה של $1.50 לפקודה. השעות לפי ניו יורק. לחיצה על כותרת ממיינת.</p>";
      h += "<div class='controls'><input type='search' id='fs' placeholder='חיפוש מניה' aria-label='חיפוש מניה'>";
      h += "<select id='fd' aria-label='כיוון'><option value=''>כל הכיוונים</option><option value='1'>לונג</option><option value='-1'>שורט</option></select>";
      h += "<select id='fr' aria-label='תוצאה'><option value=''>כל התוצאות</option><option value='w'>רווח</option><option value='l'>הפסד</option></select>";
      h += "<span class='muted small' id='fc'></span></div><div id='tt'></div></section>";
      $app.innerHTML = h;
      window.scrollTo(0, 0);

      var C = D.curve;
      lineChart(document.getElementById("c1"), { dates: C.dates, label: "רווח מצטבר",
        series: [{ name: "SPY", color: "--s2", values: C.SPY }, { name: "QQQ", color: "--s3", values: C.QQQ }, { name: D.label, color: "--s1", values: C.pct }],
        fmt: function (v) { return (v > 0 ? "+" : "") + v + "%"; }, tipFmt: function (v) { return (v > 0 ? "+" : v < 0 ? "-" : "") + n2(Math.abs(v), 2) + "%"; } });
      lineChart(document.getElementById("c2"), { dates: C.dates, label: "Drawdown", height: 150,
        series: [{ name: "Drawdown", color: "--neg", values: C.dd, area: true }],
        fmt: function (v) { return (v < 0 ? "-$" : "$") + Math.abs(v); }, tipFmt: function (v) { return (v < 0 ? "-$" : "$") + n2(Math.abs(v), 2) + " (" + n2(v / budget * 100, 2) + "%)"; } });

      var cols = [
        { k: "d", h: "תאריך", f: function (t) { return "<span class='num'>" + dmy(t.d) + "</span>" + (t.d_out && t.d_out !== t.d ? "<div class='muted small num'>עד " + dm(t.d_out) + "</div>" : ""); }, v: function (t) { return t.d + t.t_in; } },
        { k: "sym", h: "מניה", f: function (t) { return "<b>" + esc(t.sym) + "</b>" + (t.leg ? "<div class='muted small'>" + esc(t.leg) + "</div>" : ""); } },
        { k: "dir", h: "כיוון", f: function (t) { return t.dir > 0 ? "לונג" : "שורט"; } },
        { k: "px_in", h: "כניסה", f: function (t) { return num(t.px_in, 2) + "<div class='muted small num'>" + t.t_in + "</div>"; } },
        { k: "px_out", h: "יציאה", f: function (t) { return num(t.px_out, 2) + "<div class='muted small num'>" + t.t_out + "</div>"; } },
        { k: "qty", h: "כמות", f: function (t) { return "<span class='num'>" + t.qty + "</span>"; } },
        { k: "net", h: "P&L נטו", f: function (t) { return usd(t.net, true) + "<div class='muted small'>עמלה " + usd(t.comm, false) + "</div>"; } },
        { k: "r", h: "R", f: function (t) { return num(t.r, 2, true); } },
        { k: "mins", h: "החזקה", f: holdTxt, v: function (t) { return t.mins; } },
        { k: "reason", h: "סיבת יציאה", f: function (t) { return esc(t.reason) + (t.sized && t.sized !== "risk" ? "<div class='muted small'>" + (t.sized === "200 cap" ? "נחתך ל-200 מניות" : "הוקטן לתקרת המרג'ין") + "</div>" : ""); } }
      ];
      var upd = table(document.getElementById("tt"), cols, D.trades, "d", -1);
      var filt = function () {
        var q = document.getElementById("fs").value.trim().toUpperCase(), d = document.getElementById("fd").value, r = document.getElementById("fr").value;
        var rows = D.trades.filter(function (t) {
          return (!q || t.sym.indexOf(q) >= 0) && (!d || String(t.dir) === d) && (!r || (r === "w" ? t.net > 0 : t.net <= 0));
        });
        document.getElementById("fc").textContent = rows.length + " מתוך " + D.trades.length;
        upd(rows);
      };
      ["fs", "fd", "fr"].forEach(function (id) { document.getElementById(id).addEventListener("input", filt); });
      filt();
    }).catch(fail);
  }

  function sidesTable(sd) {
    var row = function (k, lab) {
      var x = sd[k];
      if (!x) return "<tr><td>" + lab + "</td><td class='num'>0</td><td>-</td><td>-</td><td>-</td></tr>";
      return "<tr><td>" + lab + "</td><td class='num'>" + x.n + "</td><td>" + usd(x.pnl, true) + "</td><td>" + (x.win_pct == null ? "-" : pct(x.win_pct, false, 0)) + "</td><td>" + num(x.avg_r, 2, true) + "</td></tr>";
    };
    return "<div class='tw'><table><thead><tr><th></th><th>טריידים</th><th>P&L נטו</th><th>Win rate</th><th>R ממוצע</th></tr></thead><tbody>" + row("long", "לונג") + row("short", "שורט") + "</tbody></table></div>";
  }

  function heat(daily) {
    if (!daily.length) return "<p class='muted small'>אין ימי מסחר עדיין.</p>";
    var mx = Math.max.apply(null, daily.map(function (d) { return Math.abs(d.pct); })) || 1;
    var weeks = {};
    daily.forEach(function (d) {
      var dt = new Date(d.d + "T12:00:00Z"), wd = (dt.getUTCDay() + 6) % 7;
      var mon = new Date(dt.getTime() - wd * 864e5).toISOString().slice(0, 10);
      (weeks[mon] = weeks[mon] || {})[wd] = d;
    });
    var h = "<div class='heat'><div></div>" + ["ב'", "ג'", "ד'", "ה'", "ו'"].map(function (x) { return "<div class='hd'>" + x + "</div>"; }).join("");
    Object.keys(weeks).sort().forEach(function (mon) {
      h += "<div class='wk num'>" + dm(mon) + "</div>";
      for (var i = 0; i < 5; i++) {
        var d = weeks[mon][i];
        if (!d) { h += "<div class='c none'>·</div>"; continue; }
        var a = Math.min(1, Math.abs(d.pct) / mx), col = d.pct > 0 ? "--pos" : "--neg";
        var bg = d.n ? "color-mix(in srgb, " + css(col) + " " + Math.round(18 + 70 * a) + "%, " + css("--mid") + ")" : "";
        var ink = d.n && a > 0.55 ? "color:#fff" : "";
        h += "<div class='c' style='" + (bg ? "background:" + bg + ";" : "") + ink + "' title='" + dmy(d.d) + ": " + (d.n ? n2(d.pnl, 2) + "$" : "אין טריידים") + "'><span class='dd num'>" + dm(d.d) + "</span><span class='num'>" + (d.n ? (d.pct > 0 ? "+" : d.pct < 0 ? "-" : "") + n2(Math.abs(d.pct), 1) + "%" : "–") + "</span></div>";
      }
    });
    return h + "</div>";
  }

  function weeksTable(ws) {
    if (!ws.length) return "<p class='muted small'>אין נתונים עדיין.</p>";
    return "<div class='tw'><table><thead><tr><th>שבוע של</th><th>טריידים</th><th>P&L נטו</th><th>מהתקציב</th></tr></thead><tbody>" + ws.map(function (w) {
      return "<tr><td class='num'>" + dmy(w.week) + "</td><td class='num'>" + w.n + "</td><td>" + usd(w.pnl, true) + "</td><td>" + pct(w.pct, true) + "</td></tr>";
    }).join("") + "</tbody></table></div>";
  }

  function reports() {
    setTab("reports");
    $app.innerHTML = "<div class='loading'>טוען…</div>";
    get("data/reports.json").then(function (R) {
      var kind = "";
      var h = "<section class='card'><h2>ארכיון הדוחות</h2><p class='sub'>הדוח השבועי (סיכום כל האסטרטגיות) והדוח היומי (השוואה של כל טרייד לבקטסט של אותו יום).</p>";
      h += "<div class='controls'><div class='chips' id='rk'><button class='chip on' data-k=''>הכל</button><button class='chip' data-k='weekly'>שבועיים</button><button class='chip' data-k='daily'>יומיים</button></div></div><div class='rep-list' id='rl'></div></section>";
      $app.innerHTML = h;
      var draw = function () {
        document.getElementById("rl").innerHTML = R.reports.filter(function (r) { return !kind || r.kind === kind; }).map(function (r) {
          return "<a href='#/report/" + r.id + "'><span>" + esc(r.title) + "</span><span class='num muted'>" + dmy(r.day) + "</span></a>";
        }).join("") || "<p class='muted'>אין דוחות עדיין.</p>";
      };
      document.getElementById("rk").addEventListener("click", function (e) {
        var b = e.target.closest(".chip"); if (!b) return;
        kind = b.getAttribute("data-k");
        this.querySelectorAll(".chip").forEach(function (c) { c.classList.toggle("on", c === b); });
        draw();
      });
      draw();
    }).catch(fail);
  }

  function report(id) {
    setTab("reports");
    $app.innerHTML = "<div class='loading'>טוען…</div>";
    get("data/r/" + id + ".json").then(function (r) {
      $app.innerHTML = "<a class='back' href='#/reports'>› חזרה לדוחות</a><section class='card report'>" + r.html + "</section>";
      window.scrollTo(0, 0);
    }).catch(fail);
  }

  function fail(e) { $app.innerHTML = "<section class='card'><p class='warn'>לא הצלחתי לטעון את הנתונים (" + esc(e.message || e) + "). נסה לרענן את הדף.</p></section>"; }

  function route() {
    if (bubble) { bubble.remove(); bubble = null; }
    var h = location.hash.replace(/^#\/?/, "");
    var p = h.split("/");
    if (p[0] === "s" && p[1]) return strategy(p[1]);
    if (p[0] === "reports") return reports();
    if (p[0] === "report" && p[1]) return report(p[1]);
    return home();
  }
  window.addEventListener("hashchange", route);
  loadSummary().then(route).catch(fail);
})();
