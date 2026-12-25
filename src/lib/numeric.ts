/**
 * Logic thuần cho Tháng/Quý/Năm (SPEC §8–§11): KR số, kế hoạch cộng dồn, tình trạng, phễu thu nhập,
 * luật kích hoạt, luật điều chỉnh, cửa sổ rà. Có test trong numeric.test.ts.
 */
import { addDays, addMonths, daysBetween, isoDow, monthEnd, monthStart, parse, iso } from './dates'
import { krKind } from './krKind'
import type { Settings } from './types'

const clamp = (n: number, a = 0, b = 100) => Math.max(a, Math.min(b, n))

/* ---------- Quý ---------- */
export const quarterOf = (d: string) => Math.floor((Number(d.slice(5, 7)) - 1) / 3) + 1
export const quarterStart = (d: string) => `${d.slice(0, 4)}-${String((quarterOf(d) - 1) * 3 + 1).padStart(2, '0')}-01`
export const quarterEnd = (d: string) => addDays(addMonths(quarterStart(d), 3), -1)
export const yearStart = (d: string) => d.slice(0, 4) + '-01-01'
export const yearEnd = (d: string) => d.slice(0, 4) + '-12-31'

/* ---------- KR số (§10.2) ---------- */
/** Thực tế tuyệt đối đến ngày `upTo` (bao gồm) = điểm bắt đầu + tổng phần tăng. */
export function actualAt(baseline: number, entries: { date: string; value: number }[], upTo?: string): number {
  // làm tròn 2 số lẻ: cộng nhiều khoản tiền không ra dạng 312,28000000000003
  return Math.round((baseline + entries.filter((e) => !upTo || e.date <= upTo).reduce((a, e) => a + e.value, 0)) * 100) / 100
}
/** % KR số = (thực tế − bắt đầu) / (đích − bắt đầu), chặn 0–100. Đích = bắt đầu → null. */
export function numericPercent(baseline: number | null, target: number | null, actual: number | null): number | null {
  if (baseline === null || target === null || actual === null || target === baseline) return null
  return Math.round(clamp(((actual - baseline) / (target - baseline)) * 100))
}
/**
 * Kế hoạch cộng dồn (phần tăng so với điểm bắt đầu) tại ngày `date`:
 * nội suy tuyến tính giữa các mốc, bắt đầu từ 0 tại `start`; sau mốc cuối giữ nguyên.
 */
export function plannedAt(plan: { date: string; planned: number }[], start: string, date: string): number {
  const pts = [{ date: start, planned: 0 }, ...[...plan].sort((a, b) => a.date.localeCompare(b.date))]
  if (date <= start) return 0
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    if (date <= b.date) {
      const span = daysBetween(a.date, b.date)
      return span <= 0 ? b.planned : a.planned + ((b.planned - a.planned) * daysBetween(a.date, date)) / span
    }
  }
  return pts[pts.length - 1].planned
}
/** Tình trạng = thực tế cộng dồn / kế hoạch cộng dồn đến hôm nay (đều tính phần tăng). */
export function statusPct(actualGain: number, plannedGain: number): number | null {
  if (plannedGain <= 0) return null
  return Math.round((actualGain / plannedGain) * 100)
}
export type SColor = 'red' | 'yellow' | 'green' | 'none'
export function statusColor(pct: number | null, s: Pick<Settings, 'status_red' | 'status_green'>): SColor {
  if (pct === null) return 'none'
  return pct < s.status_red ? 'red' : pct < s.status_green ? 'yellow' : 'green'
}
/** Kế hoạch cộng dồn mặc định: chia đều phần tăng theo các mốc (VD cuối mỗi tuần), mốc cuối = đủ. */
export function evenPlan(dates: string[], totalGain: number): { date: string; planned: number }[] {
  return dates.map((date, i) => ({ date, planned: Math.round(((totalGain * (i + 1)) / dates.length) * 100) / 100 }))
}
const r2 = (x: number) => Math.round(x * 100) / 100
/** Mốc quý chia đều từ bắt đầu tới đích (giá trị tuyệt đối). Có hạn trước cuối năm thì đủ đích ở quý của hạn. */
export function quarterMilestones(baseline: number, target: number, deadline?: string | null): { q: number; value: number }[] {
  const n = deadline ? quarterOf(deadline) : 4
  return [1, 2, 3, 4].map((q) => ({ q, value: r2(baseline + ((target - baseline) * Math.min(q, n)) / n) }))
}

/* ---------- KR năm chia theo quý hoặc theo tháng (§8.3) ---------- */
type YearKr = { aff_metric?: string | null; baseline?: number | null; target?: number | null; deadline?: string | null; cumulative_plan?: { date: string; planned: number }[]; milestones?: { q: number; value: number }[] }
/** Ngày KR năm phải đủ đích: hạn, hoặc cuối năm. */
const yearLimit = (kr: YearKr, start: string) => (kr.deadline && kr.deadline > start && kr.deadline < yearEnd(start) ? kr.deadline : yearEnd(start))
/** Cuối các tháng của năm, tới tháng có hạn của KR. */
export function yearMonths(kr: YearKr, start: string): string[] {
  const last = monthEnd(yearLimit(kr, start))
  return Array.from({ length: 12 }, (_, i) => monthEnd(addMonths(start, i))).filter((d) => d <= last)
}
/** 12 mốc tháng (phần tăng): chia đều trong từng quý theo mốc quý đã có; chưa có mốc quý thì chia đều cả năm. */
export function monthPlan(kr: YearKr, start: string): { date: string; planned: number }[] {
  if (kr.baseline == null || kr.target == null) return []
  const b = kr.baseline
  const months = yearMonths(kr, start)
  const pts = [
    { m: 0, v: 0 },
    ...[...(kr.milestones ?? [])].sort((x, y) => x.q - y.q).filter((x) => x.q * 3 < months.length).map((x) => ({ m: x.q * 3, v: x.value - b })),
    { m: months.length, v: kr.target - b },
  ]
  return months.map((date, i) => {
    const j = pts.findIndex((p) => p.m >= i + 1)
    const [p, q] = [pts[j - 1], pts[j]]
    return { date, planned: r2(p.v + ((q.v - p.v) * (i + 1 - p.m)) / (q.m - p.m)) }
  })
}
/**
 * Mốc kế hoạch cộng dồn của KR năm theo cài đặt "Chia năm theo": tháng → mốc tháng, quý → mốc quý.
 * Chưa có mốc loại đang chọn thì dùng loại kia; không có cả hai thì rỗng (đường thẳng tới hạn). Ngày hạn luôn là đủ đích.
 */
export function yearPlan(kr: YearKr, start: string, mode: Settings['year_mode'] | undefined): { date: string; planned: number }[] {
  if (kr.baseline == null || kr.target == null) return []
  const b = kr.baseline
  const months = (kr.cumulative_plan ?? []).map((x) => ({ date: monthEnd(x.date), planned: x.planned }))
  const quarters = (kr.milestones ?? []).map((x) => ({ date: monthEnd(addMonths(start, x.q * 3 - 1)), planned: r2(x.value - b) }))
  const use = mode === 'quarter' ? (quarters.length ? quarters : months) : months.length ? months : quarters
  if (!use.length) return []
  const limit = yearLimit(kr, start)
  return [...use.filter((x) => x.date < limit).sort((x, y) => x.date.localeCompare(y.date)), { date: limit, planned: r2(kr.target - b) }]
}
/** KR để tính kế hoạch, tình trạng, đường xu hướng: KR năm lấy mốc theo cài đặt, cấp khác giữ nguyên. */
export const planKr = <T extends YearKr>(kind: LongKind, kr: T, start: string, mode: Settings['year_mode'] | undefined): T =>
  kind === 'year' ? { ...kr, cumulative_plan: yearPlan(kr, start, mode) } : kr
/** Mốc cuối tuần (Chủ nhật) của các tuần thuộc tháng, ngày cuối không vượt quá cuối tháng. */
export function weekEndsOfMonth(ms: string): string[] {
  const out: string[] = []
  const end = monthEnd(ms)
  let d = ms
  while (d <= end) {
    const sun = addDays(d, 7 - isoDow(d))
    out.push(sun > end ? end : sun)
    d = addDays(sun, 1)
  }
  return out
}


/* ---------- Luật kích hoạt (§11.3) ---------- */
/** KR tháng trễ > lag% ở N tuần đã kết thúc gần nhất liên tiếp. */
export function lagTriggered(weekStatuses: (number | null)[], lagPct: number, weeks: number): boolean {
  const last = weekStatuses.filter((x): x is number => x !== null).slice(-weeks)
  return last.length >= weeks && last.every((x) => x < 100 - lagPct)
}
/** KR quý trễ > x% → mở chẩn đoán đầy đủ. */
export const quarterTriggered = (status: number | null, pct: number) => status !== null && status < 100 - pct

/* ---------- Luật điều chỉnh (§11.5) ---------- */
export type ChangeType = 'add' | 'raise' | 'method' | 'lower' | 'cut' | 'stop' | 'pause'
export type CauseGroup = 'a' | 'b' | 'c' | 'd'
export interface ChangeCtx {
  type: ChangeType
  inReview: boolean // đang trong cửa sổ rà
  cause?: CauseGroup | null
  evidence?: string
  lowersThisQuarter: number // số lần hạ của KR này trong quý
  stopsThisQuarter: number // số lần dừng trong quý
  openKrs: number // số KR đang mở của cấp
  mentor?: string
}
export interface ChangeVerdict {
  allowed: boolean
  pending: boolean // áp dụng sau thời gian chờ
  needMentor: boolean
  reason: string
}
export function changeRule(c: ChangeCtx, s: Pick<Settings, 'lower_per_kr_quarter' | 'stop_per_quarter' | 'max_open_kr'>): ChangeVerdict {
  const v = (allowed: boolean, reason: string, pending = false, needMentor = false): ChangeVerdict => ({ allowed, reason, pending, needMentor })
  if (c.type === 'add') return c.openKrs >= s.max_open_kr ? v(false, `Đã đủ ${s.max_open_kr} KR đang mở. Tạm dừng hoặc dừng 1 KR khác trước.`) : v(true, '')
  if (c.type === 'raise' || c.type === 'method' || c.type === 'pause') return v(true, '')
  if (c.type === 'lower' || c.type === 'cut') {
    if (!c.cause) return v(false, 'Chọn nhóm nguyên nhân và ghi số liệu.')
    if (c.cause === 'a') return v(false, 'Nhóm (a) "làm chưa đủ" không được hạ mục tiêu. Chỉ được chọn "Tăng nỗ lực".')
    if (!c.evidence?.trim()) return v(false, 'Ghi số liệu chứng minh.')
    const over = c.lowersThisQuarter >= s.lower_per_kr_quarter
    if (over && !c.mentor?.trim()) return v(false, `KR này đã hạ ${c.lowersThisQuarter} lần trong quý (giới hạn ${s.lower_per_kr_quarter}). Cần ghi tên mentor đã duyệt.`, false, true)
    return v(true, '', !c.inReview && c.cause !== 'd', over)
  }
  // stop
  const over = c.stopsThisQuarter >= s.stop_per_quarter
  if (over && !c.mentor?.trim()) return v(false, `Đã dừng ${c.stopsThisQuarter} lần trong quý (giới hạn ${s.stop_per_quarter}). Cần ghi tên mentor đã duyệt.`, false, true)
  return v(true, '', !c.inReview && c.cause !== 'd', over)
}

/* ---------- Cửa sổ rà (§13) ---------- */
export type LongKind = 'month' | 'quarter' | 'year' | 'kickoff'
/** Buổi rà của kỳ bắt đầu `start`: ngày cuối kỳ hoặc ngày đầu kỳ sau (năm: 1–5/1 năm sau). */
export function reviewWindow(kind: LongKind | 'week', start: string, end?: string): { from: string; to: string } {
  if (kind === 'week') return { from: addDays(start, 6), to: addDays(start, 7) }
  if (kind === 'month') return { from: monthEnd(start), to: addMonths(start, 1) }
  if (kind === 'quarter') return { from: quarterEnd(start), to: addMonths(start, 3) }
  if (kind === 'kickoff') {
    const e = end ?? yearEnd(start)
    return { from: e, to: addDays(e, 5) }
  }
  const ny = String(Number(start.slice(0, 4)) + 1)
  return { from: `${ny}-01-01`, to: `${ny}-01-05` }
}
export const inWindow = (w: { from: string; to: string }, d: string) => d >= w.from && d <= w.to
/** Buổi rà đã qua mà chưa làm Kaizen. */
export const reviewMissed = (w: { to: string }, todayIso: string, done: boolean) => !done && todayIso > w.to

/* ---------- Chốt kế hoạch kỳ dài (§4.5) ---------- */
export function longLockCheck(
  objs: { area: string | null; title: string; smart: Record<string, boolean | undefined> }[],
  krs: { objective_id: string | null; title: string; baseline: number | null; target: number | null; deadline: string | null; source: string; is_team: boolean; status: string }[],
  objIds: Record<string, string>,
  s: Pick<Settings, 'kr_min_cvtc' | 'kr_min_other' | 'kr_max_other' | 'max_open_kr'>,
  opts: { passive: boolean },
): { blockers: string[]; warnings: string[] } {
  const blockers: string[] = []
  const warnings: string[] = []
  const name = { cv_tc: 'O Công việc/Tài chính', mqh: 'O Mối quan hệ', ttt: 'O Thân–Tâm–Trí' } as Record<string, string>
  const active = krs.filter((k) => k.status !== 'stopped')
  for (const a of ['cv_tc', 'mqh', 'ttt']) {
    const o = objs.find((x) => x.area === a)
    if (!o?.title.trim()) {
      blockers.push(`Chưa viết ${name[a]}.`)
      continue
    }
    const miss = ['S', 'M', 'A', 'R', 'T', 'KRO'].filter((k) => !o.smart?.[k])
    if (miss.length) blockers.push(`${name[a]} còn thiếu tiêu chí: ${miss.map((k) => (k === 'KRO' ? 'KR→O' : k)).join(', ')}.`)
    const ks = active.filter((k) => k.objective_id === objIds[a])
    const min = a === 'cv_tc' ? s.kr_min_cvtc : s.kr_min_other
    if (ks.length < min) blockers.push(`${name[a]} cần ít nhất ${min} KR (đang có ${ks.length}).`)
    if (a !== 'cv_tc' && ks.length > s.kr_max_other) warnings.push(`${name[a]} có ${ks.length} KR, khuyến nghị tối đa ${s.kr_max_other}.`)
  }
  active.forEach((k) => {
    const miss = [k.baseline === null && 'Từ', k.target === null && 'Đến', !k.deadline && 'Hạn', !k.source.trim() && 'Nguồn'].filter(Boolean)
    if (miss.length) blockers.push(`KR "${k.title || 'chưa đặt tên'}" thiếu: ${miss.join(', ')}.`)
  })
  if (active.length > s.max_open_kr) warnings.push(`Đang mở ${active.length} KR, vượt trần ${s.max_open_kr}.`)
  if (opts.passive && !active.some((k) => k.is_team)) blockers.push('O thụ động cần ít nhất 1 KR về đội ngũ tự vận hành.')
  return { blockers, warnings }
}

/** Ô Từ / Đến / Hạn sau khi chốt: đã có số thì khoá (đổi qua Điều chỉnh), còn trống thì vẫn điền được (KR thêm sau khi chốt). */
export const krFieldLocked = (locked: boolean, value: number | string | null | undefined) => locked && value !== null && value !== undefined && value !== ''

/* ---------- Trạng thái 1 KR số ---------- */
export interface KrStat {
  actual: number | null
  pct: number | null
  plannedGain: number
  status: number | null
  color: SColor
  weekStatuses: (number | null)[]
  triggered: boolean
}
/** Kế hoạch (phần tăng) tại 1 ngày. ROAS và trần chi: cùng một mức suốt kỳ, không chia theo thời gian (SPEC §9.5). */
export function planAt(
  kr: { baseline?: number | null; target?: number | null; deadline?: string | null; cumulative_plan?: { date: string; planned: number }[]; aff_metric?: string | null },
  start: string,
  end: string,
  date: string,
): number {
  const gain = (kr.target ?? 0) - (kr.baseline ?? 0)
  if (krKind(kr) !== 'sum') return gain
  return plannedAt(kr.cumulative_plan?.length ? kr.cumulative_plan : [{ date: kr.deadline || end, planned: gain }], start, date)
}
export function krStat(
  kr: { aff_metric?: string | null; baseline?: number | null; target?: number | null; deadline?: string | null; cumulative_plan?: { date: string; planned: number }[] },
  entries: { date: string; value: number }[],
  start: string,
  end: string,
  todayIso: string,
  s: Pick<Settings, 'status_red' | 'status_green' | 'trigger_lag_pct' | 'trigger_weeks'>,
  checkpoints: string[] = [],
): KrStat {
  const b = kr.baseline ?? null
  const t = kr.target ?? null
  const kind = krKind(kr)
  // ROAS khi chưa có chi phí: chưa có số, không phải 0
  if (b === null || t === null || (kind === 'ratio' && !entries.length)) return { actual: null, pct: null, plannedGain: 0, status: null, color: 'none', weekStatuses: [], triggered: false }
  const sign = Math.sign(t - b) || 1
  const upTo = todayIso < end ? todayIso : end
  const actual = actualAt(b, entries, upTo)
  const plannedGain = planAt(kr, start, end, upTo)
  // Trần chi: còn trong trần = 100%, vượt thì trần ÷ đã chi (làm tròn xuống để vượt chút nào cũng không ra 100%)
  const capStatus = (used: number) => (t - b <= 0 ? null : used <= t - b ? 100 : Math.floor(((t - b) / used) * 100))
  const statusAt = (d: string) => (kind === 'cap' ? capStatus(actualAt(b, entries, d) - b) : statusPct((actualAt(b, entries, d) - b) * sign, planAt(kr, start, end, d) * sign))
  const status = statusAt(upTo)
  const weekStatuses = checkpoints.filter((d) => d < todayIso).map(statusAt)
  return {
    actual,
    // Trần chi: giữ được trần tới hết kỳ mới là 100%, nên % tăng theo thời gian đã qua của kỳ
    pct: kind === 'cap' ? (status === null ? null : Math.round(clamp(((daysBetween(start, upTo) + 1) / (daysBetween(start, end) + 1)) * 100) * (status / 100))) : numericPercent(b, t, actual),
    plannedGain,
    status,
    color: statusColor(status, s),
    weekStatuses,
    triggered: lagTriggered(weekStatuses, s.trigger_lag_pct, s.trigger_weeks),
  }
}

export const today0 = () => iso(new Date())
export { parse, monthStart }
