/** Tải và tính số liệu kỳ dài (Tháng/Quý/Năm/Khởi động) — dùng chung cho trang kỳ dài, Ngày, Tuần, Tổng quan. */
import { loadAffData } from './affData'
import { errMsg, findPeriods, getPeriod, insert, listIn, objectivesOf } from './db'
import { addMonths, monthStart } from './dates'
import { AREAS, addKids, childrenOf, longEnd, ownEntriesOf, summarize, type ActualRows, type LongSum } from './longCalc'
import { quarterStart, yearStart, type LongKind } from './numeric'
import { isAutoKr, type ActualEntry } from './rollup'
import type { KR, KrActual, Objective, Period, ScheduleItem, ScheduleSeries, Settings } from './types'

export { AREAS, AREA_NAME, KIND_NAME, longEnd, checkpoints, summarize, type LongSum } from './longCalc'

export function longStart(kind: Exclude<LongKind, 'kickoff'>, date: string) {
  return kind === 'month' ? monthStart(date) : kind === 'quarter' ? quarterStart(date) : yearStart(date)
}
export function longShift(kind: Exclude<LongKind, 'kickoff'>, start: string, n: number) {
  return addMonths(start, kind === 'month' ? n : kind === 'quarter' ? 3 * n : 12 * n)
}
/** Kỳ khởi động: kỳ có sẵn (nếu có), không thì tạo từ đầu tháng hiện tại đến 31/12. */
export async function getKickoff(uid: string, todayIso: string): Promise<Period> {
  const found = await findPeriods('kickoff', '2000-01-01', '2100-01-01')
  if (found[0]) return found[0]
  return getPeriod(uid, 'kickoff', monthStart(todayIso))
}

/** Bảo đảm kỳ có đủ 3 O theo 3 mảng. */
export async function ensureAreas(uid: string, periodId: string, existing: Objective[]): Promise<Objective[]> {
  const out = [...existing]
  for (const [i, a] of AREAS.entries()) {
    if (!out.some((o) => o.area === a)) out.push(await insert<Objective>('objectives', { user_id: uid, period_id: periodId, area: a, sort: i }))
  }
  return out.filter((o) => o.area).sort((x, y) => x.sort - y.sort)
}

/** Thực tế của từng KR số (§3.1): số riêng của KR + số cộng lên từ KR con (Tháng → Quý → Năm).
 *  KR không có trong kết quả = chưa đọc được nguồn (hiện "–", không tính là 0). `skipped`: nhận số lần ghi thẳng ở KR cha bị bỏ vì KR con đã có số. */
export async function krEntries(krs: KR[], skipped?: Map<string, number>, depth = 0): Promise<Map<string, ActualEntry[]>> {
  const out = ownEntriesOf(krs, await actualRows(krs))
  const ps = krs.filter((k) => !isAutoKr(k))
  if (!ps.length || depth >= 2) return out // chuỗi dài nhất: Năm ← Quý ← Tháng
  const kids = childrenOf(ps, await listIn<KR>('key_results', 'parent_kr_id', ps.map((k) => k.id)))
  return kids.length ? addKids(ps, out, kids, await krEntries(kids, undefined, depth + 1), skipped) : out
}
/** Đọc các bảng cần để tính số riêng của KR. */
async function actualRows(krs: KR[]): Promise<ActualRows> {
  const ids = krs.map((k) => k.id)
  const seriesIds = krs.map((k) => k.series_id).filter(Boolean) as string[]
  const [periods, actuals, objectives, series, items, aff] = await Promise.all([
    listIn<Period>('periods', 'id', [...new Set(krs.map((k) => k.period_id))], 'start_date'),
    listIn<KrActual>('kr_actuals', 'kr_id', ids, 'date'),
    listIn<Objective>('objectives', 'contributes_kr_id', krs.filter((k) => !isAutoKr(k)).map((k) => k.id), 'sort'),
    listIn<ScheduleSeries>('schedule_series', 'id', seriesIds, 'created_at'),
    listIn<ScheduleItem>('schedule_items', 'series_id', seriesIds, 'date'),
    krs.some((k) => k.aff_metric) ? loadAffData() : null,
  ])
  const weeks = await listIn<Period>('periods', 'id', objectives.filter((o) => o.weekly_actual !== null).map((o) => o.period_id), 'start_date')
  return { periods: [...periods, ...weeks], actuals, objectives, series, items, aff }
}

/** Chỉ đọc: tóm tắt kỳ dài chứa ngày `date` (không tạo kỳ mới). */
export async function loadLongSummary(kind: Exclude<LongKind, 'kickoff'>, date: string, todayIso: string, s: Settings): Promise<LongSum> {
  const start = longStart(kind, date)
  const [p] = await findPeriods(kind, start, start)
  if (!p) return { kind, period: null, start, end: longEnd(kind, start), objs: [] }
  return summaryOf(p, kind, todayIso, s)
}
/** Chỉ đọc: tóm tắt kỳ khởi động đang chạy vào ngày `date` (null = không có). */
export async function loadKickoffSummary(date: string, todayIso: string, s: Settings): Promise<LongSum | null> {
  const [p] = await findPeriods('kickoff', '2000-01-01', date)
  return p && date <= longEnd('kickoff', p.start_date, p.end_date) ? summaryOf(p, 'kickoff', todayIso, s) : null
}
async function summaryOf(p: Period, kind: LongKind, todayIso: string, s: Settings): Promise<LongSum> {
  const start = p.start_date
  const end = longEnd(kind, start, p.end_date)
  const objs = await objectivesOf([p.id])
  const krs = await listIn<KR>('key_results', 'period_id', [p.id])
  return summarize(kind, p, start, end, objs, krs, await krEntries(krs), todayIso, s)
}
export { errMsg }
