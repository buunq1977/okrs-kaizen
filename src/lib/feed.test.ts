import { describe, expect, it } from 'vitest'
import { diff, snapshot, sourceName, toSeen, withNew, type NowKr, type NowO, type Seen } from './feed'

const kr = (x: Partial<NowKr> = {}): NowKr => ({ id: 'k1', title: 'Lên camp test', unit: 'camp', target: 60, a: 36, p: 60, c: 'yellow', source: 'Research + Ads-Hub', ...x })
const o = (x: Partial<NowO> = {}): NowO => ({ id: 'o1', title: 'Affiliate', label: 'O tháng', screen: 'month', date: '2026-12-01', p: 47, krs: [kr()], kas: [], ...x })
const seen: Seen = snapshot([o()], toSeen(null))

describe('bản tin từ lần xem trước', () => {
  it('không đổi thì không có tin', () => {
    expect(diff(seen, [o()])).toEqual([])
  })
  it('KR 36 → 38 và O 47% → 49%', () => {
    const [g] = diff(seen, [o({ p: 49, krs: [kr({ a: 38, p: 63 })] })])
    expect(g.pct).toEqual({ from: 47, to: 49 })
    expect(g.items).toMatchObject([{ type: 'kr', from: 36, to: 38, target: 60, mark: null }])
  })
  it('đạt đích chỉ báo một lần', () => {
    const now = [o({ krs: [kr({ a: 60, p: 100, c: 'green' })] })]
    expect(diff(seen, now)[0].items[0]).toMatchObject({ mark: 'reached' })
    expect(diff(snapshot(now, seen), [o({ krs: [kr({ a: 61, p: 100, c: 'green' })] })])[0].items[0]).toMatchObject({ mark: null })
  })
  it('chuyển đỏ dù số không đổi (kế hoạch chạy tiếp mà thực tế đứng yên)', () => {
    expect(diff(seen, [o({ krs: [kr({ c: 'red' })] })])[0].items[0]).toMatchObject({ from: 36, to: 36, mark: 'red' })
  })
  it('chuyển xanh; từ "chưa có tình trạng" thì không báo; về vàng thì không báo', () => {
    expect(diff(seen, [o({ krs: [kr({ c: 'green' })] })])[0].items[0]).toMatchObject({ mark: 'green' })
    expect(diff(snapshot([o({ krs: [kr({ c: 'none' })] })], seen), [o({ krs: [kr({ c: 'red' })] })])).toEqual([])
    expect(diff(snapshot([o({ krs: [kr({ c: 'red' })] })], seen), [o()])).toEqual([])
  })
  it('mất kết nối: không báo, và bấm "Đã xem" vẫn giữ số cũ', () => {
    const lost = [o({ p: null, krs: [kr({ a: null, p: null, c: 'none' })] })]
    expect(diff(seen, lost)).toEqual([])
    expect(snapshot(lost, seen)).toEqual(seen)
  })
  it('KA tự tick thì báo, tick tay thì không, đã xem thì không báo lại', () => {
    const ka = { id: 'a1', title: 'Lên 2 camp', done: true, auto: true, count: 2, target: 2 }
    const now = [o({ kas: [ka] })]
    expect(diff(seen, now)[0].items).toEqual([{ type: 'ka', id: 'a1', title: 'Lên 2 camp', count: 2, target: 2 }])
    expect(diff(seen, [o({ kas: [{ ...ka, auto: false }] })])).toEqual([])
    expect(diff(snapshot(now, seen), now)).toEqual([])
  })
  it('KR, O mới lập: lấy làm mốc, không báo', () => {
    const now = [o({ krs: [kr(), kr({ id: 'k2', a: 5 })] })]
    expect(diff(seen, now)).toEqual([])
    expect(withNew(now, seen)?.krs.k2.a).toBe(5)
    expect(withNew(now, seen)?.krs.k1.a).toBe(36)
    expect(withNew([o()], seen)).toBeNull()
  })
  it('thêm mốc cho KR mới không nuốt mất thay đổi đang chờ xem của KR cũ', () => {
    const now = [o({ krs: [kr({ a: 38 }), kr({ id: 'k2', a: 5 })] })]
    expect(diff(withNew(now, seen)!, now)[0].items).toMatchObject([{ id: 'k1', from: 36, to: 38 }])
  })
  it('O có KR đạt đích / đổi màu đứng trước', () => {
    const b = o({ id: 'o2', krs: [kr({ id: 'k2' })] })
    const s = snapshot([o(), b], toSeen(null))
    const g = diff(s, [o({ krs: [kr({ a: 37 })] }), { ...b, krs: [kr({ id: 'k2', c: 'red' })] }])
    expect(g.map((x) => x.o.id)).toEqual(['o2', 'o1'])
  })
  it('tên nguồn', () => {
    expect(sourceName(true, 'Research + Ads-Hub')).toBe('Research + Ads-Hub')
    expect(sourceName(false, 'KR con "Gặp mentor"')).toBe('KR con "Gặp mentor"')
    expect(sourceName(false, 'tuần 2026-12-14')).toBe('Kaizen tuần')
    expect(sourceName(false, 'ghi chú bất kỳ')).toBe('nhập tay')
    expect(sourceName(false, undefined)).toBe('')
  })
})
