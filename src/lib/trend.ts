/* Đường xu hướng của KR số: vẽ thẳng từ các lần ghi có ngày, không cần lưu số riêng mỗi ngày. Logic thuần, có test. */
import { daysBetween } from './dates'
import { krKind } from './krKind'
import { actualAt, planAt } from './numeric'

type Entry = { date: string; value: number }
type KrLike = { aff_metric?: string | null; baseline?: number | null; target?: number | null; deadline?: string | null; cumulative_plan?: { date: string; planned: number }[] }
export interface Trend {
  start: string
  end: string
  /** Ngày cuối của đường thực tế: hôm nay, hoặc cuối kỳ nếu kỳ đã qua. */
  upTo: string
  days: number
  /** Thực tế cộng dồn tại các ngày có thay đổi; điểm đầu = đầu kỳ, điểm cuối = upTo. */
  actual: { date: string; value: number }[]
  /** Kế hoạch cộng dồn (giá trị tuyệt đối) tại các mốc. */
  plan: { date: string; value: number }[]
  min: number
  max: number
}

/** null = chưa đủ để vẽ (chưa có Từ/Đến, hoặc số chỉ ghi ở dưới 2 ngày khác nhau). */
export function trendOf(kr: KrLike, entries: Entry[], start: string, end: string, todayIso: string): Trend | null {
  const b = kr.baseline ?? null
  const t = kr.target ?? null
  if (b === null || t === null || b === t || todayIso < start) return null
  const upTo = todayIso < end ? todayIso : end
  const used = entries.filter((e) => e.date <= upTo)
  const dates = [...new Set(used.map((e) => e.date))].sort()
  if (dates.length < 2) return null
  const actual = [...new Set([start, ...dates.filter((d) => d > start), upTo])].map((date) => ({ date, value: actualAt(b, used, date) }))
  const plan = krKind(kr) === 'sum' ? planPoints(kr, b, t, end) : []
  const pts = [...new Set([start, ...plan.map((p) => p.date).filter((d) => d > start && d < end), end])].sort().map((date) => ({ date, value: b + planAt(kr, start, end, date) }))
  const all = [b, t, ...actual.map((p) => p.value), ...pts.map((p) => p.value)]
  return { start, end, upTo, days: Math.max(1, daysBetween(start, end)), actual, plan: pts, min: Math.min(...all), max: Math.max(...all) }
}

const planPoints = (kr: KrLike, b: number, t: number, end: string) => (kr.cumulative_plan?.length ? kr.cumulative_plan : [{ date: kr.deadline || end, planned: t - b }])

/** Thực tế và kế hoạch tại một ngày (cho ô xem số khi rê chuột / chạm). */
export function trendAt(tr: Trend, kr: KrLike, date: string): { actual: number | null; plan: number } {
  const last = tr.actual.filter((p) => p.date <= date).pop()
  const b = kr.baseline ?? 0
  return { actual: date > tr.upTo ? null : (last?.value ?? b), plan: Math.round((b + planAt(kr, tr.start, tr.end, date)) * 10) / 10 }
}
