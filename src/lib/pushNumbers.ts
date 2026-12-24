/* Thông báo theo số (SPEC §13.1): KR đạt đích, KR chuyển đỏ, bản tin tối. Logic thuần, Worker okrs-push dùng, có test.
   Giờ và ngày luôn do nơi gọi đưa vào (giờ Việt Nam), không lấy đồng hồ của máy chủ. */
import { buildAffData } from './affBuild'
import type { AffConfig } from './affiliate'
import { affTickChanges, metricCount } from './affLink'
import type { AffEntry, AffProject, Tally } from './affProjects'
import type { AhData, WsData } from './affSource'
import { diff, fromLong, snapshot, toSeen, withNew, type NowKr, type NowO, type Seen } from './feed'
import type { FinData } from './finSource'
import { krKind } from './krKind'
import { AREAS, entriesFrom, longEnd, summarize, type ActualRows } from './longCalc'
import { monthStart } from './dates'
import { quarterStart, yearStart, type LongKind } from './numeric'
import { dayScore, execPercent, krPercent, oActualPercent } from './okr'
import { fmtNum } from './pace'
import type { KA, KR, Objective, Period, Settings } from './types'

/** Dữ liệu OKR của 1 người, hàm push_num_read trả về. */
export interface OkrRows extends Omit<ActualRows, 'aff'> {
  settings: Settings
  objectives: Objective[]
  krs: KR[]
  kas: KA[]
  cfg: AffConfig | null
  projects: AffProject[]
  tallies: Tally[]
  entries: AffEntry[]
}
export interface Sources {
  ws: WsData | null
  ah: AhData | null
  fin: FinData | null
}
export interface DayNow {
  title: string
  pct: number | null
  left: number
  total: number
}
export interface NowAll {
  os: NowO[]
  day: DayNow | null
  /** id các KR trần chi: hết kỳ mới biết đạt, nên không báo "đạt đích" giữa kỳ. */
  caps: string[]
  /** Nguồn chưa đọc được, để ghi vào bản tin tối. */
  missing: string[]
}

export function buildNow(r: OkrRows, src: Sources, today: string): NowAll {
  const s = r.settings
  const fin = src.ws ? src.fin : null
  const aff = buildAffData({ projects: r.projects, tallies: r.tallies, entries: r.entries, cfg: r.cfg ?? undefined, ws: src.ws, ah: src.ah, fin, today, missing: { ws: !src.ws, ah: !src.ah }, warn: [] })
  const rows: ActualRows = { ...r, aff }
  const at = (kind: LongKind, start: string) => r.periods.find((p) => p.kind === kind && p.start_date === start)
  const kick = [...r.periods].filter((p) => p.kind === 'kickoff' && p.start_date <= today).sort((a, b) => a.start_date.localeCompare(b.start_date))[0]
  const ps = [at('month', monthStart(today)), kick && today <= longEnd('kickoff', kick.start_date, kick.end_date) ? kick : undefined, at('quarter', quarterStart(today)), at('year', yearStart(today))]
  const os = ps.flatMap((p) => {
    if (!p) return []
    const kind = p.kind as LongKind
    const krs = r.krs.filter((k) => k.period_id === p.id)
    const objs = r.objectives.filter((o) => o.period_id === p.id && o.area && AREAS.includes(o.area)).sort((a, b) => a.sort - b.sort)
    return fromLong(summarize(kind, p as Period, p.start_date, longEnd(kind, p.start_date, p.end_date), objs, krs, entriesFrom(krs, r.krs, rows), today, s))
  })
  return { os, day: dayNow(r, aff, today), caps: r.krs.filter((k) => krKind(k) === 'cap').map((k) => k.id), missing: [!src.ws && 'Research', !!src.ws && !src.fin && 'KQKD', !src.ah && 'Ads-Hub'].filter((x): x is string => !!x) }
}

function dayNow(r: OkrRows, aff: ReturnType<typeof buildAffData>, today: string): DayNow | null {
  const p = r.periods.find((x) => x.kind === 'day' && x.start_date === today)
  const o = p && r.objectives.find((x) => x.period_id === p.id && !x.area)
  if (!p || !o?.title.trim()) return null
  const krs = r.krs.filter((k) => k.period_id === p.id)
  const kas = r.kas.filter((a) => krs.some((k) => k.id === a.kr_id))
  const count = (a: KA) => (a.aff_metric && a.aff_target != null ? metricCount(a.aff_metric, aff, today, today) : null)
  // Tự tick giống app nhưng chỉ để tính, không ghi vào database
  const ch = affTickChanges(kas, count)
  const now = kas.map((a) => ({ ...a, ...ch.find((c) => c.id === a.id), aff_count: count(a) }))
  const w = r.settings.weights_enabled
  const exec = execPercent(krs.map((k) => ({ pct: krPercent(k, now.filter((a) => a.kr_id === k.id), w), weight: k.weight })), w)
  return { title: o.title.trim(), pct: dayScore(exec, oActualPercent(o)), left: now.filter((a) => !a.done).length, total: now.length }
}

/* ---------- Trạng thái giữa hai lần đọc ---------- */
export interface NumState {
  day: string
  seen: Seen
  /** Số lúc đầu ngày (= lần đọc cuối hôm trước), cho bản tin tối. */
  base: Seen
  /** "loại:id KR" đã báo trong ngày. */
  sent: string[]
  digest: boolean
  /** Số hôm nay cho thẻ OKR ở Workspace (chỉ đọc). null = hôm nay chưa có OKR. */
  card?: (DayNow & { missing: string[] }) | null
}
export type NumKind = 'kr_hit' | 'kr_red' | 'digest'
export interface KrEvent {
  kind: 'kr_hit' | 'kr_red'
  kr: NowKr
  screen: string
}
export interface StepOut {
  state: NumState
  events: KrEvent[]
  digest: { title: string; body: string } | null
}
/** Đọc từ database: thiếu hoặc hỏng thì coi như chưa có. */
export function toState(x: unknown): NumState | null {
  const v = x as Partial<NumState> | null
  return v && typeof v.day === 'string' ? { day: v.day, seen: toSeen(v.seen), base: toSeen(v.base), sent: Array.isArray(v.sent) ? v.sent : [], digest: !!v.digest } : null
}

/** So lần đọc này với lần trước. Lần đầu tiên chỉ lấy mốc, không báo KR. `digestDue`: đã tới lượt gửi bản tin tối. */
export function step(old: NumState | null, now: NowAll, today: string, digestDue: boolean): StepOut {
  const empty = toSeen(null)
  const first = snapshot(now.os, old?.seen ?? empty)
  let st: NumState = old ?? { day: today, seen: first, base: first, sent: [], digest: false }
  if (st.day !== today) st = { day: today, seen: st.seen, base: st.seen, sent: [], digest: false }
  // KR mới lập trong ngày: lấy số hiện tại làm mốc
  const base = withNew(now.os, st.base) ?? st.base
  const events: KrEvent[] = []
  for (const g of diff(st.seen, now.os))
    for (const i of g.items) {
      if (i.type !== 'kr' || (i.mark !== 'reached' && i.mark !== 'red')) continue
      if (i.mark === 'reached' && now.caps.includes(i.id)) continue
      const kind = i.mark === 'reached' ? 'kr_hit' : 'kr_red'
      const key = `${kind}:${i.id}`
      if (st.sent.includes(key) || events.some((e) => `${e.kind}:${e.kr.id}` === key)) continue
      events.push({ kind, kr: g.o.krs.find((k) => k.id === i.id)!, screen: g.o.screen })
    }
  const send = digestDue && !st.digest
  return {
    state: { day: today, seen: snapshot(now.os, st.seen), base, sent: [...st.sent, ...events.map((e) => `${e.kind}:${e.kr.id}`)], digest: st.digest || send, card: now.day && { ...now.day, missing: now.missing } },
    events,
    digest: send ? digestText(now, base) : null,
  }
}

const MAX_LINES = 3
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s)
const num = (v: number) => fmtNum(Math.round(v * 100) / 100)
const krLine = (k: NowKr) => `${clip(k.title, 60)}: ${num(k.a ?? 0)}${k.target === null ? '' : '/' + num(k.target)} ${k.unit}`.trim()
const lines = (xs: string[]) => [...xs.slice(0, MAX_LINES), ...(xs.length > MAX_LINES ? [`và ${xs.length - MAX_LINES} KR khác`] : [])].join('\n')

/** Gộp các KR vừa đạt / vừa đỏ thành 1 thông báo, theo loại máy đó đang bật. null = máy này không nhận loại nào. */
export function krMessage(events: KrEvent[], wants: (k: NumKind) => boolean): { title: string; body: string; screen: string } | null {
  const hit = events.filter((e) => e.kind === 'kr_hit' && wants('kr_hit'))
  const red = events.filter((e) => e.kind === 'kr_red' && wants('kr_red'))
  if (!hit.length && !red.length) return null
  const one = (n: number) => (n > 1 ? `${n} KR` : 'KR')
  const title = [hit.length && `🎯 ${one(hit.length)} đạt đích`, red.length && `🔴 ${one(red.length)} chuyển đỏ`].filter(Boolean).join(' · ')
  const both = hit.length > 0 && red.length > 0
  return { title, body: lines([...hit, ...red].map((e) => (both ? (e.kind === 'kr_hit' ? '🎯 ' : '🔴 ') : '') + krLine(e.kr))), screen: (red[0] ?? hit[0]).screen }
}

function digestText(now: NowAll, base: Seen): { title: string; body: string } {
  const d = now.day
  const title = d ? `🌆 Hôm nay ${d.pct ?? 0}% · ${d.left ? `còn ${d.left}/${d.total} KA` : 'xong hết KA'}` : '🌆 Hôm nay chưa có OKR'
  const moved: string[] = []
  const done = new Set<string>()
  for (const g of diff(base, now.os))
    for (const i of g.items) {
      if (i.type !== 'kr' || i.from === i.to || done.has(i.id)) continue
      done.add(i.id)
      moved.push(`${clip(i.title, 50)}: ${num(i.from)} → ${num(i.to)}${i.target === null ? '' : '/' + num(i.target)} ${i.unit}`.trim())
    }
  const body = [d && clip(d.title, 90), moved.length ? lines(moved) : 'KR hôm nay chưa đổi số.', now.missing.length && `⚠ Chưa đọc được ${now.missing.join(', ')}.`]
  return { title, body: body.filter(Boolean).join('\n') }
}

/* ---------- Lịch đọc ---------- */
export const READ_EVERY_MIN = 30
export const READ_FROM = '06:00'
export const READ_TO = '22:00'
/** Ngày và giờ Việt Nam của 1 thời điểm. */
export function vnNow(ms: number): { day: string; time: string } {
  const t = new Date(ms + 7 * 3600e3).toISOString()
  return { day: t.slice(0, 10), time: t.slice(11, 16) }
}
/** Lượt đọc hiện tại ("2026-12-24 20:00"), null = ngoài giờ đọc. */
export function slotOf(ms: number): { id: string; day: string; time: string } | null {
  const { day, time } = vnNow(ms)
  const [h, m] = time.split(':').map(Number)
  const start = Math.floor((h * 60 + m) / READ_EVERY_MIN) * READ_EVERY_MIN
  const t = `${String(Math.floor(start / 60)).padStart(2, '0')}:${String(start % 60).padStart(2, '0')}`
  return t < READ_FROM || t > READ_TO ? null : { id: `${day} ${t}`, day, time: t }
}
/** Bản tin tối chỉ gửi trong đúng lượt đọc của giờ đã đặt (30 phút), trễ hơn thì bỏ. */
export const digestDueAt = (slotTime: string, digestTime: string | undefined) => slotTime === (digestTime ?? '20:00').slice(0, 5)
