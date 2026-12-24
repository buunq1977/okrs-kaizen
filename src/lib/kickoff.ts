/** Đổi thời gian Kỳ khởi động (SPEC §8.2). Logic thuần. */
import { addDays, daysBetween } from './dates'
import { checkpoints } from './longCalc'
import { evenPlan } from './numeric'
import type { KR } from './types'

export interface Span {
  start: string
  end: string
}
type KrDates = Pick<KR, 'id' | 'title' | 'baseline' | 'target' | 'deadline' | 'cumulative_plan'>

/** Kỳ khởi động kết thúc ngay trước ngày bắt đầu Năm 1. */
export function kickoffSpan(start: string, year1: string): { span: Span | null; days: number; error: string } {
  if (!start || !year1) return { span: null, days: 0, error: 'Chọn đủ 2 ngày.' }
  if (year1 <= start) return { span: null, days: 0, error: 'Năm 1 phải bắt đầu sau ngày bắt đầu kỳ khởi động.' }
  const end = addDays(year1, -1)
  return { span: { start, end }, days: daysBetween(start, end) + 1, error: '' }
}

/** KR phải đổi theo kỳ mới: hạn và mốc kế hoạch cộng dồn. Đích giữ nguyên.
 *  Kế hoạch đã chốt thì chỉ kéo hạn về trong kỳ, không lùi hạn ra xa hơn (lùi hạn phải qua nút Điều chỉnh). */
export function kickoffKrPatches(krs: KrDates[], old: Span, next: Span, locked: boolean): { id: string; title: string; before: Partial<KR>; after: Partial<KR> }[] {
  const oldCps = checkpoints('kickoff', old.start, old.end)
  const cps = checkpoints('kickoff', next.start, next.end)
  const samePoints = oldCps.join() === cps.join()
  const out: { id: string; title: string; before: Partial<KR>; after: Partial<KR> }[] = []
  for (const k of krs) {
    const before: Partial<KR> = {}
    const after: Partial<KR> = {}
    const d = k.deadline ?? null
    const outside = d !== null && (d > next.end || d < next.start)
    if (d !== null && d !== next.end && (outside || (!locked && d === old.end))) {
      before.deadline = d
      after.deadline = next.end
    }
    const plan = k.cumulative_plan ?? []
    if (plan.length && !samePoints && k.baseline != null && k.target != null) {
      before.cumulative_plan = plan
      after.cumulative_plan = evenPlan(cps, k.target - k.baseline)
    }
    if (Object.keys(after).length) out.push({ id: k.id, title: k.title, before, after })
  }
  return out
}
