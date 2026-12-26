/* Kết quả Ads-Hub theo người phụ trách (SPEC §9.6), chỉ dùng cho chủ. Logic thuần.
   Camp → link affiliate (ref_key) → đăng ký Research → người phụ trách. Một link nằm ở nhiều đăng ký thì tính cho đăng ký đầu tiên, giống Sổ dự án.
   Cách tính từng số giống KR tự đếm cùng tên, nên cộng mọi dòng = số cả nhóm. */
import { researchCount, wsHits } from './affResearch'
import { buildLedger, researchProjects, type AhData, type WsData } from './affSource'

export interface PersonRow {
  kind: 'person' | 'none' | 'unmatched' // none = đăng ký chưa gán; unmatched = camp hoặc đơn chưa ghép được đăng ký nào
  email: string // chỉ có khi kind = person
  cost: number
  orders: number // chờ + đã duyệt + đã trả
  comm: number // đã duyệt + đã trả
  roas: number | null // null = chưa có chi phí, hoặc dòng chưa ghép được (đơn và chi phí ở đó không cùng camp)
  wins: number
  research: number | null // lượt đánh giá người này lưu, không theo người phụ trách; null = chưa đọc được
}
export interface PeopleReport {
  rows: PersonRow[]
  total: Omit<PersonRow, 'kind' | 'email'>
  /** Link có số trong kỳ mà các đăng ký dùng chung khác người phụ trách: số đang tính hết cho `owner`. */
  shared: { name: string; owner: string; others: string[] }[]
  noRate: number // số dòng chi phí chưa quy được USD (Ads-Hub thiếu tỷ giá), chưa nằm trong tổng
}

const NONE = ''
const UNMATCHED = '?'
const norm = (s?: string | null) => (s ?? '').trim().toLowerCase()
const round2 = (x: number) => Math.round(x * 100) / 100
const roasOf = (cost: number, comm: number) => (cost > 0 ? comm / cost : null)

/** isWin: đăng ký đạt chuẩn winner (winnerIds của Sổ dự án). */
export function peopleReport(ws: WsData, ah: AhData, from: string, to: string, isWin: (regId: number) => boolean): PeopleReport {
  const inR = (d?: string | null) => !!d && d >= from && d <= to
  const sum = new Map<string, { cost: number; orders: number; comm: number; wins: number }>()
  const at = (k: string) => {
    let r = sum.get(k)
    if (!r) sum.set(k, (r = { cost: 0, orders: 0, comm: 0, wins: 0 }))
    return r
  }
  // Ai đang được giao việc thì luôn có dòng, kể cả khi kỳ này chưa có số
  for (const x of [...ws.regs, ...ws.projects]) if (norm(x.assignee)) at(norm(x.assignee))

  const regsByRef = new Map<string, WsData['regs']>()
  for (const r of ws.regs) if (r.ref_key) regsByRef.set(r.ref_key, [...(regsByRef.get(r.ref_key) ?? []), r])
  const refOf = new Map<string, string>()
  for (const c of ah.camps) if (c.ref_key && regsByRef.has(c.ref_key)) refOf.set(c.camp, c.ref_key)
  const used = new Set<string>()
  const who = (camp: string | null) => {
    const ref = camp ? refOf.get(camp) : undefined
    if (!ref) return UNMATCHED
    used.add(ref)
    return norm(regsByRef.get(ref)![0].assignee) || NONE
  }

  let noRate = 0
  for (const s of ah.spend) {
    if (!inR(s.d)) continue
    if (s.cost === null || s.cost === undefined) noRate++
    at(who(s.camp)).cost += Number(s.cost ?? 0)
  }
  for (const o of ah.orders) {
    if (!inR(o.d) || o.status === 'denied') continue
    const r = at(who(o.camp))
    r.orders += Number(o.n)
    if (o.status !== 'pending') r.comm += Number(o.comm)
  }
  const regById = new Map(ws.regs.map((r) => [`ws-${r.id}`, r]))
  for (const p of researchProjects(ws, ah, buildLedger(ws, ah), isWin).projects) if (inR(p.dates.win)) at(norm(regById.get(p.id)?.assignee) || NONE).wins++

  const hits = wsHits(ws).filter((h) => inR(h.date))
  const got = new Map<string, number>()
  for (const h of hits) {
    got.set(h.by, (got.get(h.by) ?? 0) + 1)
    at(h.by)
  }

  const order = { person: 0, none: 1, unmatched: 2 }
  const rows = [...sum]
    .map(([k, v]): PersonRow => {
      const kind = k === NONE ? 'none' : k === UNMATCHED ? 'unmatched' : 'person'
      return { kind, email: kind === 'person' ? k : '', cost: round2(v.cost), orders: v.orders, comm: round2(v.comm), roas: kind === 'unmatched' ? null : roasOf(v.cost, v.comm), wins: v.wins, research: ws.reviews ? (got.get(k) ?? 0) : null }
    })
    .sort((a, b) => order[a.kind] - order[b.kind] || b.cost - a.cost || a.email.localeCompare(b.email))
  const t = [...sum.values()].reduce((a, v) => ({ cost: a.cost + v.cost, orders: a.orders + v.orders, comm: a.comm + v.comm, wins: a.wins + v.wins }), { cost: 0, orders: 0, comm: 0, wins: 0 })

  const names = new Map(ws.projects.map((p) => [p.id, p.name]))
  const shared = [...used].flatMap((ref) => {
    const [first, ...rest] = regsByRef.get(ref)!
    const others = [...new Set(rest.map((r) => norm(r.assignee)))].filter((e) => e !== norm(first.assignee))
    return others.length ? [{ name: names.get(first.project_id) ?? `Dự án #${first.project_id}`, owner: norm(first.assignee), others }] : []
  })
  return { rows, total: { ...t, cost: round2(t.cost), comm: round2(t.comm), roas: roasOf(t.cost, t.comm), research: ws.reviews ? researchCount(hits, from, to).total : null }, shared, noRate }
}
