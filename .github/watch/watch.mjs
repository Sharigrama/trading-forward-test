// The cloud watchdog: it runs on GitHub, so it works when the bot's computer is off or has no internet.
// It compares data/status.json with the clock and notifies the phones (secrets PUSH_DEVICES, PUSH_VAPID):
//   open     the market is open and the bot has not reported itself alive today
//   night    the time of the day's report is over and there is none
//   morning  08:00 in Israel: the daily report, for the phones that chose the morning
// Each matter is sent once (sent.json, kept between the runs). The logs are public: only counts are printed.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'

const T = (s) => Date.parse(s)
const signed = (x) => '\u200e' + (x > 0 ? '+' : x < 0 ? '\u2212' : '') + Math.abs(x).toFixed(2) + '%'

export function israel(ms) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jerusalem', hour12: false, year: 'numeric',
    month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(ms)).map((x) => [x.type, x.value]))
  return { day: `${p.year}-${p.month}-${p.day}`, min: (Number(p.hour) % 24) * 60 + Number(p.minute) }
}

export function reportLine(doc) {
  const ds = doc.stages.filter((d) => !d.new && d.result && d.result.pct != null)
  const res = ds.map((d) => `${d.name} ${signed(d.result.pct)}`)
  if (doc.spy_pct != null) res.push('SPY ' + signed(doc.spy_pct))
  return res.join(' · ') || 'אין תוצאה ליום הזה'
}

// -> [{to: 'fault' | 'morning', kind, id, title, body, url}]
export function events(doc, now) {
  const out = []
  const upd = T(doc.updated_utc)
  for (const s of doc.sessions) {
    // the computer wrote something since the open: it is on, and tells about a missing bot by itself
    if (now >= T(s.alive_by_utc) && now <= T(s.close_utc) && (doc.live?.day ?? '') < s.day && upd < T(s.open_utc))
      out.push({ to: 'fault', kind: 'fault', id: 'cloud|noopen|' + s.day, title: 'הבוט לא עלה היום', url: '#/health',
        body: 'השוק פתוח ואין סימן חיים מהבוט. כדאי לבדוק שהמחשב דולק ומחובר לאינטרנט.' })
  }
  const last = doc.sessions.filter((s) => T(s.due_utc) <= now).at(-1)
  if (last && doc.date < last.day)
    out.push({ to: 'fault', kind: 'fault', id: 'cloud|noreport|' + last.day, title: 'אין דוח ליום המסחר', url: '#/health',
      body: 'הבוט לא דיווח בזמן. כדאי לבדוק שהמחשב דולק ומחובר לאינטרנט.' })
  // the sessions start on the day the file was written, so the report's own session may be before them
  const il = israel(now)
  if (il.min >= 8 * 60 && il.min < 12 * 60 && !(last && doc.date < last.day) && now - T(doc.date + 'T21:00:00Z') < 20 * 3600e3)
    out.push({ to: 'morning', kind: 'report', id: 'morning|' + doc.date, title: doc.headline, body: reportLine(doc),
      url: '#/health/' + doc.date })
  return out
}

export function wants(settings, ev) {
  return ev.to === 'fault' ? !!settings.fault : !!settings.report && settings.time === 'morning'
}

async function main() {
  const devices = JSON.parse(process.env.PUSH_DEVICES || '[]')
  const vapid = JSON.parse(process.env.PUSH_VAPID || 'null')
  const read = () => JSON.parse(readFileSync('../../data/status.json', 'utf8'))
  if (process.env.MODE === 'morning') {
    const left = 8 * 60 - israel(Date.now()).min
    if (left > 70) return console.log('too early: the next run sends it')
    if (left > 0) await new Promise((r) => setTimeout(r, left * 60e3 + 5000))
  }
  const sent = existsSync('sent.json') ? JSON.parse(readFileSync('sent.json', 'utf8')) : {}
  const evs = events(read(), Date.now())
  console.log('matters now:', evs.length, 'phones:', devices.length)
  if (!vapid || !devices.length || process.env.DRY === 'true') return
  const webpush = (await import('web-push')).default
  webpush.setVapidDetails('mailto:admin@example.com', vapid.public, vapid.private)
  let n = 0, bad = 0
  for (const ev of evs) {
    if (sent[ev.id]) continue
    let ok = 0, tried = 0
    for (const d of devices) {
      if (!wants(d.settings, ev)) continue
      tried++
      try {
        await webpush.sendNotification(d.sub, JSON.stringify({ kind: ev.kind, id: ev.id, title: ev.title, body: ev.body, url: ev.url }),
          { TTL: 12 * 3600, urgency: ev.kind === 'report' ? 'normal' : 'high', timeout: 20000 })
        ok++
      } catch { bad++ }
    }
    if (ok) sent[ev.id] = Date.now()
    n += ok
  }
  for (const k of Object.keys(sent)) if (Date.now() - sent[k] > 60 * 86400e3) delete sent[k]
  writeFileSync('sent.json', JSON.stringify(sent))
  console.log('sent:', n, 'failed:', bad)
}

if (process.argv[1]?.endsWith('watch.mjs')) await main()
