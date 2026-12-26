/* Nối OKR với Sổ dự án Affiliate: chỉ tiêu theo cấp, chuỗi số liệu theo ngày cho KR/KA tự đếm. Logic thuần. */
import { analyze, ceilCount, gateOf, monthOf, targetsFor, type AffConfig, type AffMonth, type GateInfo, type Live } from './affiliate'
import type { AffEntry, AffProject, Model, Stage, Tally } from './affProjects'
import { campModels, type AhData, type ApprovalStat, type FlagSum, type Model3, type WsData } from './affSource'
import { addMonths, isoDow } from './dates'
import { finSeries, type FinData, type FinMetric } from './finSource'
import type { AffMetric } from './types'

export const METRIC_NAME: Record<AffMetric, string> = {
  search: 'Research dự án',
  chon: 'Chọn dự án',
  dang_ky: 'Đăng ký',
  duyet: 'Duyệt link',
  test: 'Lên camp test',
  win: 'Camp thắng',
  profit: 'Lợi nhuận đã nhận (sau phí, thuế)',
  scale_ready: 'Dự án đủ điều kiện scale',
  ads_spend: 'Chi phí Ads',
  orders: 'Số đơn (trừ đơn bị huỷ)',
  comm_ok: 'Hoa hồng đã duyệt',
  roas: 'ROAS thực (đã duyệt ÷ chi phí Ads)',
  paypal_in: 'Thực nhận PayPal',
  topup: 'Tiền nạp Ads gồm phí, thuế',
  overhead: 'Chi phí chung',
}
export const METRIC_UNIT: Record<AffMetric, string> = { search: 'dự án', chon: 'dự án', dang_ky: 'dự án', duyet: 'dự án', test: 'camp', win: 'camp', profit: '$', scale_ready: 'dự án', ads_spend: '$', orders: 'đơn', comm_ok: '$', roas: 'lần', paypal_in: '$', topup: '$', overhead: '$' }
/** Số chọn thêm cho KR kỳ dài (SPEC §9.5), theo nguồn. */
export const AH_METRICS = ['ads_spend', 'orders', 'comm_ok', 'roas'] as const
export const FIN_METRICS = ['paypal_in', 'topup', 'overhead'] as const
const isAh = (m: AffMetric) => (AH_METRICS as readonly string[]).includes(m)
const isFin = (m: AffMetric): m is FinMetric => (FIN_METRICS as readonly string[]).includes(m)
/** ROAS luôn hiện 2 số lẻ: 1,46 không được làm tròn thành 1,5. */
export const fmtRoas = (v: number) => (Math.round(v * 100) / 100).toLocaleString('vi-VN', { maximumFractionDigits: 2 })
/** Tên nguồn hiện cho người dùng. */
export const metricSource = (m: AffMetric, manual = false) => (m === 'search' ? 'Research' : isAh(m) ? 'Ads-Hub' : isFin(m) ? 'Workspace KQKD' : manual ? 'Sổ dự án' : 'Research + Ads-Hub')
const STAGE_OF: Partial<Record<AffMetric, Stage>> = { chon: 'dat_loc', dang_ky: 'dang_ky', duyet: 'duoc_duyet', test: 'test', win: 'win' }

export interface AffData {
  projects: AffProject[]
  tallies: Tally[]
  entries: AffEntry[]
  /* GĐ5: nguồn số. 'research' = dựng từ Research + Ads-Hub; 'manual' = Sổ nhập tay cũ (chưa kết nối). */
  source?: 'manual' | 'research'
  costMult?: number // tiền phải nạp ÷ chi tiêu ads (phí Invoice + thuế), để lợi nhuận đã nhận là sau phí, thuế
  flags?: FlagSum // cờ của Sổ dự án (Research + Ads-Hub)
  money?: { month: string; cost: number; received: number }[] // tiền theo tháng từ Ads-Hub (cho cổng)
  appr?: Record<Model3, ApprovalStat> | null
  ws?: WsData | null
  ah?: AhData | null
  fin?: FinData | null // tiền từ Workspace KQKD; null = chưa đọc được
  today?: string
  /* Lỗi đang chặn việc đọc nguồn (không có cả số cũ để dùng) → chỉ số của nguồn đó là "chưa đọc được", không phải 0. */
  missing?: { tally?: boolean; reviews?: boolean; ws?: boolean; ah?: boolean; win?: boolean } // win: nhân viên chưa có số Ads-Hub, chưa biết ngày thắng
  warn?: string[] // thông báo mất kết nối để hiện cho người dùng (có thể vẫn đang dùng số cũ)
  at?: number // thời điểm đọc (ms)
  mineAt?: string | null // nhân viên: lần cuối Worker ghi số Ads-Hub sang Workspace
}
/** Chỉ số có đọc được không. Lợi nhuận và "đủ điều kiện scale" cần cả Research lẫn Ads-Hub (SPEC §9.1). */
export function metricReady(metric: AffMetric, d: AffData): boolean {
  const m = d.missing ?? {}
  if (metric === 'search') return !m.tally && !m.reviews
  if (isAh(metric)) return !!d.ah
  if (metric === 'win' && (m.win || m.ah)) return false // chuẩn winner cần đơn và chi phí ở Ads-Hub
  if (isFin(metric)) return !!d.fin
  return !m.ws && !((metric === 'profit' || metric === 'scale_ready') && m.ah)
}
/** Tổng chỉ số trong [from, to]; null khi chưa đọc được nguồn. */
export const metricCount = (metric: AffMetric, d: AffData, from: string, to: string, model?: Model | null): number | null => (metricReady(metric, d) ? metricSum(metric, d, from, to, model) : null)
/** Cổng bằng chứng từ dữ liệu đã tải; null khi chưa có số Research + Ads-Hub (dùng chỉ tiêu theo mô hình như cũ). */
export function gateFromData(d: AffData | null, cfg: AffConfig): GateInfo | null {
  if (!d || d.source !== 'research' || !d.flags) return null
  return gateOf(d.flags.ready, d.money ?? [], cfg)
}
/** Chuỗi (ngày, giá trị) của 1 chỉ số: research từ lượt đánh giá (trước 2027: bộ đếm +1), các bước từ ngày vào giai đoạn, lợi nhuận = Thực nhận − Chi phí. */
export function metricSeries(metric: AffMetric, d: AffData, model?: Model | null): { date: string; value: number }[] {
  const ok = (m: Model) => !model || m === model
  if (metric === 'search') return d.tallies.filter((t) => ok(t.model)).map((t) => ({ date: t.date, value: Number(t.count) }))
  if (metric === 'profit') {
    // lợi nhuận đã nhận = hoa hồng đã duyệt / đã trả − tiền nạp Ads (chi tiêu × phí, thuế)
    const pm = new Map(d.projects.map((p) => [p.id, p.model]))
    const k = d.costMult ?? 1
    return d.entries.filter((e) => ok(pm.get(e.project_id) ?? 'phys')).map((e) => ({ date: e.date, value: Number(e.received) - Number(e.cost) * k }))
  }
  if (metric === 'scale_ready') return d.flags && d.today ? [{ date: d.today, value: d.flags.ready }] : []
  if (isFin(metric)) return d.fin ? finSeries(metric, d.fin, d.ws?.settings?.usd_vnd) : []
  if (isAh(metric)) return metric === 'roas' ? roasSeries(d, '', '9999-12-31', model) : ahSeries(metric, d, model)
  const st = STAGE_OF[metric]!
  return d.projects.filter((p) => ok(p.model) && p.dates[st]).map((p) => ({ date: p.dates[st]!, value: 1 }))
}
/** Số từ Ads-Hub, kể cả đơn chưa ghép được camp. Ngày của đơn = ngày đặt. */
function ahSeries(metric: AffMetric, d: AffData, model?: Model | null): { date: string; value: number }[] {
  if (!d.ah) return []
  const cm = model ? campModels(d.ah, d.ws ?? null) : null
  const ok = (camp: string | null) => !cm || (!!camp && cm.get(camp) === model)
  if (metric === 'ads_spend') return d.ah.spend.filter((s) => ok(s.camp)).map((s) => ({ date: s.d, value: Number(s.cost ?? 0) }))
  const os = d.ah.orders.filter((o) => ok(o.camp))
  if (metric === 'orders') return os.filter((o) => o.status !== 'denied').map((o) => ({ date: o.d, value: Number(o.n) }))
  return os.filter((o) => o.status === 'approved' || o.status === 'paid').map((o) => ({ date: o.d, value: Number(o.comm) }))
}
/** ROAS cộng dồn từ `from`, ghi thành các bước thay đổi để tổng các bước tới ngày N = ROAS từ đầu kỳ tới ngày N.
 *  Chưa có chi phí thì chưa có ROAS. */
function roasSeries(d: AffData, from: string, to: string, model?: Model | null): { date: string; value: number }[] {
  const by = new Map<string, { cost: number; got: number }>()
  const add = (k: 'cost' | 'got', xs: { date: string; value: number }[]) => {
    for (const x of xs) {
      if (x.date < from || x.date > to) continue
      const b = by.get(x.date) ?? { cost: 0, got: 0 }
      b[k] += x.value
      by.set(x.date, b)
    }
  }
  add('cost', ahSeries('ads_spend', d, model))
  add('got', ahSeries('comm_ok', d, model))
  let cost = 0
  let got = 0
  let prev = 0
  const out: { date: string; value: number }[] = []
  for (const [date, b] of [...by].sort(([a], [b]) => a.localeCompare(b))) {
    cost += b.cost
    got += b.got
    if (cost <= 0) continue
    out.push({ date, value: got / cost - prev })
    prev = got / cost
  }
  return out
}
/** Các lần ghi trong [from, to]. ROAS phải tính lại từ đầu kỳ, không cắt từ chuỗi dài. */
export const metricEntries = (metric: AffMetric, d: AffData, from: string, to: string, model?: Model | null) =>
  metric === 'roas' ? roasSeries(d, from, to, model) : metricSeries(metric, d, model).filter((x) => x.date >= from && x.date <= to)
export const metricSum = (metric: AffMetric, d: AffData, from: string, to: string, model?: Model | null) => metricEntries(metric, d, from, to, model).reduce((s, x) => s + x.value, 0)

/** Số thực tế của 1 tháng để lưu bản chụp khi chốt sổ (Kaizen tháng đã chốt đọc bản chụp, không đổi theo dữ liệu về sau). */
export interface MonthActuals {
  source: 'manual' | 'research'
  at: string
  counts: Record<'search' | 'chon' | 'dang_ky' | 'duyet' | 'test' | 'win' | 'profit', number>
  money: { cost: number; received: number } | null
  flags: FlagSum | null
}
export function monthActuals(d: AffData, month: string, monthEndIso: string, at: string): MonthActuals {
  const ks = ['search', 'chon', 'dang_ky', 'duyet', 'test', 'win', 'profit'] as const
  const mm = d.money?.find((x) => x.month === month)
  return {
    source: d.source ?? 'manual',
    at,
    counts: Object.fromEntries(ks.map((k) => [k, Math.round(metricSum(k, d, month, monthEndIso) * 100) / 100])) as MonthActuals['counts'],
    money: mm ? { cost: mm.cost, received: mm.received } : null,
    flags: d.flags ?? null,
  }
}

/** Chia chỉ tiêu tuần (số nguyên) cho từng ngày làm: đủ tổng, không có số lẻ. dayIndex: 0 = Thứ Hai. */
export function dayShare(weekTotal: number, workDays: number, dayIndex: number): number {
  const w = ceilCount(weekTotal)
  if (dayIndex >= workDays) return 0
  const base = Math.floor(w / workDays)
  return base + (dayIndex < w % workDays ? 1 : 0)
}

export type Level = 'day' | 'week' | 'month' | 'quarter' | 'year' | 'kickoff'
export interface KpiTargets {
  search: number
  dang_ky: number
  test: number
  win: number | null // chỉ từ cấp Tháng; null khi < 1
  profit: number | null // LN mục tiêu tháng cuối kỳ (> 0)
}
/** Các tháng (YYYY-MM-01) nằm trong [start, end]. */
export function monthsIn(start: string, end: string): string[] {
  const out: string[] = []
  for (let m = monthOf(start); m <= end; m = addMonths(m, 1)) out.push(m)
  return out
}
/** Chỉ tiêu tối thiểu (theo ngân sách) của 1 kỳ, số nguyên. `start`: ngày đầu kỳ (Ngày: chính ngày đó; Tuần: thứ Hai).
 *  paceMonth (GĐ4–5): đang ở Cổng 0 thì chỉ tiêu test lấy theo nhịp khối lượng (N test/tháng), search / đăng ký theo phễu; chưa đặt lợi nhuận. */
export function kpiTargets(level: Level, start: string, end: string, rows: AffMonth[], cfg: AffConfig, today: string, live: Live = {}, paceMonth: number | null = null): KpiTargets {
  if (paceMonth && paceMonth > 0) {
    const months = level === 'day' || level === 'week' ? 1 : monthsIn(start, end).length
    const perMonth = paceMonth
    if (level === 'week' || level === 'day') {
      const w = (perMonth * 12) / 52
      if (level === 'week') return { search: ceilCount(w * cfg.research_per_test), dang_ky: ceilCount(w * cfg.reg_per_test), test: ceilCount(w), win: null, profit: null }
      const i = isoDow(start) - 1
      const wd = cfg.working_days_week
      return { search: dayShare(w * cfg.research_per_test, wd, i), dang_ky: dayShare(w * cfg.reg_per_test, wd, i), test: dayShare(w, wd, i), win: null, profit: null }
    }
    const tests = perMonth * months
    return { search: ceilCount(tests * cfg.research_per_test), dang_ky: ceilCount(tests * cfg.reg_per_test), test: ceilCount(tests), win: null, profit: null }
  }
  const a = analyze(rows, cfg, today, live)
  if (level === 'day' || level === 'week') {
    const monday = level === 'week' ? start : start // tuần lấy theo tháng chứa ngày đầu
    const w = targetsFor([monthOf(monday)], a, rows, cfg, 'week')
    if (level === 'week') return { search: ceilCount(w.research[0]), dang_ky: ceilCount(w.reg[0]), test: ceilCount(w.tests[0]), win: null, profit: null }
    const i = isoDow(start) - 1
    const wd = cfg.working_days_week
    return { search: dayShare(w.research[0], wd, i), dang_ky: dayShare(w.reg[0], wd, i), test: dayShare(w.tests[0], wd, i), win: null, profit: null }
  }
  const t = targetsFor(monthsIn(start, end), a, rows, cfg, 'year')
  const win = t.wins ? Math.round(t.wins[0]) : 0
  return {
    search: ceilCount(t.research[0]),
    dang_ky: ceilCount(t.reg[0]),
    test: ceilCount(t.tests[0]),
    win: win >= 1 ? win : null,
    profit: t.profit && t.profit > 0 ? t.profit : null,
  }
}
/** Tự tick KA: đạt khi số đếm ≥ chỉ tiêu; chỉ bỏ tick những KA do app tự tick. Chưa đọc được số (null) thì không đổi gì. */
export function affTickChanges<K extends { id: string; done: boolean; auto_ticked: boolean; aff_metric?: AffMetric | null; aff_target?: number | null }>(kas: K[], count: (k: K) => number | null) {
  const out: { id: string; done: boolean; auto_ticked: boolean }[] = []
  for (const k of kas) {
    if (!k.aff_metric || k.aff_target === null || k.aff_target === undefined) continue
    const n = count(k)
    if (n === null) continue
    const reach = n >= k.aff_target
    if (reach && !k.done) out.push({ id: k.id, done: true, auto_ticked: true })
    else if (!reach && k.done && k.auto_ticked) out.push({ id: k.id, done: false, auto_ticked: false })
  }
  return out
}
