import { describe, expect, it } from 'vitest'
import { PHYS_DEFAULT, SAAS_DEFAULT } from './affiliate'
import { advance, bumpReject, countBetween, flags, kindOf, measure, winnerLife, metrics, nextStage, parseImport, receivedProfit, rejectSum, totals, type AffEntry, type AffProject } from './affProjects'

const C = { phys: PHYS_DEFAULT, saas: SAAS_DEFAULT }
const P = (id: string, p: Partial<AffProject> = {}): AffProject => ({
  id, name: id, link: '', model: 'phys', network: '', niche: '', geo: '', stage: 'research', dates: {}, op_status: null, ext_reason: '', stop_reason: '', note: '', created_at: '', ...p,
})
const E = (project_id: string, date: string, x: Partial<AffEntry>): AffEntry => ({ id: project_id + date, project_id, date, cost: 0, revenue: 0, received: 0, orders: 0, refs: 0, customers: 0, note: '', ...x })

describe('giai đoạn', () => {
  it('chuyển giai đoạn ghi ngày, giữ ngày cũ', () => {
    const p = advance({ stage: 'research', dates: { research: '2026-11-01' } }, 'dang_ky', '2026-11-05')
    expect(p).toEqual({ stage: 'dang_ky', dates: { research: '2026-11-01', dang_ky: '2026-11-05' } })
    expect(advance(p, 'dang_ky', '2026-11-09').dates.dang_ky).toBe('2026-11-05')
    expect(nextStage('duoc_duyet')).toBe('test')
    expect(nextStage('research')).toBe('dat_loc')
    expect(nextStage('dat_loc')).toBe('dang_ky')
    expect(nextStage('win')).toBeNull()
  })
})

describe('chỉ số theo bảng giải nghĩa', () => {
  it('số tháng 10 của anh: chi phí 312, doanh số 158, thực nhận 24', () => {
    const m = metrics({ cost: 312, revenue: 158, received: 24, orders: 4, refs: 0, customers: 0 })
    expect(m.profit).toBe(-288)
    expect(Math.round(m.roi!)).toBe(-92)
    expect(Math.round(m.approval!)).toBe(15)
    expect(m.cpa).toBe(78)
    expect(m.payout).toBe(6)
    expect(m.roas).toBeCloseTo(158 / 312)
  })
  it('loại: Winner / Ra đơn / Test', () => {
    const z = totals([])
    expect(kindOf({ stage: 'win', dates: {} }, z)).toBe('Winner')
    expect(kindOf({ stage: 'test', dates: {} }, { ...z, orders: 2 })).toBe('Ra đơn')
    expect(kindOf({ stage: 'dung', dates: { test: '2026-11-01' } }, z)).toBe('Test')
    expect(kindOf({ stage: 'dang_ky', dates: {} }, z)).toBeNull()
  })
  it('tổng theo khoảng ngày', () => {
    const es = [E('a', '2026-10-30', { cost: 5 }), E('a', '2026-11-03', { cost: 7, received: 20 })]
    expect(totals(es).cost).toBe(12)
    expect(totals(es, '2026-11-01', '2026-11-30').cost).toBe(7)
    expect(receivedProfit(es, '2026-11-01', '2026-11-30')).toBe(13)
  })
})

describe('cờ nên dừng / đạt tiêu chí thắng', () => {
  const z = totals([])
  it('tiêu ≥ tiền test mặc định mà 0 đơn → nên dừng', () => {
    expect(flags({ stage: 'test', model: 'phys', ext_reason: '' }, { ...z, cost: 12 }, C, 2, 3).kill).toBe(true)
    expect(flags({ stage: 'test', model: 'phys', ext_reason: '' }, { ...z, cost: 11 }, C, 2, 3).kill).toBe(false)
  })
  it('có lý do mở rộng → trần × 2', () => {
    const f = flags({ stage: 'test', model: 'phys', ext_reason: 'Có đơn trong ngưỡng click' }, { ...z, cost: 20 }, C, 2, 3)
    expect(f.cap).toBe(24)
    expect(f.kill).toBe(false)
  })
  it('SaaS dùng tiền test SaaS', () => {
    expect(flags({ stage: 'test', model: 'saas', ext_reason: '' }, { ...z, cost: 30 }, C, 2, 3).kill).toBe(false)
  })
  it('ROAS ≥ 1,5 và ≥ 3 đơn → đạt tiêu chí thắng', () => {
    expect(flags({ stage: 'test', model: 'phys', ext_reason: '' }, { ...z, cost: 100, revenue: 150, orders: 3 }, C, 2, 3).winReady).toBe(true)
    expect(flags({ stage: 'test', model: 'phys', ext_reason: '' }, { ...z, cost: 100, revenue: 149, orders: 3 }, C, 2, 3).winReady).toBe(false)
    expect(flags({ stage: 'test', model: 'phys', ext_reason: '' }, { ...z, cost: 100, revenue: 300, orders: 2 }, C, 2, 3).winReady).toBe(false)
  })
  it('% duyệt thấp: doanh số đẹp nhưng thực nhận dự kiến không đủ → chưa thắng', () => {
    const t = { ...z, cost: 22, revenue: 48, received: 18, orders: 4 }
    expect(flags({ stage: 'test', model: 'phys', ext_reason: '' }, t, C, 2, 3, 38).winReady).toBe(false)
    expect(flags({ stage: 'test', model: 'phys', ext_reason: '' }, t, C, 2, 3, 80).winReady).toBe(true)
  })
  it('ngưỡng ROAS chung (Research "ROA Hòa") áp cho mọi mô hình, kể cả SaaS và Tools AI', () => {
    const t = { ...z, cost: 100, revenue: 180, orders: 3 }
    const C2 = { ...C, phys: { ...C.phys, roas: 2 } }
    expect(flags({ stage: 'test', model: 'saas', ext_reason: '' }, t, C2, 2, 3).winReady).toBe(false) // không truyền ngưỡng chung → 2
    expect(flags({ stage: 'test', model: 'saas', ext_reason: '' }, t, C2, 2, 3, null, 1.5).winReady).toBe(true)
    expect(flags({ stage: 'test', model: 'tools_ai', ext_reason: '' }, t, C2, 2, 3, null, 1.5).winReady).toBe(true)
  })
  it('Tools AI dùng tiền test của Tools AI', () => {
    const C3 = { ...C, tools: { ...C.saas, test_cost: 10 } }
    expect(flags({ stage: 'test', model: 'tools_ai', ext_reason: '' }, { ...z, cost: 10 }, C3, 2, 3).kill).toBe(true)
  })
})

describe('đếm và đo', () => {
  const ps = [
    P('a', { stage: 'test', dates: { dat_loc: '2026-11-02', dang_ky: '2026-11-03', duoc_duyet: '2026-11-04', test: '2026-11-05' } }),
    P('b', { stage: 'win', dates: { dat_loc: '2026-11-02', dang_ky: '2026-11-02', test: '2026-11-04', win: '2026-11-20' } }),
    P('c', { stage: 'dang_ky', model: 'saas', dates: { dat_loc: '2026-11-10', dang_ky: '2026-11-11' } }),
    P('d', { stage: 'dat_loc', dates: { dat_loc: '2026-10-30' } }),
  ]
  const ts = [
    { date: '2026-11-02', model: 'phys' as const, count: 30 },
    { date: '2026-11-10', model: 'saas' as const, count: 12 },
    { date: '2026-10-31', model: 'phys' as const, count: 50 },
  ]
  const es = [E('a', '2026-11-06', { cost: 12 }), E('b', '2026-11-10', { cost: 30, revenue: 40, received: 10, orders: 2 }), E('b', '2026-11-25', { cost: 50, revenue: 120, received: 90, orders: 5 })]
  it('đếm theo ngày vào giai đoạn', () => {
    expect(countBetween(ps, ts, '2026-11-01', '2026-11-30')).toEqual({ search: 42, chon: 3, dang_ky: 3, duyet: 1, test: 2, win: 1 })
    expect(countBetween(ps, ts, '2026-11-01', '2026-11-30', 'saas')).toEqual({ search: 12, chon: 1, dang_ky: 1, duyet: 0, test: 0, win: 0 })
  })
  it('1 winner: cả đời camp ÷ số tháng chạy, không chỉ từ ngày có đơn cuối', () => {
    const w = P('w', { stage: 'win', dates: { test: '2026-10-01', win: '2026-12-01' } })
    const we = [E('w', '2026-10-01', { cost: 50 }), E('w', '2026-10-20', { cost: 50, revenue: 200, received: 200, orders: 10 }), E('w', '2026-12-01', { cost: 2, revenue: 100, received: 0, orders: 1 })]
    const rule = { orders: 3, roas: 1.5, scaleRoas: 1.5, approval: 50 }
    const l = winnerLife(we, '2026-12-25', rule)!
    expect(l.profit / l.months).toBeCloseTo((200 + 50 - 102) / (62 / (365 / 12))) // đơn chờ × 50% duyệt
    expect(l.scaled).toBe(false)
    const m = measure([w], we, [], 'phys', '2026-10-01', '2026-12-25', rule)
    expect(m.test_cost).toBe(50) // chi phí sau khi đủ 3 đơn không phải tiền test
  })
  it('lợi nhuận 1 thắng chỉ đo khi đủ 3 winner đã scale (≥ 30 đơn trong 30 ngày)', () => {
    const mk = (id: string) => P(id, { stage: 'win', dates: { test: '2026-11-01', win: '2026-11-30' } })
    const run = (id: string, day2: string) => [E(id, '2026-11-01', { cost: 20, revenue: 150, received: 150, orders: 15 }), E(id, day2, { cost: 20, revenue: 150, received: 150, orders: 15 })]
    const three = [...run('a', '2026-11-30'), ...run('b', '2026-11-30'), ...run('c', '2026-11-30')]
    const ps3 = [mk('a'), mk('b'), mk('c')]
    const m = measure(ps3, three, [], 'phys', '2026-11-01', '2026-12-25')
    expect([m.n_wins, m.n_scaled, m.win_profit]).toEqual([3, 3, 260])
    // cách nhau 31 ngày → c chưa scale → chưa đủ mẫu
    const m2 = measure(ps3, [...run('a', '2026-11-30'), ...run('b', '2026-11-30'), ...run('c', '2026-12-01')], [], 'phys', '2026-11-01', '2026-12-25')
    expect([m2.n_wins, m2.n_scaled, m2.win_profit]).toEqual([3, 2, null])
  })
  it('winner đã scale giữ danh hiệu khi ROAS còn ≥ 3; camp chưa scale thì vẫn cần 4,5; 4 đơn chưa phải winner', () => {
    const rule = { orders: 5, roas: 4.5, scaleRoas: 3, approval: null }
    const one = (orders: number, comm: number) => winnerLife([E('x', '2026-11-10', { cost: 100, revenue: comm, received: comm, orders })], '2026-12-25', rule)
    expect(one(30, 300)?.scaled).toBe(true)
    expect(one(30, 299)).toBeNull()
    expect(one(29, 440)).toBeNull()
    expect(one(5, 450)?.scaled).toBe(false)
    expect(one(4, 900)).toBeNull()
  })
  it('số test ra 1 thắng không tính winner đã test từ trước kỳ', () => {
    const old = P('old', { stage: 'win', dates: { test: '2026-03-01', win: '2026-11-20' } })
    const cur = P('cur', { stage: 'test', dates: { test: '2026-11-05' } })
    const m = measure([old, cur], [E('old', '2026-03-02', { cost: 10, revenue: 90, received: 90, orders: 5 })], [], 'phys', '2026-11-01', '2026-11-30')
    expect([m.n_tests, m.n_wins, m.tests_per_win]).toEqual([1, 0, null])
  })
  it('camp ghi Lãi nhưng chưa đạt chuẩn (ít đơn, ROAS thấp, 0 đơn) không tính là thắng', () => {
    const mk = (id: string) => P(id, { stage: 'win', dates: { test: '2026-10-05', win: '2026-10-20' } })
    const we = [E('few', '2026-10-20', { cost: 5, revenue: 90, received: 90, orders: 1 }), E('low', '2026-10-20', { cost: 100, revenue: 440, received: 440, orders: 9 }), E('zero', '2026-10-20', { cost: 15 })]
    const m = measure([mk('few'), mk('low'), mk('zero')], we, [], 'phys', '2026-10-01', '2026-12-25')
    expect([m.n_tests, m.n_wins, m.tests_per_win, m.win_profit]).toEqual([3, 0, null, null])
    expect(m.test_cost).toBe(40)
  })
  it('đo hệ số Vật lý', () => {
    const m = measure(ps, es, ts, 'phys', '2026-11-01', '2026-11-30', { orders: 3, roas: 1.5, scaleRoas: 1.5, approval: null })
    expect(m.n_tests).toBe(2)
    expect(m.n_wins).toBe(1)
    expect(m.tests_per_win).toBe(2)
    expect(m.test_cost).toBe((12 + 30) / 2) // chi phí của b chỉ tính trước ngày thắng
    expect(m.order_rate).toBe(50)
    expect(m.approval).toBeCloseTo((100 / 160) * 100)
    expect(m.win_profit).toBeNull() // chưa có winner nào scale
    expect(m.research_per_test).toBe(15) // 30 search / 2 test
    expect(m.reg_approved).toBe(50) // 2 đăng ký, 1 được duyệt
  })
})

describe('nhập từ Excel', () => {
  it('nhận tiêu đề theo bảng của anh, số kiểu $(288), bỏ dòng tổng', () => {
    const t = [
      ['BÁO CÁO'],
      ['Dự án', 'Network', 'Loại', 'Trạng thái', 'Chi phí ($)', 'Doanh số ($)', 'Thực nhận ($)', 'Số đơn', 'Ngày'],
      ['Pococo', 'UpPromote', 'Ra đơn', 'Theo dõi', '$312', '$158', '$24', 4, '15/10/2026'],
      ['Yofidra', 'Impact', 'Test', 'Dừng', '$7', '$0', '$0', 0, ''],
      ['Tổng', '', '', '', '$319', '', '', '', ''],
      ['', '', '', '', '', '', '', '', ''],
    ]
    const r = parseImport(t, '2026-11-10')
    expect(r.missing).toEqual([])
    expect(r.rows.length).toBe(2)
    expect(r.rows[0]).toMatchObject({ name: 'Pococo', network: 'UpPromote', stage: 'test', op_status: 'theo_doi', date: '2026-10-15', model: 'phys' })
    expect(r.rows[0].totals).toMatchObject({ cost: 312, revenue: 158, received: 24, orders: 4 })
    expect(r.rows[1]).toMatchObject({ stage: 'dung', op_status: 'dung', date: '2026-11-10' })
  })
  it('thiếu cột tên thì báo', () => {
    expect(parseImport([['Chi phí', 'Doanh số']], '2026-11-10').missing.length).toBe(1)
  })
})

describe('bộ đếm "loại vì…" (GĐ6)', () => {
  it('chạm một lần +1, hoàn tác −1, về 0 thì bỏ nhãn', () => {
    const a = bumpReject(undefined, 'Hoa hồng thấp', 1)
    expect(a).toEqual({ 'Hoa hồng thấp': 1 })
    expect(bumpReject(a, 'Hoa hồng thấp', 1)).toEqual({ 'Hoa hồng thấp': 2 })
    expect(bumpReject(a, 'Hoa hồng thấp', -1)).toEqual({})
    expect(bumpReject({}, 'CPC cao', -1)).toEqual({})
  })
  it('cộng theo khoảng ngày và mô hình', () => {
    const ts: { date: string; model: 'phys' | 'saas'; reject_reasons: Record<string, number> }[] = [
      { date: '2026-11-18', model: 'phys' as const, reject_reasons: { 'Hoa hồng thấp': 2, 'CPC cao': 1 } },
      { date: '2026-11-19', model: 'phys' as const, reject_reasons: { 'Hoa hồng thấp': 1 } },
      { date: '2026-11-19', model: 'saas' as const, reject_reasons: { 'CPC cao': 4 } },
      { date: '2026-10-30', model: 'phys' as const, reject_reasons: { 'Hoa hồng thấp': 9 } },
    ]
    expect(rejectSum(ts, '2026-11-01', '2026-11-30')).toEqual({ 'Hoa hồng thấp': 3, 'CPC cao': 5 })
    expect(rejectSum(ts, '2026-11-01', '2026-11-30', 'phys')).toEqual({ 'Hoa hồng thấp': 3, 'CPC cao': 1 })
  })
})
