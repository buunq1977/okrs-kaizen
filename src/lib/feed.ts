/* Bản tin "Từ lần xem trước" (SPEC §14): so số hiện tại với số ở lần xem trước. Logic thuần, có test. */
import { AREA_NAME, KIND_NAME, type LongSum } from './longCalc'
import type { SColor } from './numeric'
import { isAutoKr } from './rollup'

/** Số đã xem. a = thực tế, p = %, c = màu tình trạng. KA: 1 = đã xong. */
export interface Seen {
  krs: Record<string, { a: number; p: number | null; c: SColor }>
  os: Record<string, number>
  kas: Record<string, 0 | 1>
}
export interface NowKr {
  id: string
  title: string
  unit: string
  target: number | null
  /** null = chưa đọc được nguồn hoặc KR chưa có số: bỏ qua, giữ số đã xem. */
  a: number | null
  p: number | null
  c: SColor
  source: string
}
export interface NowO {
  id: string
  title: string
  /** VD "O tháng · Công việc / Tài chính" */
  label: string
  screen: string
  date: string
  /** null = chưa tính được, hoặc còn KR chưa đọc được nguồn. */
  p: number | null
  krs: NowKr[]
  kas: { id: string; title: string; done: boolean; auto: boolean; count: number | null; target: number | null }[]
}

export type Mark = 'reached' | 'red' | 'green'
export type FeedItem =
  | { type: 'kr'; id: string; title: string; unit: string; from: number; to: number; target: number | null; mark: Mark | null; source: string }
  | { type: 'ka'; id: string; title: string; count: number | null; target: number | null }
export interface FeedGroup {
  o: NowO
  /** % của O trước → sau (null = không đổi) */
  pct: { from: number; to: number } | null
  items: FeedItem[]
}

const has = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k)

/** Dữ liệu đọc từ database có thể trống hoặc thiếu phần: đưa về đủ 3 nhóm. */
export function toSeen(x: unknown): Seen {
  const v = (x ?? {}) as Partial<Seen>
  return { krs: v.krs ?? {}, os: v.os ?? {}, kas: v.kas ?? {} }
}

/** Số hiện tại ở dạng lưu. Thứ chưa đọc được thì giữ số đã xem trong `old`. */
export function snapshot(now: NowO[], old: Seen): Seen {
  const out: Seen = { krs: {}, os: {}, kas: {} }
  for (const o of now) {
    if (o.p !== null) out.os[o.id] = o.p
    else if (has(old.os, o.id)) out.os[o.id] = old.os[o.id]
    for (const k of o.krs) {
      if (k.a !== null) out.krs[k.id] = { a: k.a, p: k.p, c: k.c }
      else if (has(old.krs, k.id)) out.krs[k.id] = old.krs[k.id]
    }
    for (const a of o.kas) out.kas[a.id] = a.done ? 1 : 0
  }
  return out
}

/** O, KR mới lập sau lần xem trước: lấy số hiện tại làm mốc (không báo là "thay đổi"). null = không có gì mới. */
export function withNew(now: NowO[], seen: Seen): Seen | null {
  const cur = snapshot(now, seen)
  const newKrs = Object.keys(cur.krs).filter((id) => !has(seen.krs, id))
  const newOs = Object.keys(cur.os).filter((id) => !has(seen.os, id))
  if (!newKrs.length && !newOs.length) return null
  const out: Seen = { krs: { ...seen.krs }, os: { ...seen.os }, kas: { ...seen.kas } }
  for (const id of newKrs) out.krs[id] = cur.krs[id]
  for (const id of newOs) out.os[id] = cur.os[id]
  return out
}

function markOf(b: { p: number | null; c: SColor }, k: NowKr): Mark | null {
  if (k.p !== null && k.p >= 100 && b.p !== null && b.p < 100) return 'reached'
  if (b.c === 'none' || k.c === b.c) return null
  return k.c === 'red' ? 'red' : k.c === 'green' ? 'green' : null
}

/** Những gì đổi từ lần xem trước, gom theo O. O có KR đạt đích / đổi đỏ / đổi xanh lên trước, còn lại giữ thứ tự đưa vào. */
export function diff(seen: Seen, now: NowO[]): FeedGroup[] {
  const out: FeedGroup[] = []
  for (const o of now) {
    const items: FeedItem[] = []
    for (const k of o.krs) {
      const b = seen.krs[k.id]
      if (!b || k.a === null) continue
      const mark = markOf(b, k)
      if (k.a !== b.a || mark) items.push({ type: 'kr', id: k.id, title: k.title, unit: k.unit, from: b.a, to: k.a, target: k.target, mark, source: k.source })
    }
    for (const a of o.kas) if (a.done && a.auto && seen.kas[a.id] !== 1) items.push({ type: 'ka', id: a.id, title: a.title, count: a.count, target: a.target })
    const from = seen.os[o.id]
    const pct = o.p !== null && from !== undefined && from !== o.p ? { from, to: o.p } : null
    if (items.length || pct) out.push({ o, pct, items })
  }
  const rank = (g: FeedGroup) => (g.items.some((i) => i.type === 'kr' && i.mark) ? 0 : 1)
  return out.sort((a, b) => rank(a) - rank(b))
}

/** Tên nguồn hiện trong bản tin, lấy từ lần ghi gần nhất của KR. */
export function sourceName(auto: boolean, last: string | undefined): string {
  if (!last) return ''
  if (auto || last.startsWith('KR con')) return last
  return last.startsWith('tuần ') ? 'Kaizen tuần' : 'nhập tay'
}

/** O kỳ dài kèm KR ở dạng so sánh được. */
export function fromLong(sm: LongSum): NowO[] {
  return sm.objs.map(({ o, krs, pct }) => {
    const ks = krs.map(({ kr, st, src }) => ({ id: kr.id, title: kr.title || 'KR chưa đặt tên', unit: kr.unit ?? '', target: kr.target ?? null, a: st.actual, p: st.pct, c: st.color, source: sourceName(isAutoKr(kr), src) }))
    // Có KR đủ Từ–Đến mà không ra số = chưa đọc được nguồn: % của O lúc này không tin được
    const lost = krs.some((x) => x.kr.baseline != null && x.kr.target != null && x.st.actual === null)
    return { id: o.id, title: o.title, label: `${sm.kind === 'kickoff' ? KIND_NAME.kickoff : 'O ' + KIND_NAME[sm.kind].toLowerCase()} · ${AREA_NAME[o.area!]}`, screen: sm.kind, date: sm.start, p: lost ? null : pct, krs: ks, kas: [] }
  })
}
