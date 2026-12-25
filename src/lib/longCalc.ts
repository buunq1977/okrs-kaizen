/* Tính số kỳ dài từ dữ liệu đã đọc. Logic thuần, dùng chung cho app và Worker okrs-push. */
import { metricEntries, metricReady, metricSource, type AffData } from './affLink'
import { addDays, addMonths, monthEnd } from './dates'
import { krStat, planKr, quarterEnd, weekEndsOfMonth, yearEnd, type KrStat, type LongKind } from './numeric'
import { canRollUp, contribDate, isAutoKr, rollUp, type ActualEntry } from './rollup'
import type { KR, KrActual, Objective, Period, ScheduleItem, ScheduleSeries, Settings } from './types'

export const AREAS = ['cv_tc', 'mqh', 'ttt'] as const
export const AREA_NAME = { cv_tc: 'Công việc / Tài chính', mqh: 'Mối quan hệ', ttt: 'Thân – Tâm – Trí' } as const
export const KIND_NAME = { month: 'Tháng', quarter: 'Quý', year: 'Năm', kickoff: 'Kỳ khởi động' } as const

export function longEnd(kind: LongKind, start: string, end?: string | null) {
  return kind === 'month' ? monthEnd(start) : kind === 'quarter' ? quarterEnd(start) : kind === 'year' ? yearEnd(start) : end || yearEnd(start)
}
/** Mốc kiểm tra tình trạng: cuối mỗi tuần (tháng), cuối mỗi tháng (quý, năm, khởi động). */
export function checkpoints(kind: LongKind, start: string, end: string): string[] {
  if (kind === 'month') return weekEndsOfMonth(start)
  const out: string[] = []
  for (let m = start; m <= end; m = addMonths(m, 1)) out.push(monthEnd(m) > end ? end : monthEnd(m))
  return out
}


/** Các dòng cần để tính số thực tế của KR. Được phép chứa dư dòng của KR khác. */
export interface ActualRows {
  periods: Pick<Period, 'id' | 'kind' | 'start_date' | 'end_date'>[] // kỳ của KR + tuần có đóng góp
  actuals: Pick<KrActual, 'kr_id' | 'date' | 'value' | 'note'>[]
  objectives: Pick<Objective, 'period_id' | 'contributes_kr_id' | 'weekly_actual'>[]
  series: Pick<ScheduleSeries, 'id' | 'increment'>[]
  items: Pick<ScheduleItem, 'series_id' | 'date' | 'done' | 'skipped'>[]
  aff: AffData | null
}
const SHORT = ['day', 'week']
/** Số riêng của KR: nhập tay + thực tế đóng góp tuần (trừ KR tự đếm) + số tự đếm + Check của lịch lặp lại. */
export function ownEntriesOf(krs: KR[], r: ActualRows): Map<string, ActualEntry[]> {
  const out = new Map<string, ActualEntry[]>()
  for (const k of krs) {
    const p = r.periods.find((x) => x.id === k.period_id)
    const end = p && !SHORT.includes(p.kind) ? longEnd(p.kind as LongKind, p.start_date, p.end_date) : '9999-12-31'
    const es: ActualEntry[] = []
    if (k.aff_metric && (!r.aff || !metricReady(k.aff_metric, r.aff))) continue // chưa đọc được nguồn
    for (const a of r.actuals) if (a.kr_id === k.id) es.push({ date: a.date, value: Number(a.value), source: a.note || 'nhập tay' })
    if (!isAutoKr(k))
      for (const o of r.objectives) {
        if (o.contributes_kr_id !== k.id || o.weekly_actual === null) continue
        const wp = r.periods.find((x) => x.id === o.period_id)
        if (wp) es.push({ date: contribDate(addDays(wp.start_date, 6), end), value: Number(o.weekly_actual), source: 'tuần ' + wp.start_date })
      }
    if (k.aff_metric && p) for (const x of metricEntries(k.aff_metric, r.aff!, p.start_date, k.deadline ?? end, k.aff_model)) es.push({ date: x.date, value: x.value, source: metricSource(k.aff_metric, r.aff!.source !== 'research') })
    if (k.series_id) {
      const inc = Number(r.series.find((x) => x.id === k.series_id)?.increment ?? 1)
      for (const it of r.items) if (it.series_id === k.series_id && it.done && !it.skipped) es.push({ date: it.date, value: inc, source: 'lịch lặp lại' })
    }
    out.set(k.id, es)
  }
  return out
}
/** KR con cộng được lên các KR cha `ps`. */
export const childrenOf = (ps: KR[], krs: KR[]) => krs.filter((c) => ps.some((p) => p.id === c.parent_kr_id && canRollUp(p, c)))
/** Cộng số KR con vào KR cha. Có KR con chưa đọc được nguồn thì KR cha cũng là chưa đọc được, không báo số thiếu. */
export function addKids(ps: KR[], own: Map<string, ActualEntry[]>, kids: KR[], ke: Map<string, ActualEntry[]>, skipped?: Map<string, number>): Map<string, ActualEntry[]> {
  const out = new Map(own)
  for (const k of ps) {
    const mine = kids.filter((c) => c.parent_kr_id === k.id)
    if (mine.some((c) => !ke.has(c.id))) {
      out.delete(k.id)
      continue
    }
    const r = rollUp(own.get(k.id) ?? [], mine.flatMap((c) => ke.get(c.id)!.map((e) => ({ ...e, source: `KR con "${c.title}"` }))))
    out.set(k.id, r.entries)
    if (r.skipped) skipped?.set(k.id, r.skipped)
  }
  return out
}
/** Như krEntries của app, nhưng từ dữ liệu đã đọc sẵn (Worker). */
export function entriesFrom(krs: KR[], all: KR[], r: ActualRows, depth = 0): Map<string, ActualEntry[]> {
  const out = ownEntriesOf(krs, r)
  const ps = krs.filter((k) => !isAutoKr(k))
  if (!ps.length || depth >= 2) return out
  const kids = childrenOf(ps, all)
  return kids.length ? addKids(ps, out, kids, entriesFrom(kids, all, r, depth + 1)) : out
}

export interface ObjSum {
  o: Objective
  /** src = nguồn của lần ghi gần nhất. */
  krs: { kr: KR; st: KrStat; src?: string }[]
  pct: number | null
  status: number | null
}
export interface LongSum {
  kind: LongKind
  period: Period | null
  start: string
  end: string
  objs: ObjSum[]
}
const avg = (xs: (number | null)[]) => {
  const v = xs.filter((x): x is number => x !== null)
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null
}
const lastSource = (es: { date: string; source?: string }[]) => es.reduce<{ date: string; source?: string } | null>((m, e) => (!m || e.date >= m.date ? e : m), null)?.source
export function summarize(kind: LongKind, period: Period | null, start: string, end: string, objs: Objective[], krs: KR[], entries: Map<string, { date: string; value: number; source?: string }[]>, todayIso: string, s: Settings): LongSum {
  const cps = checkpoints(kind, start, end)
  return {
    kind,
    period,
    start,
    end,
    objs: objs
      .filter((o) => o.area)
      .map((o) => {
        const ks = krs.filter((k) => k.objective_id === o.id && k.status !== 'stopped').map((kr) => ({ kr, st: krStat(entries.has(kr.id) ? planKr(kind, kr, start, s.year_mode) : { ...kr, baseline: null }, entries.get(kr.id) ?? [], start, end, todayIso, s, cps), src: lastSource(entries.get(kr.id) ?? []) }))
        return { o, krs: ks, pct: avg(ks.map((x) => x.st.pct)), status: avg(ks.map((x) => x.st.status)) }
      }),
  }
}

