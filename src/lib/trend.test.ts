import { describe, expect, it } from 'vitest'
import { trendAt, trendOf } from './trend'

const kr = { baseline: 0, target: 60, deadline: '2026-12-31', cumulative_plan: [] }
const en = [
  { date: '2026-12-05', value: 10 },
  { date: '2026-12-05', value: 2 },
  { date: '2026-12-10', value: 8 },
]
describe('đường xu hướng KR', () => {
  it('cộng dồn theo ngày, nối từ đầu kỳ đến hôm nay', () => {
    const t = trendOf(kr, en, '2026-12-01', '2026-12-31', '2026-12-24')!
    expect(t.actual).toEqual([
      { date: '2026-12-01', value: 0 },
      { date: '2026-12-05', value: 12 },
      { date: '2026-12-10', value: 20 },
      { date: '2026-12-24', value: 20 },
    ])
    expect(t.plan).toEqual([
      { date: '2026-12-01', value: 0 },
      { date: '2026-12-31', value: 60 },
    ])
    expect([t.min, t.max]).toEqual([0, 60])
  })
  it('dưới 2 ngày có số, chưa có đích, hoặc kỳ chưa bắt đầu thì không vẽ', () => {
    expect(trendOf(kr, en.slice(0, 2), '2026-12-01', '2026-12-31', '2026-12-24')).toBeNull()
    expect(trendOf({ ...kr, target: null }, en, '2026-12-01', '2026-12-31', '2026-12-24')).toBeNull()
    expect(trendOf(kr, en, '2027-01-01', '2027-01-31', '2026-12-24')).toBeNull()
  })
  it('kỳ đã qua dừng ở cuối kỳ; lần ghi sau kỳ không tính', () => {
    const t = trendOf(kr, [...en, { date: '2027-01-02', value: 99 }], '2026-12-01', '2026-12-31', '2027-01-15')!
    expect(t.actual.slice(-1)[0]).toEqual({ date: '2026-12-31', value: 20 })
  })
  it('KR giảm (từ 10 xuống 2) vẫn vẽ đúng chiều', () => {
    const d = { baseline: 10, target: 2 }
    const t = trendOf(d, [{ date: '2026-12-03', value: -2 }, { date: '2026-12-08', value: -3 }], '2026-12-01', '2026-12-31', '2026-12-24')!
    expect(t.actual.slice(-1)[0].value).toBe(5)
    expect(t.plan.slice(-1)[0].value).toBe(2)
  })
  it('xem số tại một ngày; ngày chưa tới thì chưa có thực tế', () => {
    const t = trendOf(kr, en, '2026-12-01', '2026-12-31', '2026-12-24')!
    expect(trendAt(t, kr, '2026-12-07')).toEqual({ actual: 12, plan: 12 })
    expect(trendAt(t, kr, '2026-12-30').actual).toBeNull()
  })
})
