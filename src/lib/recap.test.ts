import { describe, expect, it } from 'vitest'
import { kaizenStreak, mean, recapOf, type Confirm } from './recap'

const T = '2026-12-24' // thứ Năm
const on = (...ds: number[]) => ds.map((d) => ({ date: `2026-12-${d}`, confirm: 'ontime' as Confirm }))

describe('chuỗi ngày Kaizen', () => {
  it('hôm nay còn hạn thì chuỗi hôm qua chưa đứt', () => {
    expect(kaizenStreak(on(21, 22, 23), T, false, [])).toEqual({ current: 3, best: 3, todayOpen: true })
  })
  it('hôm nay đã xác nhận thì cộng thêm', () => {
    expect(kaizenStreak(on(22, 23, 24), T, false, [])).toEqual({ current: 3, best: 3, todayOpen: false })
  })
  it('quá hạn hôm nay mà chưa xác nhận, hoặc xác nhận trễ: đứt chuỗi', () => {
    expect(kaizenStreak(on(22, 23), T, true, []).current).toBe(0)
    expect(kaizenStreak([...on(22, 23), { date: T, confirm: 'late' }], T, true, [])).toEqual({ current: 0, best: 2, todayOpen: false })
  })
  it('bỏ một ngày thì tính lại từ đầu, vẫn nhớ chuỗi dài nhất', () => {
    expect(kaizenStreak(on(16, 17, 18, 19, 22, 23), T, false, [])).toMatchObject({ current: 2, best: 4 })
  })
  it('ngày nghỉ (Chủ nhật 20/12) không làm đứt', () => {
    expect(kaizenStreak(on(18, 19, 21, 22, 23), T, false, [7]).current).toBe(5)
    expect(kaizenStreak(on(18, 19, 21, 22, 23), T, false, []).current).toBe(3)
  })
  it('chưa có ngày nào', () => {
    expect(kaizenStreak([], T, false, [])).toEqual({ current: 0, best: 0, todayOpen: true })
  })
})

describe('tổng kết tuần', () => {
  const d = (date: number, score: number | null, confirm: Confirm = 'ontime') => ({ date: `2026-12-${date}`, score, kaDone: 2, kaAll: 4, confirm, lessons: 1 })
  it('không tính hôm nay vào % trung bình, nhưng có tính KA', () => {
    const r = recapOf([d(20, 10), d(21, 90), d(22, 70), d(23, null, 'none'), d(24, 0, 'none')], '2026-12-21', '2026-12-27', T, 80)
    expect(r).toEqual({ avg: 80, passed: 1, scored: 2, kaDone: 8, kaAll: 16, ontime: 2, lessons: 4 })
  })
  it('chưa có ngày nào xong', () => {
    expect(recapOf([d(24, 50)], '2026-12-24', '2026-12-30', T, 80)).toMatchObject({ avg: null, scored: 0 })
  })
  it('trung bình bỏ qua ô trống', () => {
    expect(mean([50, null, 71])).toBe(61)
    expect(mean([null])).toBeNull()
  })
})
