/* Research tự đếm từ lịch sử đánh giá ở Workspace (project_reviews), thay bộ đếm +1 từ RESEARCH_FROM (SPEC §9.1). Logic thuần.
   Tính 1 research = 1 kết luận Đạt / Không đạt. Rà cũ hàng loạt, chủ duyệt, chủ trả lại không tính. */
import { searchSum, type Tally } from './affProjects'
import { modelOfType, vnDate, type Model3, type WsData, type WsReview } from './affSource'

/** Ngày bắt đầu tự đếm. Trước ngày này giữ số +1 cũ; không ngày nào cộng cả hai. */
export const RESEARCH_FROM = '2027-01-01'
/** Đánh giá lại cùng dự án phải cách lần đã tính ít nhất chừng này ngày mới tính thêm. */
export const RESEARCH_GAP_DAYS = 30

export interface ResearchHit {
  date: string // ngày giờ VN
  project_id: number
  by: string
  first: boolean // lần đánh giá đầu của dự án; false = đánh giá lại
  reasons: string[]
}
const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400e3)
const norm = (s?: string | null) => (s ?? '').trim().toLowerCase()

/** Các lượt được tính. Lọc trùng trên cả nhóm trước, rồi mới lấy phần của 1 người: cộng mọi người = số cả nhóm. */
export function researchHits(reviews: WsReview[] | undefined, me?: string): ResearchHit[] {
  const last = new Map<number, string>()
  const out: ResearchHit[] = []
  const xs = (reviews ?? []).filter((r) => r.kind === 'danh_gia').sort((a, b) => Date.parse(a.created_at) - Date.parse(b.created_at) || a.id - b.id)
  for (const r of xs) {
    const date = vnDate(r.created_at)
    const prev = last.get(r.project_id)
    if (prev && days(prev, date) < RESEARCH_GAP_DAYS) continue
    last.set(r.project_id, date)
    out.push({ date, project_id: r.project_id, by: norm(r.created_by), first: r.is_first, reasons: r.reasons ?? [] })
  }
  return me === undefined ? out : out.filter((h) => h.by === norm(me))
}

/** Lượt của người đang xem (nhân viên: chỉ phần mình), từ ngày tự đếm. */
export const wsHits = (ws: Pick<WsData, 'reviews' | 'me'> | null | undefined) => researchHits(ws?.reviews, ws?.me).filter((h) => h.date >= RESEARCH_FROM)

/** Số theo ngày để đếm KR/KA: bộ đếm +1 cũ trước RESEARCH_FROM, lượt đánh giá từ ngày đó. Loại dự án trống tính như Vật lý, giống đăng ký. */
export function withResearch(tallies: Tally[], ws: WsData | null): Tally[] {
  const model = new Map((ws?.projects ?? []).map((p) => [p.id, modelOfType(p.type_code)]))
  const by = new Map<string, Tally>()
  for (const h of wsHits(ws)) {
    const m: Model3 = model.get(h.project_id) ?? 'phys'
    const id = `ws-${h.date}-${m}`
    const t: Tally = by.get(id) ?? { id, date: h.date, kind: 'search', model: m, count: 0, reject_reasons: {} }
    t.count++
    for (const r of h.reasons) t.reject_reasons![r] = (t.reject_reasons![r] ?? 0) + 1
    by.set(id, t)
  }
  return [...tallies.filter((t) => t.date < RESEARCH_FROM), ...by.values()]
}

export interface ResearchCount {
  total: number
  fresh: number
  again: number
}
export function researchCount(hits: ResearchHit[], from: string, to: string): ResearchCount {
  const xs = hits.filter((h) => h.date >= from && h.date <= to)
  const fresh = xs.filter((h) => h.first).length
  return { total: xs.length, fresh, again: xs.length - fresh }
}

/** Tổng research trong [from, to] cho Sổ dự án; null = đã tới ngày tự đếm mà chưa đọc được Research. auto = false: bản không cấu hình Research, luôn dùng bộ đếm +1. */
export function researchSum(tallies: Tally[], ws: WsData | null | undefined, from: string, to: string, today: string, auto = true): number | null {
  if (!auto) return searchSum(tallies, from, to)
  if (today >= RESEARCH_FROM && to >= RESEARCH_FROM && !ws?.reviews) return null
  return searchSum(withResearch(tallies, ws ?? null), from, to)
}
