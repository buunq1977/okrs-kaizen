import { describe, expect, it } from 'vitest'
import { barPct, byKind, lessonsOf, planBar, roiBar, roiView, tally, targetTone, vsBench } from './kzView'

describe('Ô số có chỉ tiêu', () => {
  it('chưa đủ: trung tính khi kỳ còn chạy, đỏ khi hết kỳ', () => {
    expect(targetTone(1, 4, false)).toBe('none')
    expect(targetTone(1, 4, true)).toBe('red')
  })
  it('đủ thì xanh ngay; không chỉ tiêu hoặc chưa đọc được số thì trung tính', () => {
    expect(targetTone(4, 4, false)).toBe('green')
    expect(targetTone(9, null, true)).toBe('none')
    expect(targetTone(null, 4, true)).toBe('none')
  })
  it('thanh không vượt 100%, không chia cho 0', () => {
    expect(barPct(8, 10)).toBe(80)
    expect(barPct(12, 10)).toBe(100)
    expect(barPct(0, 0)).toBeNull()
    expect(barPct(null, 10)).toBeNull()
  })
})

describe('Thanh thực tế / kế hoạch của KR số', () => {
  it('tăng từ 0: 38 / 60, kế hoạch 46', () => {
    expect(planBar({ baseline: 0, target: 60 }, { actual: 38, plannedGain: 46.45 })).toEqual({ fill: (38 / 60) * 100, mark: (46.45 / 60) * 100, planned: 46.5, gap: -8.5 })
  })
  it('đích thấp hơn số đầu (giảm cân 70 → 60)', () => {
    const b = planBar({ baseline: 70, target: 60 }, { actual: 66, plannedGain: -5 })!
    expect([b.fill, b.mark, b.planned, b.gap]).toEqual([40, 50, 65, 1])
  })
  it('chưa đọc được số: không vẽ phần thực tế; thiếu số đầu hoặc đích: không vẽ thanh', () => {
    expect(planBar({ baseline: 0, target: 10 }, { actual: null, plannedGain: 5 })).toMatchObject({ fill: 0, gap: null })
    expect(planBar({ baseline: null, target: 10 }, { actual: 1, plannedGain: 5 })).toBeNull()
  })
})

describe('Đếm và lọc', () => {
  it('đếm KR theo màu', () => expect(tally(['red', 'red', 'green', 'none', 'yellow'])).toEqual({ red: 2, yellow: 1, green: 1, none: 1 }))
  it('lọc theo cấp', () => {
    const ps = [{ kind: 'day' as const, kaizen: {} }, { kind: 'week' as const, kaizen: {} }]
    expect(byKind(ps, 'all')).toHaveLength(2)
    expect(byKind(ps, 'week')).toEqual([ps[1]])
  })
  it('gộp bài học chữ và bài học số, bỏ dòng trống', () => {
    expect(lessonsOf({ lessons: [{ id: '1', text: 'A', keyword: '', signal: '' }, { id: '2', text: ' ', keyword: '', signal: '' }], num_lessons: [{ id: '3', text: 'B', number: '38/60' }] })).toEqual(['A', 'B · 38/60'])
  })
})

describe('Bảng phễu và ROI', () => {
  it('so với chuẩn theo chiều tốt của từng chỉ số', () => {
    expect(vsBench(68, 60, 'high')).toBe('green')
    expect(vsBench(-2, 2000, 'high')).toBe('red')
    expect(vsBench(14, 11, 'low')).toBe('red')
    expect(vsBench(3, 100, 'low')).toBe('green')
    expect(vsBench(null, 60, 'high')).toBe('none')
    expect(vsBench(50, null, 'high')).toBe('none')
  })
  it('đủ mẫu xếp ROI cao xuống thấp, ít mẫu tách riêng, không đổi mảng gốc', () => {
    const b = [
      { k: 'a', n: 42, roi: -18, few: false },
      { k: 'b', n: 1, roi: 500, few: true },
      { k: 'c', n: 36, roi: 192, few: false },
    ]
    const v = roiView(b)
    expect(v.main.map((x) => x.k)).toEqual(['c', 'a'])
    expect(v.few.map((x) => x.k)).toEqual(['b'])
    expect(b[0].k).toBe('a')
  })
  it('thanh ROI: âm sang trái, dương sang phải mốc giữa', () => {
    expect(roiBar(200, 200)).toEqual({ left: 50, width: 50 })
    expect(roiBar(-50, 200)).toEqual({ left: 37.5, width: 12.5 })
    expect(roiBar(null, 200)).toBeNull()
    expect(roiBar(0, 0)).toBeNull()
  })
})
