/* Chuỗi ngày Kaizen và tổng kết tuần (SPEC §14). Logic thuần, có test. */
import { addDays, isoDow } from './dates'

export type Confirm = 'none' | 'ontime' | 'late'
export interface Streak {
  /** Số ngày liền xác nhận Kaizen đúng hạn, tính tới hôm nay (hoặc hôm qua nếu hôm nay còn hạn). */
  current: number
  best: number
  /** Hôm nay chưa xác nhận và vẫn còn hạn. */
  todayOpen: boolean
}

/** Chỉ ngày xác nhận đúng hạn mới tính. Ngày nghỉ không làm đứt chuỗi. Hôm nay chưa hết hạn thì chưa tính là đứt. */
export function kaizenStreak(days: { date: string; confirm: Confirm }[], todayIso: string, todayExpired: boolean, rest: number[]): Streak {
  const ok = new Set(days.filter((d) => d.confirm === 'ontime').map((d) => d.date))
  const todayOpen = !ok.has(todayIso) && !todayExpired && days.find((d) => d.date === todayIso)?.confirm !== 'late'
  const first = [...ok].sort()[0]
  if (!first) return { current: 0, best: 0, todayOpen }
  let run = 0
  let best = 0
  for (let d = first; d <= todayIso; d = addDays(d, 1)) {
    if (ok.has(d)) run++
    else if (!(d === todayIso && todayOpen) && !rest.includes(isoDow(d))) run = 0
    best = Math.max(best, run)
  }
  return { current: run, best, todayOpen }
}

export interface RecapDay {
  date: string
  /** % ngày; null = ngày đó không lập O. */
  score: number | null
  kaDone: number
  kaAll: number
  confirm: Confirm
  lessons: number
}
export interface Recap {
  avg: number | null
  passed: number
  scored: number
  kaDone: number
  kaAll: number
  ontime: number
  lessons: number
}

/** Cộng các ngày trong [from, to]. % trung bình và số ngày đạt không tính hôm nay, vì ngày chưa xong. */
export function recapOf(days: RecapDay[], from: string, to: string, todayIso: string, passPct: number): Recap {
  const ds = days.filter((d) => d.date >= from && d.date <= to)
  const scored = ds.filter((d) => d.score !== null && d.date < todayIso)
  const sum = (f: (d: RecapDay) => number) => ds.reduce((a, d) => a + f(d), 0)
  return {
    avg: scored.length ? Math.round(scored.reduce((a, d) => a + d.score!, 0) / scored.length) : null,
    passed: scored.filter((d) => d.score! >= passPct).length,
    scored: scored.length,
    kaDone: sum((d) => d.kaDone),
    kaAll: sum((d) => d.kaAll),
    ontime: sum((d) => (d.confirm === 'ontime' ? 1 : 0)),
    lessons: sum((d) => d.lessons),
  }
}

/** Trung bình các số có giá trị (làm tròn); không có số nào thì null. */
export function mean(xs: (number | null)[]): number | null {
  const v = xs.filter((x): x is number => x !== null)
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null
}
