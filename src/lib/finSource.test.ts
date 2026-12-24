import { describe, expect, it } from 'vitest'
import { fmtRoas, metricCount, metricEntries, metricReady, metricSource, metricSum, type AffData } from './affLink'
import { finSeries, type FinData } from './finSource'
import { krStat } from './numeric'
import { canRollUp } from './rollup'
import { trendOf } from './trend'

const fin: FinData = {
  fx: [{ month: '2026-12-01', usd_vnd: 25000 }],
  wallets: [{ id: 1, currency: 'USD' }, { id: 2, currency: 'VND' }],
  tx: [
    { wallet_id: 1, d: '2026-12-03', kind: 'Nhận hoa hồng', amount: 120 },
    { wallet_id: 2, d: '2026-12-04', kind: 'Nhận hoa hồng', amount: 250000 },
    { wallet_id: 1, d: '2026-12-05', kind: 'Rút về ngân hàng', amount: 100 },
  ],
  tops: [
    { at: '2026-12-01T18:30:00Z', direction: 'Nạp', amount: 1000000, fee: 50000, tax: 84000, currency: 'VND', status: 'Hoàn thành' },
    { at: '2026-12-10T03:00:00Z', direction: 'Rút', amount: 10, fee: null, tax: null, currency: 'USD', status: null },
    { at: '2026-12-11T03:00:00Z', direction: 'Nạp', amount: 999, fee: 0, tax: 0, currency: 'USD', status: 'Chờ xử lý' },
  ],
  exps: [
    { d: '2026-12-02', grp: 'chung', kind: 'Chi', amount: 500000, total: 550000, currency: 'VND' },
    { d: '2026-12-08', grp: 'chung', kind: 'Thu', amount: 2, total: null, currency: 'USD' },
    { d: '2026-12-09', grp: 'rut', kind: 'Chi', amount: 50, total: 50, currency: 'USD' },
    { d: '2027-01-02', grp: 'chung', kind: 'Chi', amount: 26000, total: 26000, currency: 'VND' },
  ],
}
const d: AffData = {
  projects: [],
  tallies: [],
  entries: [],
  source: 'research',
  fin,
  ah: {
    spend: [{ d: '2026-11-30', camp: 'a', cust: '1', cost: 100, clicks: 1 }, { d: '2026-12-01', camp: 'a', cust: '1', cost: 10, clicks: 1 }, { d: '2026-12-03', camp: 'b', cust: '1', cost: 30, clicks: 1 }],
    orders: [
      { d: '2026-12-02', camp: 'a', status: 'approved', n: 1, comm: 20 },
      { d: '2026-12-03', camp: null, status: 'paid', n: 2, comm: 60 },
      { d: '2026-12-03', camp: 'a', status: 'pending', n: 1, comm: 15 },
      { d: '2026-12-03', camp: 'a', status: 'denied', n: 5, comm: 99 },
    ],
    camps: [],
    settings: null,
  },
}
const dec = ['2026-12-01', '2026-12-31'] as const

describe('tiền từ Workspace KQKD, quy ra USD', () => {
  it('thực nhận PayPal chỉ tính tiền hoa hồng về ví, ví VND đổi theo tỷ giá tháng', () => expect(finSeries('paypal_in', fin)).toEqual([{ date: '2026-12-03', value: 120 }, { date: '2026-12-04', value: 10 }]))
  it('tiền nạp gồm phí và thuế, trừ tiền rút, bỏ dòng chưa hoàn thành, ngày theo giờ VN', () => {
    const s = finSeries('topup', fin)
    expect(s).toEqual([{ date: '2026-12-02', value: 45.36 }, { date: '2026-12-10', value: -10 }])
  })
  it('chi phí chung trừ khoản thu, không gồm phí rút tiền; tháng thiếu tỷ giá dùng tỷ giá Research', () => {
    expect(finSeries('overhead', fin, 26000)).toEqual([{ date: '2026-12-02', value: 22 }, { date: '2026-12-08', value: -2 }, { date: '2027-01-02', value: 1 }])
  })
})
describe('số từ Ads-Hub', () => {
  it('chi phí, đơn (trừ đơn huỷ), hoa hồng đã duyệt gồm đơn chưa ghép camp', () => {
    expect(metricSum('ads_spend', d, ...dec)).toBe(40)
    expect(metricSum('orders', d, ...dec)).toBe(4)
    expect(metricSum('comm_ok', d, ...dec)).toBe(80)
  })
  it('ROAS tính lại từ đầu kỳ, không dính chi phí kỳ trước', () => {
    expect(metricSum('roas', d, ...dec)).toBeCloseTo(2)
    expect(metricSum('roas', d, '2026-12-01', '2026-12-02')).toBeCloseTo(2)
    expect(metricSum('roas', d, '2026-11-01', '2026-12-31')).toBeCloseTo(80 / 140)
    expect(metricEntries('roas', d, '2026-12-02', '2026-12-02')).toEqual([])
  })
  it('chưa đọc được nguồn nào thì chỉ số của nguồn đó là "–"', () => {
    expect(metricCount('topup', { ...d, fin: null }, ...dec)).toBeNull()
    expect(metricReady('orders', { ...d, fin: null })).toBe(true)
    expect(metricReady('roas', { ...d, ah: null })).toBe(false)
    expect(metricReady('topup', { ...d, ah: null })).toBe(true)
    expect([metricSource('roas'), metricSource('topup'), metricSource('test'), metricSource('test', true)]).toEqual(['Ads-Hub', 'Workspace KQKD', 'Research + Ads-Hub', 'Sổ dự án'])
  })
})
describe('KR tỷ lệ và KR trần chi', () => {
  const T = { status_red: 80, status_green: 100, trigger_lag_pct: 20, trigger_weeks: 2 }
  const st = (aff_metric: string, target: number, es: { date: string; value: number }[], today: string) => krStat({ aff_metric, baseline: 0, target }, es, ...dec, today, T)
  it('ROAS so với đích ngay từ đầu kỳ, không giảm nhẹ theo thời gian', () => {
    const r = st('roas', 1.5, metricEntries('roas', d, '2026-12-01', '2026-12-31').map((x) => ({ ...x, value: x.value / 2 })), '2026-12-10')
    expect([r.actual, r.pct, r.status, r.color]).toEqual([1, 67, 67, 'red'])
  })
  it('ROAS hiện 2 số lẻ, không làm tròn thành đạt', () => expect(fmtRoas(1.462)).toBe('1,46'))
  it('ROAS chưa có chi phí thì chưa có số', () => expect(st('roas', 1.5, [], '2026-12-10')).toMatchObject({ actual: null, pct: null, status: null, color: 'none' }))
  it('trần chi: trong trần thì xanh, % theo thời gian đã qua, hết kỳ mới 100%', () => {
    const e = [{ date: '2026-12-02', value: 90 }]
    expect(st('overhead', 100, e, '2026-12-15')).toMatchObject({ actual: 90, status: 100, color: 'green', pct: 48 })
    expect(st('overhead', 100, e, '2026-12-31').pct).toBe(100)
    expect(st('overhead', 100, [], '2026-12-31')).toMatchObject({ actual: 0, pct: 100 })
  })
  it('vượt trần thì vàng / đỏ, vượt chút ít cũng không ra 100%', () => {
    expect(st('topup', 1000, [{ date: '2026-12-02', value: 1001 }], '2026-12-31')).toMatchObject({ status: 99, color: 'yellow' })
    expect(st('topup', 100, [{ date: '2026-12-02', value: 200 }], '2026-12-31')).toMatchObject({ status: 50, color: 'red', pct: 50 })
  })
  it('đường kế hoạch của trần chi đi ngang', () => {
    const t = trendOf({ aff_metric: 'overhead', baseline: 0, target: 100 }, [{ date: '2026-12-02', value: 30 }, { date: '2026-12-09', value: 20 }], ...dec, '2026-12-15')!
    expect(t.plan).toEqual([{ date: '2026-12-01', value: 100 }, { date: '2026-12-31', value: 100 }])
  })
  it('chi phí và ROAS không cộng lên KR cha dù cùng đơn vị; tiền nhận thì cộng', () => {
    const cha = { unit: '$' }
    expect(['ads_spend', 'topup', 'overhead', 'roas', 'comm_ok', 'paypal_in', 'profit'].map((m) => canRollUp(cha, { unit: '$', aff_metric: m }))).toEqual([false, false, false, false, true, true, true])
  })
})
