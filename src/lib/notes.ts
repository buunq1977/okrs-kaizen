/** Trang Ghi chú (SPEC §14): xếp thứ tự, kỳ nhận ghi chú, cách ghi ngày giờ. */
import { addDays, addMonths, fmtDM, fmtDMY, fmtMonth, mondayOf } from './dates'
import { quarterOf, quarterStart } from './numeric'
import type { Note, NoteLevel, NoteTarget } from './types'

export const LEVELS: { id: NoteLevel; label: string }[] = [
  { id: 1, label: 'Thường' },
  { id: 2, label: 'Cần chú ý' },
  { id: 3, label: 'Gấp' },
]

const newest = (a: string, b: string) => Date.parse(b) - Date.parse(a)
/** Chưa xử lý: Gấp lên đầu, cùng mức thì mới nhất trước. Đã xử lý: xử lý sau cùng lên đầu. */
export function splitNotes(rows: Note[]): { open: Note[]; done: Note[] } {
  return {
    open: rows.filter((n) => !n.done_at).sort((a, b) => b.level - a.level || newest(a.created_at, b.created_at)),
    done: rows.filter((n) => n.done_at).sort((a, b) => newest(a.done_at!, b.done_at!)),
  }
}

/** Kỳ tiếp theo của từng cấp, tính từ hôm nay. */
export function nextStart(kind: NoteTarget, today: string): string {
  if (kind === 'day') return addDays(today, 1)
  if (kind === 'week') return addDays(mondayOf(today), 7)
  if (kind === 'month') return addMonths(today, 1)
  return addMonths(quarterStart(today), 3)
}
export function targetName(kind: NoteTarget, start: string): string {
  if (kind === 'day') return `ngày ${fmtDMY(start)}`
  if (kind === 'week') return `tuần ${fmtDM(start)} – ${fmtDMY(addDays(start, 6))}`
  if (kind === 'month') return fmtMonth(start).toLowerCase()
  return `quý ${quarterOf(start)}/${start.slice(0, 4)}`
}

/** Ô Quan sát chỉ có 1 dòng: gộp các dòng của ghi chú lại. */
export const oneLine = (s: string) => s.trim().split(/\s*\n\s*/).join(' · ')

export function fmtStamp(ts: string): string {
  const d = new Date(ts)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(d.getHours())}:${p(d.getMinutes())} ${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`
}
