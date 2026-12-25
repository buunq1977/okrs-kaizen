/* Số Ads-Hub của nhân viên (SPEC §9.6). Logic thuần, có test.
   Worker okrs-push gộp số Ads-Hub theo đăng ký × ngày (regDaily) và ghi sang Workspace; app của nhân viên đọc lại phần mình phụ trách
   rồi dựng thành AhData (mineAh), để mọi KR tự đếm dùng chung một cách tính với chủ. */
import type { AhData, WsData } from './affSource'

/** 1 đăng ký × 1 ngày: c = chi phí USD, o = số đơn (trừ đơn huỷ), m = hoa hồng đã duyệt + đã trả. Khớp okr_reg_save ở Workspace. */
export interface RegDay {
  r: number
  d: string
  c: number
  o: number
  m: number
}
const round2 = (x: number) => Math.round(x * 100) / 100

/** Camp → link affiliate → đăng ký đầu tiên dùng link đó (giống Sổ dự án). Camp, đơn chưa ghép được thì bỏ. */
export function regDaily(ws: Pick<WsData, 'regs'>, ah: AhData): RegDay[] {
  const regOf = new Map<string, number>()
  for (const r of ws.regs) if (r.ref_key && !regOf.has(r.ref_key)) regOf.set(r.ref_key, r.id)
  const campReg = new Map<string, number>()
  for (const c of ah.camps) {
    const r = c.ref_key ? regOf.get(c.ref_key) : undefined
    if (r !== undefined) campReg.set(c.camp, r)
  }
  const by = new Map<string, RegDay>()
  const at = (camp: string | null, d: string) => {
    const r = camp ? campReg.get(camp) : undefined
    if (r === undefined) return null
    const k = `${r}|${d}`
    let x = by.get(k)
    if (!x) by.set(k, (x = { r, d, c: 0, o: 0, m: 0 }))
    return x
  }
  for (const s of ah.spend) {
    const x = Number(s.cost ?? 0) ? at(s.camp, s.d) : null
    if (x) x.c += Number(s.cost)
  }
  for (const o of ah.orders) {
    const x = o.status === 'denied' ? null : at(o.camp, o.d)
    if (!x) continue
    x.o += Number(o.n)
    if (o.status !== 'pending') x.m += Number(o.comm)
  }
  return [...by.values()].map((x) => ({ ...x, c: round2(x.c), m: round2(x.m) }))
}

/** Dựng lại AhData từ số đã gộp. Mỗi đăng ký là 1 "camp"; click, đơn huỷ, hoa hồng chờ không có nên KHÔNG dùng để xét cờ dừng hay % duyệt. */
export function mineAh(rows: RegDay[], ws: Pick<WsData, 'regs'>): AhData {
  const ref = new Map(ws.regs.map((r) => [r.id, r.ref_key]))
  const camp = (r: number) => `reg-${r}`
  return {
    settings: null,
    camps: [...new Set(rows.map((x) => x.r))].map((r) => ({ camp: camp(r), cust: '', ref_key: ref.get(r) ?? null, name: null, first_seen: null })),
    spend: rows.filter((x) => Number(x.c)).map((x) => ({ d: x.d, camp: camp(x.r), cust: '', cost: Number(x.c), clicks: 0 })),
    orders: rows.flatMap((x) => [
      ...(Number(x.o) ? [{ d: x.d, camp: camp(x.r), status: 'pending' as const, n: Number(x.o), comm: 0 }] : []),
      ...(Number(x.m) ? [{ d: x.d, camp: camp(x.r), status: 'approved' as const, n: 0, comm: Number(x.m) }] : []),
    ]),
  }
}

/** Worker ghi 30 phút/lần từ 6:00 tới 22:00, nên quá 12 giờ là đang hỏng. */
export const mineStale = (at: string, now: number) => now - Date.parse(at) > 12 * 3600e3
