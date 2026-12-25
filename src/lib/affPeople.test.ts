import { describe, expect, it } from 'vitest'
import { buildAffData } from './affBuild'
import { mineAh, mineStale, regDaily } from './affMine'
import { metricSum } from './affLink'
import { peopleReport } from './affPeople'
import { buildLedger, ledgerItems, personWs, sharedThresholds, winnerIds, type AhData, type WsData, type WsReg } from './affSource'

const chu = 'chu@x.vn'
const nv = 'nv@x.vn'
const reg = (id: number, project_id: number, ref_key: string | null, assignee: string | null, more: Partial<WsReg> = {}): WsReg => ({ id, project_id, ref_key, assignee, reg_status: 'Active', test_status: 'Đang Testing', created_at: '2026-12-01', ...more })
const proj = (id: number, name: string) => ({ id, name, type_code: 'vat_ly', trial_days: null, created_at: '2026-12-01', assignee: chu })
const ws: WsData = {
  settings: null,
  types: [],
  hasDates: true,
  projects: [proj(1, 'Đèn'), proj(2, 'Ghế'), proj(3, 'Bàn')],
  regs: [
    reg(1, 1, 'a', chu, { test_result: 'Lãi' }),
    reg(2, 2, 'b', 'NV@x.vn', { test_result: 'Lãi' }),
    reg(3, 3, 'c', null),
    reg(4, 3, 'b', chu), // trùng link với đăng ký 2, khác người
    reg(5, 3, null, 'moi@x.vn'),
  ],
  runs: [],
}
const camp = (c: string, ref_key: string | null) => ({ camp: c, cust: '1', ref_key, name: c, first_seen: null })
const ah: AhData = {
  settings: null,
  camps: [camp('A', 'a'), camp('B', 'b'), camp('B2', 'b'), camp('C', 'c'), camp('X', 'la'), camp('Y', null)],
  spend: [
    { d: '2026-12-01', camp: 'A', cust: '1', cost: 10, clicks: 1 },
    { d: '2026-12-31', camp: 'B', cust: '1', cost: 20.1, clicks: 1 },
    { d: '2026-12-10', camp: 'B2', cust: '1', cost: 0.2, clicks: 1 },
    { d: '2026-12-10', camp: 'C', cust: '1', cost: 5, clicks: 1 },
    { d: '2026-12-10', camp: 'X', cust: '1', cost: 3, clicks: 1 },
    { d: '2026-12-10', camp: 'Y', cust: '1', cost: null, clicks: 1 },
    { d: '2026-11-30', camp: 'A', cust: '1', cost: 0.5, clicks: 1 },
  ],
  orders: [
    { d: '2026-12-05', camp: 'A', status: 'approved', n: 5, comm: 50 },
    { d: '2026-12-06', camp: 'B', status: 'paid', n: 1, comm: 100.6 },
    { d: '2026-12-06', camp: 'B', status: 'pending', n: 4, comm: 70 },
    { d: '2026-12-07', camp: 'B', status: 'denied', n: 4, comm: 80 },
    { d: '2026-12-08', camp: null, status: 'approved', n: 1, comm: 7 },
    { d: '2027-01-01', camp: 'C', status: 'approved', n: 9, comm: 900 },
  ],
}
const run = (a = ah, w = ws) => {
  const th = sharedThresholds(w, a)
  const wins = winnerIds(ledgerItems(buildLedger(w, a), [], th, { capMult: 2, testCost: 10 }, a, null, '2026-12-31'))
  return peopleReport(w, a, '2026-12-01', '2026-12-31', (id) => wins.has(id))
}

describe('kết quả theo người phụ trách (SPEC §9.6)', () => {
  it('chia đúng người; chờ duyệt tính đơn, không tính hoa hồng; đơn huỷ bỏ; ngoài kỳ bỏ', () => {
    const by = new Map(run().rows.map((r) => [r.kind === 'person' ? r.email : r.kind, r]))
    expect(by.get(chu)).toMatchObject({ cost: 10, orders: 5, comm: 50, roas: 5, wins: 1 })
    expect(by.get(nv)).toMatchObject({ cost: 20.3, orders: 5, comm: 100.6, wins: 1 })
    expect(by.get(nv)!.roas).toBeCloseTo(100.6 / 20.3)
    expect(by.get('none')).toMatchObject({ cost: 5, orders: 0, roas: 0 })
    expect(by.get('unmatched')).toMatchObject({ cost: 3, orders: 1, comm: 7, roas: null })
  })
  it('người được giao việc mà chưa có số vẫn có dòng, ROAS trống', () => {
    expect(run().rows.find((r) => r.email === 'moi@x.vn')).toMatchObject({ cost: 0, orders: 0, roas: null, wins: 0 })
  })
  it('thứ tự: người, chưa gán, chưa ghép được', () => {
    expect(run().rows.map((r) => r.email || r.kind)).toEqual([nv, chu, 'moi@x.vn', 'none', 'unmatched'])
  })
  it('tổng khớp KR tự đếm của cả nhóm', () => {
    const d = buildAffData({ projects: [], tallies: [], entries: [], cfg: undefined, ws, ah, fin: null, today: '2026-12-31', missing: {}, warn: [] })
    const k = (m: Parameters<typeof metricSum>[0]) => metricSum(m, d, '2026-12-01', '2026-12-31')
    const { total, rows } = run()
    expect(total.cost).toBeCloseTo(k('ads_spend'))
    expect(total.orders).toBe(k('orders'))
    expect(total.comm).toBeCloseTo(k('comm_ok'))
    expect(total.roas).toBeCloseTo(k('roas'))
    expect(total.wins).toBe(k('win'))
    expect(rows.reduce((a, r) => a + r.cost, 0)).toBeCloseTo(total.cost)
    expect(rows.reduce((a, r) => a + r.wins, 0)).toBe(total.wins)
  })
  it('link chung khác người phụ trách thì báo; không có số trong kỳ thì không báo', () => {
    expect(run().shared).toEqual([{ name: 'Ghế', owner: nv, others: [chu] }])
    expect(run({ ...ah, spend: [], orders: [] }).shared).toEqual([])
  })
  it('đếm dòng chi phí thiếu tỷ giá', () => expect(run().noRate).toBe(1))
  it('Workspace chưa có người phụ trách: dồn vào Chưa gán', () => {
    const w = { ...ws, regs: ws.regs.map((r) => ({ ...r, assignee: undefined })), projects: ws.projects.map((p) => ({ ...p, assignee: undefined })) }
    expect(run(ah, w).rows.map((r) => r.kind)).toEqual(['none', 'unmatched'])
  })
})

describe('số Ads-Hub của nhân viên, qua Worker (SPEC §9.6)', () => {
  const rows = regDaily(ws, ah)
  it('chỉ gửi đăng ký ghép được; không có đơn huỷ, đơn chưa ghép', () => {
    expect(rows).toContainEqual({ r: 2, d: '2026-12-06', c: 0, o: 5, m: 100.6 })
    expect(rows.some((x) => x.d === '2026-12-07')).toBe(false)
    expect([...new Set(rows.map((x) => x.r))].sort()).toEqual([1, 2, 3])
  })
  it('số nhân viên tự thấy = dòng của họ ở bảng của chủ, từng chỉ số', () => {
    for (const email of [chu, nv, 'moi@x.vn']) {
      const mine = personWs(ws, email)
      const own = new Set(mine.regs.map((r) => r.id))
      const d = buildAffData({ projects: [], tallies: [], entries: [], cfg: undefined, ws: mine, ah: mineAh(rows.filter((x) => own.has(x.r)), mine), fin: null, today: '2026-12-31', missing: {}, warn: [] })
      const k = (m: Parameters<typeof metricSum>[0]) => metricSum(m, d, '2026-12-01', '2026-12-31')
      const row = run().rows.find((r) => r.email === email)!
      expect(k('ads_spend')).toBeCloseTo(row.cost)
      expect(k('orders')).toBe(row.orders)
      expect(k('comm_ok')).toBeCloseTo(row.comm)
      expect(k('roas')).toBeCloseTo(row.roas ?? 0)
      expect(k('win')).toBe(row.wins)
    }
  })
  it('camp thắng nhờ đơn chờ duyệt: chủ đếm ngay, nhân viên đếm khi được duyệt (không thấy tiền chờ)', () => {
    const wait = { ...ah, orders: ah.orders.map((o) => (o.camp === 'B' && o.status === 'paid' ? { ...o, status: 'pending' as const } : o)) }
    expect(run(wait).rows.find((r) => r.email === nv)!.wins).toBe(1)
    const mine = personWs(ws, nv)
    const d = buildAffData({ projects: [], tallies: [], entries: [], cfg: undefined, ws: mine, ah: mineAh(regDaily(ws, wait).filter((x) => x.r === 2), mine), fin: null, today: '2026-12-31', missing: {}, warn: [] })
    expect(metricSum('win', d, '2026-12-01', '2026-12-31')).toBe(0)
  })
  it('quá 12 giờ Worker chưa ghi thì báo số cũ; nghỉ đêm thì không', () => {
    expect(mineStale('2026-12-24T15:00:00Z', Date.parse('2026-12-24T23:00:00Z'))).toBe(false)
    expect(mineStale('2026-12-24T15:00:00Z', Date.parse('2026-12-25T04:00:00Z'))).toBe(true)
  })
})
