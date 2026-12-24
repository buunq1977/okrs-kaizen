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

/** So số đo được với chuẩn. `better`: chỉ số này càng cao hay càng thấp thì càng tốt. Thiếu một trong hai thì không so. */
export function vsBench(n: number | null, bench: number | null, better: 'high' | 'low'): Tone {
  if (n === null || bench === null) return 'none'
  return (better === 'high' ? n >= bench : n <= bench) ? 'green' : 'red'
}

/** Xếp nhóm ROI để đọc nhanh: đủ mẫu trước, ROI cao xuống thấp; nhóm ít mẫu tách riêng. */
export function roiView<B extends { roi: number | null; few: boolean; n: number }>(buckets: B[]): { main: B[]; few: B[] } {
  const by = (a: B, b: B) => (b.roi ?? -Infinity) - (a.roi ?? -Infinity) || b.n - a.n
  return { main: buckets.filter((b) => !b.few).sort(by), few: buckets.filter((b) => b.few).sort((a, b) => b.n - a.n) }
}
/** Thanh ROI hai phía quanh mốc 0: vị trí trái và độ rộng (% cả thanh), theo ROI lớn nhất trong bảng. */
export function roiBar(roi: number | null, max: number): { left: number; width: number } | null {
  if (roi === null || max <= 0) return null
  const w = Math.min(50, (Math.abs(roi) / max) * 50)
  return { left: roi < 0 ? 50 - w : 50, width: w }
}
