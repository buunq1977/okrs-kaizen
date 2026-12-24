/* Số hiển thị trên các trang Kaizen (SPEC §14). Logic thuần, có test. */
import type { KaizenData, PeriodKind } from './types'

export type Tone = 'red' | 'green' | 'none'
/** Màu ô số có chỉ tiêu: đủ thì xanh; chưa đủ thì trung tính khi kỳ còn chạy, hết kỳ mới đỏ. */
export function targetTone(n: number | null, target: number | null, ended: boolean): Tone {
  if (n === null || target === null) return 'none'
  if (n >= target) return 'green'
  return ended ? 'red' : 'none'
}

const clamp = (n: number) => Math.max(0, Math.min(100, n))
/** Độ dài thanh thực tế / chỉ tiêu (0–100); chưa có số hoặc chỉ tiêu 0 thì null. */
export const barPct = (n: number | null, target: number | null): number | null => (n === null || !target || target < 0 ? null : clamp((n / target) * 100))

/** Thanh KR số: thực tế và mốc kế hoạch đến nay, theo % quãng đường từ số đầu kỳ tới đích (đúng cả khi đích thấp hơn số đầu). */
export function planBar(kr: { baseline?: number | null; target?: number | null }, st: { actual: number | null; plannedGain: number }): { fill: number; mark: number; planned: number; gap: number | null } | null {
  const b = kr.baseline ?? null
  const t = kr.target ?? null
  if (b === null || t === null || t === b) return null
  const planned = Math.round((b + st.plannedGain) * 10) / 10
  const pos = (v: number) => clamp(((v - b) / (t - b)) * 100)
  return { fill: st.actual === null ? 0 : pos(st.actual), mark: pos(b + st.plannedGain), planned, gap: st.actual === null ? null : Math.round((st.actual - planned) * 10) / 10 }
}

/** Đếm KR theo màu tình trạng. */
export function tally(colors: string[]): { red: number; yellow: number; green: number; none: number } {
  const c = { red: 0, yellow: 0, green: 0, none: 0 }
  for (const x of colors) c[x in c ? (x as keyof typeof c) : 'none']++
  return c
}

type HP = { kind: PeriodKind; kaizen: KaizenData }
/** Lọc Lịch sử theo cấp; 'all' = tất cả. */
export const byKind = <T extends HP>(ps: T[], kind: PeriodKind | 'all'): T[] => (kind === 'all' ? ps : ps.filter((p) => p.kind === kind))
/** Mọi bài học đã viết của một bản Kaizen (chữ và số liệu). */
export const lessonsOf = (k: KaizenData): string[] => [...(k.lessons ?? []).map((l) => l.text), ...(k.num_lessons ?? []).map((l) => (l.number?.trim() ? `${l.text} · ${l.number}` : l.text))].map((x) => x.trim()).filter(Boolean)
