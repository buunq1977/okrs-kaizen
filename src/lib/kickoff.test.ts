import { describe, expect, it } from 'vitest'
import { kickoffKrPatches, kickoffSpan } from './kickoff'

const kr = (p: object) => ({ id: 'k', title: 'K', baseline: 0, target: 10, deadline: '2026-12-31', cumulative_plan: [], ...p })
const OLD = { start: '2026-11-01', end: '2026-12-31' }

describe('Đổi thời gian Kỳ khởi động', () => {
  it('kết thúc ngay trước Năm 1', () => {
    expect(kickoffSpan('2026-12-24', '2027-01-01')).toEqual({ span: { start: '2026-12-24', end: '2026-12-31' }, days: 8, error: '' })
  })
  it('chặn ngày thiếu hoặc ngược', () => {
    expect(kickoffSpan('', '2027-01-01').error).toBeTruthy()
    expect(kickoffSpan('2027-01-01', '2027-01-01').span).toBeNull()
  })
  it('chỉ đổi ngày bắt đầu trong cùng tháng: KR giữ nguyên', () => {
    expect(kickoffKrPatches([kr({ cumulative_plan: [{ date: '2026-12-31', planned: 10 }] })], { start: '2026-12-01', end: '2026-12-31' }, { start: '2026-12-24', end: '2026-12-31' }, false)).toEqual([])
  })
  it('bớt tháng: chia lại mốc kế hoạch, hạn nằm trước kỳ thì dời về cuối kỳ', () => {
    const plan = [{ date: '2026-11-30', planned: 5 }, { date: '2026-12-31', planned: 10 }]
    const [p] = kickoffKrPatches([kr({ cumulative_plan: plan, deadline: '2026-12-10' })], OLD, { start: '2026-12-24', end: '2026-12-31' }, false)
    expect(p.after).toEqual({ deadline: '2026-12-31', cumulative_plan: [{ date: '2026-12-31', planned: 10 }] })
    expect(p.before.deadline).toBe('2026-12-10')
  })
  it('kéo dài kỳ: chưa chốt thì hạn cuối kỳ đi theo, đã chốt thì giữ hạn', () => {
    const next = { start: '2026-11-01', end: '2027-01-31' }
    expect(kickoffKrPatches([kr({})], OLD, next, false)[0].after.deadline).toBe('2027-01-31')
    expect(kickoffKrPatches([kr({})], OLD, next, true)).toEqual([])
  })
  it('rút ngắn kỳ đã chốt: hạn vượt kỳ bị kéo về', () => {
    expect(kickoffKrPatches([kr({})], OLD, { start: '2026-11-01', end: '2026-12-20' }, true)[0].after.deadline).toBe('2026-12-20')
  })
})
