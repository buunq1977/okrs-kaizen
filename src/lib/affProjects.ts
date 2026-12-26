/* Sổ dự án Affiliate: giai đoạn phễu, chỉ số theo bảng của Luca, cờ win/dừng, đếm, đo hệ số. Logic thuần. */
import type { PhysCoeffs, SaasCoeffs } from './affiliate'
import { daysBetween } from './dates'

export type Model = 'phys' | 'tools_ai' | 'saas'
export type Stage = 'research' | 'dat_loc' | 'dang_ky' | 'duoc_duyet' | 'test' | 'win' | 'dung'
export type OpStatus = 'scale' | 'duy_tri' | 'theo_doi' | 'dung'
export interface AffProject {
  id: string
  name: string
  link: string
  model: Model
  network: string
  niche: string
  geo: string
  stage: Stage
  dates: Partial<Record<Stage, string>>
  op_status: OpStatus | null
  ext_reason: string
  stop_reason: string
  note: string
  created_at: string
  /* Migration 013: dòng nối với 1 đăng ký ở Research (chỉ để lưu lý do mở rộng, checklist scale). Không phải dự án nhập tay. */
  ws_reg_id?: number | null
  scale_check?: Record<string, boolean>
  scale_override_reason?: string
}
export interface AffEntry {
  id: string
  project_id: string
  date: string
  cost: number
  revenue: number
  received: number
  orders: number
  refs: number
  customers: number
  note: string
}

/** Quy trình: search (chỉ đếm số) → chọn dự án → đăng ký → duyệt link affiliate → lên camp test → thắng / dừng.
 *  Dự án vào Sổ từ bước "Đã chọn"; 'research' chỉ còn cho dữ liệu cũ. */
export const STAGES: Stage[] = ['dat_loc', 'dang_ky', 'duoc_duyet', 'test', 'win']
export const STAGE_NAME: Record<Stage, string> = {
  research: 'Search (cũ)',
  dat_loc: 'Đã chọn',
  dang_ky: 'Đã đăng ký',
  duoc_duyet: 'Đã duyệt link',
  test: 'Lên camp test',
  win: 'Thắng',
  dung: 'Dừng',
}
export const MODEL_NAME: Record<Model, string> = { phys: 'Vật lý', tools_ai: 'Tools AI', saas: 'SaaS' }
export const OP_NAME: Record<OpStatus, string> = { scale: 'Scale', duy_tri: 'Duy trì', theo_doi: 'Theo dõi', dung: 'Dừng' }
/** Màu theo bảng giải nghĩa của Luca: Scale xanh lá, Duy trì xanh dương, Theo dõi vàng, Dừng đỏ. */
export const OP_COLOR: Record<OpStatus, string> = { scale: 'green', duy_tri: 'blue', theo_doi: 'yellow', dung: 'red' }

/** Giai đoạn kế tiếp; ghi ngày vào giai đoạn mới (giữ ngày cũ nếu đã có). */
export function advance(p: Pick<AffProject, 'stage' | 'dates'>, to: Stage, date: string): Pick<AffProject, 'stage' | 'dates'> {
  return { stage: to, dates: { ...p.dates, [to]: p.dates[to] ?? date } }
}
export const nextStage = (s: Stage): Stage | null => {
  if (s === 'research') return 'dat_loc'
  const i = STAGES.indexOf(s)
  return i >= 0 && i < STAGES.length - 1 ? STAGES[i + 1] : null
}
/** Đã từng tới giai đoạn `s` (theo ngày đã ghi). */
export const reached = (p: Pick<AffProject, 'dates'>, s: Stage) => !!p.dates[s]

/* ---------- Tổng + chỉ số ---------- */
export interface Totals {
  cost: number
  revenue: number
  received: number
  orders: number
  refs: number
  customers: number
}
export const ZERO: Totals = { cost: 0, revenue: 0, received: 0, orders: 0, refs: 0, customers: 0 }
export function totals(entries: Pick<AffEntry, keyof Totals | 'date'>[], from?: string, to?: string): Totals {
  const t = { ...ZERO }
  for (const e of entries) {
    if ((from && e.date < from) || (to && e.date > to)) continue
    t.cost += Number(e.cost)
    t.revenue += Number(e.revenue)
    t.received += Number(e.received)
    t.orders += Number(e.orders)
    t.refs += Number(e.refs)
    t.customers += Number(e.customers)
  }
  return t
}
const div = (a: number, b: number) => (b > 0 ? a / b : null)
/** Chỉ số theo bảng giải nghĩa: CPA, Payout, ROAS, ROI % (trên Thực nhận), % Duyệt, Lợi nhuận. */
export function metrics(t: Totals) {
  return {
    profit: t.received - t.cost,
    cpa: div(t.cost, t.orders),
    payout: div(t.received, t.orders),
    roas: div(t.revenue, t.cost),
    roi: t.cost > 0 ? ((t.received - t.cost) / t.cost) * 100 : null,
    approval: t.revenue > 0 ? (t.received / t.revenue) * 100 : null,
  }
}
/** Loại theo bảng: Winner (thắng) · Ra đơn (đã test, có đơn) · Test (đã test, chưa có đơn). */
export function kindOf(p: Pick<AffProject, 'stage' | 'dates'>, t: Totals): 'Winner' | 'Ra đơn' | 'Test' | null {
  if (p.stage === 'win') return 'Winner'
  if (p.stage === 'test' || p.dates.test) return t.orders > 0 ? 'Ra đơn' : 'Test'
  return null
}

/* ---------- Cờ: nên dừng / đạt tiêu chí thắng ---------- */
export interface Flags {
  cap: number // trần tiền test của dự án
  kill: boolean // đã tiêu ≥ trần mà chưa có đơn
  overCap: boolean // tiêu vượt trần (kể cả khi có đơn) mà chưa thắng
  winReady: boolean // đạt tiêu chí thắng: ≥ N đơn và ROAS theo thực nhận dự kiến ≥ ngưỡng
}
/** approvalPct = % duyệt lịch sử của mô hình (null = chưa có, coi như 100%). Thực nhận dự kiến = max(đã nhận, doanh số × % duyệt).
 *  roaMin = ngưỡng ROAS thực nhận để là ứng viên thắng, dùng chung mọi mô hình (Research "Lãi tốt"); không có thì lấy ROAS scale của Vật lý.
 *  (Sửa lỗi cũ: dự án SaaS trước đây so với ngưỡng của Vật lý dù không truyền ngưỡng chung.) */
export function flags(
  p: Pick<AffProject, 'stage' | 'ext_reason'> & { model: string },
  t: Totals,
  c: { phys: PhysCoeffs; saas: SaasCoeffs; tools?: SaasCoeffs },
  capMult: number,
  winMinOrders: number,
  approvalPct: number | null = null,
  roaMin?: number | null,
): Flags {
  const testCost = p.model === 'phys' ? c.phys.test_cost : p.model === 'tools_ai' ? (c.tools ?? c.saas).test_cost : c.saas.test_cost
  const cap = testCost * (p.ext_reason.trim() ? capMult : 1)
  const testing = p.stage === 'test'
  const expected = Math.max(t.received, t.revenue * ((approvalPct ?? 100) / 100))
  const roa = roaMin && roaMin > 0 ? roaMin : c.phys.roas
  return {
    cap,
    kill: testing && t.orders === 0 && t.cost >= cap,
    overCap: testing && t.cost > cap,
    winReady: testing && t.orders >= winMinOrders && t.cost > 0 && expected / t.cost >= roa,
  }
}

/* ---------- Đếm research theo ngày (bộ đếm +1 cũ; từ 2027 dựng từ lượt đánh giá, xem affResearch.ts) ---------- */
export interface Tally {
  id: string
  date: string
  kind: 'search'
  model: Model
  count: number
  reject_reasons?: Record<string, number> // 013: số lần loại theo nhãn trong ngày
}
/** Bộ đếm "loại vì…": cộng / trừ 1 lần cho 1 nhãn (không âm, nhãn về 0 thì bỏ). */
export function bumpReject(r: Record<string, number> | null | undefined, label: string, delta: number): Record<string, number> {
  const out = { ...(r ?? {}) }
  const v = Math.max(0, (out[label] ?? 0) + delta)
  if (v) out[label] = v
  else delete out[label]
  return out
}
/** Tổng số lần loại theo nhãn trong khoảng ngày (theo mô hình nếu có). */
export function rejectSum(ts: Pick<Tally, 'date' | 'model' | 'reject_reasons'>[], from: string, to: string, model?: Model): Record<string, number> {
  const out: Record<string, number> = {}
  for (const t of ts) {
    if (t.date < from || t.date > to || (model && t.model !== model)) continue
    for (const [k, v] of Object.entries(t.reject_reasons ?? {})) out[k] = (out[k] ?? 0) + Number(v)
  }
  return out
}
export const searchSum = (ts: Pick<Tally, 'date' | 'model' | 'count'>[], from: string, to: string, model?: Model) =>
  ts.filter((t) => t.date >= from && t.date <= to && (!model || t.model === model)).reduce((s, t) => s + Number(t.count), 0)

/* ---------- Đếm theo kỳ (dùng cho KR tự đếm) ---------- */
export interface Counts {
  search: number // từ bộ đếm search
  chon: number
  dang_ky: number
  duyet: number
  test: number
  win: number
}
export function countBetween(ps: Pick<AffProject, 'dates' | 'model'>[], ts: Pick<Tally, 'date' | 'model' | 'count'>[], from: string, to: string, model?: Model): Counts {
  const inR = (d?: string) => !!d && d >= from && d <= to
  const xs = model ? ps.filter((p) => p.model === model) : ps
  return {
    search: searchSum(ts, from, to, model),
    chon: xs.filter((p) => inR(p.dates.dat_loc)).length,
    dang_ky: xs.filter((p) => inR(p.dates.dang_ky)).length,
    duyet: xs.filter((p) => inR(p.dates.duoc_duyet)).length,
    test: xs.filter((p) => inR(p.dates.test)).length,
    win: xs.filter((p) => inR(p.dates.win)).length,
  }
}

/* ---------- Đo hệ số thật ---------- */
export interface Measured {
  n_tests: number
  n_wins: number // số winner (camp Lãi đạt WinRule) trong chính các test của kỳ
  n_scaled: number // số winner đã scale: từng có ≥ SCALE_ORDERS đơn trong 30 ngày
  test_cost: number | null // chi phí TB mỗi dự án đã test (winner: tới trước ngày đủ số đơn)
  tests_per_win: number | null
  order_rate: number | null // % dự án test có đơn
  approval: number | null // % duyệt = thực nhận / doanh số
  win_profit: number | null // lợi nhuận TB / winner đã scale / tháng, cả đời camp, trước phí nạp và thuế (mô hình trừ riêng); null khi chưa đủ MIN_SCALED camp
  reg_per_test: number | null
  research_per_test: number | null // số search / 1 test
  reg_approved: number | null // % đăng ký được duyệt link
}
/** Đã scale = ≥ 30 đơn trong 30 ngày (SPEC §9.4). Lợi nhuận 1 thắng chỉ đo khi có đủ 3 camp như vậy: camp mức test không so được với hệ số của mô hình. */
export const SCALE_ORDERS = 30
export const MIN_SCALED = 3
/** Từng có ≥ SCALE_ORDERS đơn trong 30 ngày liền nhau. */
export const everScaled = (xs: { date: string; orders: number }[]) =>
  xs.some((e) => xs.reduce((s, x) => (x.date <= e.date && daysBetween(x.date, e.date) < 30 ? s + Number(x.orders) : s), 0) >= SCALE_ORDERS)
/** Chuẩn winner: giống "Ứng viên thắng" (winCheck), ROAS từ mức Lãi tốt; đã scale thì chỉ cần giữ từ mức Lãi (scaleRoas), vì tăng ngân sách làm ROAS giảm. approval = % duyệt đo được, null → tính đơn chờ đủ 100%. */
export interface WinRule {
  orders: number
  roas: number
  scaleRoas: number
  approval: number | null
}
/** Kết quả cả đời của 1 camp tới ngày `to`; null = chưa đạt chuẩn winner. testCost = chi phí trước ngày đủ số đơn. */
export function winnerLife(es: AffEntry[], to: string, w: WinRule): { profit: number; months: number; testCost: number; scaled: boolean } | null {
  const xs = es.filter((e) => e.date <= to && (Number(e.cost) || Number(e.orders))).sort((a, b) => a.date.localeCompare(b.date))
  const t = totals(xs)
  const comm = t.received + (Math.max(0, t.revenue - t.received) * (w.approval ?? 100)) / 100
  const scaled = everScaled(xs)
  if (t.orders < w.orders || t.cost <= 0 || comm / t.cost < (scaled ? w.scaleRoas : w.roas)) return null
  let n = 0
  const hit = xs.find((e) => (n += Number(e.orders)) >= w.orders)!.date
  return {
    profit: comm - t.cost,
    months: Math.max(1, (daysBetween(xs[0].date, xs[xs.length - 1].date) + 1) / (365 / 12)),
    testCost: totals(xs, undefined, prevDay(hit)).cost,
    scaled,
  }
}
/** Đo trên các dự án của 1 mô hình có ngày vào giai đoạn trong [from, to]. */
export function measure(ps: AffProject[], es: AffEntry[], ts: Pick<Tally, 'date' | 'model' | 'count'>[], model: Model, from: string, to: string, rule: WinRule = { orders: 5, roas: 4.5, scaleRoas: 3, approval: null }): Measured {
  const byP = new Map<string, AffEntry[]>()
  for (const e of es) byP.set(e.project_id, [...(byP.get(e.project_id) ?? []), e])
  const inR = (d?: string) => !!d && d >= from && d <= to
  const xs = ps.filter((p) => p.model === model)
  const tested = xs.filter((p) => inR(p.dates.test))
  const life = new Map(xs.filter((p) => p.dates.win).map((p) => [p.id, winnerLife(byP.get(p.id) ?? [], to, rule)]))
  const wins = tested.filter((p) => life.get(p.id))
  const scaled = xs.filter((p) => inR(p.dates.win) && life.get(p.id)?.scaled)
  const costs = tested.map((p) => life.get(p.id)?.testCost ?? totals(byP.get(p.id) ?? [], undefined, to).cost)
  const withOrders = tested.filter((p) => totals(byP.get(p.id) ?? []).orders > 0).length
  const all = totals(xs.flatMap((p) => byP.get(p.id) ?? []), from, to)
  const winMonthly = scaled.map((p) => life.get(p.id)!.profit / life.get(p.id)!.months)
  const regs = xs.filter((p) => inR(p.dates.dang_ky)).length
  const research = searchSum(ts, from, to, model)
  const approvedRegs = xs.filter((p) => inR(p.dates.dang_ky) && p.dates.duoc_duyet).length
  return {
    n_tests: tested.length,
    n_wins: wins.length,
    n_scaled: scaled.length,
    test_cost: tested.length ? costs.reduce((a, b) => a + b, 0) / tested.length : null,
    tests_per_win: wins.length ? tested.length / wins.length : null,
    order_rate: tested.length ? (withOrders / tested.length) * 100 : null,
    approval: all.revenue > 0 ? (all.received / all.revenue) * 100 : null,
    win_profit: winMonthly.length >= MIN_SCALED ? winMonthly.reduce((a, b) => a + b, 0) / winMonthly.length : null,
    reg_per_test: tested.length ? regs / tested.length : null,
    research_per_test: tested.length ? research / tested.length : null,
    reg_approved: regs ? (approvedRegs / regs) * 100 : null,
  }
}
const prevDay = (d: string) => {
  const x = new Date(d + 'T00:00:00')
  x.setDate(x.getDate() - 1)
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`
}

/** Lợi nhuận đã nhận của mọi dự án trong khoảng ngày (Thực nhận − Chi phí). */
export const receivedProfit = (es: AffEntry[], from: string, to: string) => {
  const t = totals(es, from, to)
  return t.received - t.cost
}

/* ---------- Nhập từ Excel/CSV ---------- */
export interface ImportRow {
  name: string
  link: string
  model: Model
  network: string
  stage: Stage
  op_status: OpStatus | null
  date: string
  totals: Totals
}
const norm = (s: unknown) =>
  String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9%]+/g, ' ')
    .trim()
const HEAD: [keyof ImportRow | keyof Totals | 'kind' | 'status', RegExp][] = [
  ['name', /^(ten|du an|ten du an|project|store|offer|ten store)\b/],
  ['link', /^(link|url|website)/],
  ['model', /^(mo hinh|loai hinh|model)/],
  ['network', /^(network|mang|nen tang)/],
  ['kind', /^loai\b/],
  ['status', /^(trang thai|status)/],
  ['date', /^(ngay|date|thang)/],
  ['cost', /^chi phi/],
  ['revenue', /^doanh so/],
  ['received', /^thuc nhan/],
  ['orders', /^(so don|don\b|orders?)/],
]
const num = (v: unknown) => {
  if (typeof v === 'number') return v
  const s = String(v ?? '').replace(/[$\s]/g, '')
  if (!s) return 0
  const neg = /^\(.*\)$/.test(s) || s.startsWith('-')
  const n = Number(s.replace(/[()-]/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'))
  return Number.isFinite(n) ? (neg ? -n : n) : 0
}
const isoDate = (v: unknown, fallback: string) => {
  if (typeof v === 'number' && v > 20000 && v < 80000) {
    const d = new Date(Date.UTC(1899, 11, 30) + v * 86400000)
    return d.toISOString().slice(0, 10)
  }
  const s = String(v ?? '').trim()
  let m = s.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (m) return `${m[1]}-${m[2]}-${m[3]}`
  m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/)
  if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`
  return fallback
}
/** Đọc bảng (mảng các dòng). Dòng tiêu đề = dòng đầu có cột "Chi phí". Bỏ dòng không có tên. */
export function parseImport(table: unknown[][], today: string): { rows: ImportRow[]; missing: string[] } {
  const hi = table.findIndex((r) => r.some((c) => /^chi phi/.test(norm(c))))
  if (hi < 0) return { rows: [], missing: ['Không thấy dòng tiêu đề có cột "Chi phí"'] }
  const cols: Partial<Record<string, number>> = {}
  table[hi].forEach((c, i) => {
    const h = norm(c)
    for (const [k, re] of HEAD) if (cols[k] === undefined && re.test(h)) cols[k] = i
  })
  const missing = cols.name === undefined ? ['Cột tên dự án (Tên / Dự án / Store)'] : []
  if (missing.length) return { rows: [], missing }
  const get = (r: unknown[], k: string) => (cols[k] === undefined ? '' : r[cols[k]!])
  const rows: ImportRow[] = []
  for (const r of table.slice(hi + 1)) {
    const name = String(get(r, 'name') ?? '').trim()
    if (!name || /^(tong|total)/.test(norm(name))) continue
    const kind = norm(get(r, 'kind'))
    const st = norm(get(r, 'status'))
    const op: OpStatus | null = /scale/.test(st) ? 'scale' : /duy tri/.test(st) ? 'duy_tri' : /theo doi/.test(st) ? 'theo_doi' : /dung|tat/.test(st) ? 'dung' : null
    const stage: Stage = op === 'dung' ? 'dung' : /winner|thang/.test(kind) ? 'win' : 'test'
    rows.push({
      name,
      link: String(get(r, 'link') ?? '').trim(),
      model: /saas|so\b|phan mem/.test(norm(get(r, 'model'))) ? 'saas' : 'phys',
      network: String(get(r, 'network') ?? '').trim(),
      stage,
      op_status: op,
      date: isoDate(get(r, 'date'), today),
      totals: {
        cost: Math.max(0, num(get(r, 'cost'))),
        revenue: Math.max(0, num(get(r, 'revenue'))),
        received: Math.max(0, num(get(r, 'received'))),
        orders: Math.max(0, num(get(r, 'orders'))),
        refs: 0,
        customers: 0,
      },
    })
  }
  return { rows, missing }
}
