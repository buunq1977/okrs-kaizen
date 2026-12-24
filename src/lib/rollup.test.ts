import { describe, expect, it } from 'vitest'
import { canRollUp, contribDate, isAutoKr, rollUp } from './rollup'

const e = (date: string, value: number, source = 'nhập tay') => ({ date, value, source })

describe('KR tự đếm', () => {
  it('nhận KR đếm từ nguồn hoặc từ lịch lặp lại', () => {
    expect(isAutoKr({ aff_metric: 'test' })).toBe(true)
    expect(isAutoKr({ series_id: 's' })).toBe(true)
    expect(isAutoKr({ aff_metric: null, series_id: null })).toBe(false)
  })
})

describe('cộng KR con lên KR cha', () => {
  it('chỉ khi cha không tự đếm và cùng đơn vị', () => {
    expect(canRollUp({ unit: 'Buổi ' }, { unit: 'buổi' })).toBe(true)
    expect(canRollUp({ unit: 'buổi' }, { unit: 'giờ' })).toBe(false)
    expect(canRollUp({ unit: '' }, { unit: '' })).toBe(false)
    expect(canRollUp({ unit: 'camp', aff_metric: 'test' }, { unit: 'camp' })).toBe(false)
  })
  it('tháng đã có số từ KR con thì bỏ số ghi thẳng ở cha, tháng khác giữ nguyên', () => {
    const r = rollUp([e('2026-10-05', 2), e('2026-12-15', 1)], [e('2026-12-10', 1), e('2026-12-20', 1)])
    expect(r.entries.reduce((s, x) => s + x.value, 0)).toBe(4)
    expect(r.skipped).toBe(1)
  })
  it('không có số từ KR con thì giữ số của cha', () => {
    const own = [e('2026-12-15', 3)]
    expect(rollUp(own, [])).toEqual({ entries: own, skipped: 0 })
  })
})

it('tuần cắt ngang 2 tháng: số đóng góp ghi vào ngày cuối tháng của KR', () => {
  expect(contribDate('2027-01-03', '2026-12-31')).toBe('2026-12-31')
  expect(contribDate('2026-12-27', '2026-12-31')).toBe('2026-12-27')
})
