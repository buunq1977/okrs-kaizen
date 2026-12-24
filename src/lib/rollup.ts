/* Số thực tế của KR số: nguồn nào được tính, cộng KR con lên KR cha (SPEC §3.1). Logic thuần, có test. */
import { rollsUp } from './krKind'

export interface ActualEntry {
  date: string
  value: number
  source: string
}
type AutoKr = { aff_metric?: string | null; series_id?: string | null }

/** KR tự đếm (từ Research / Ads-Hub hoặc từ lịch lặp lại): không cộng thêm "Thực tế đóng góp" nhập tay ở Kaizen tuần, không cộng từ KR con. */
export const isAutoKr = (k: AutoKr) => !!k.aff_metric || !!k.series_id

/** KR con cộng được lên KR cha: cha không tự đếm và hai KR cùng đơn vị (đơn vị trống thì không cộng); KR chi phí và ROAS không cộng. */
export function canRollUp(parent: AutoKr & { unit?: string }, child: { unit?: string; aff_metric?: string | null }): boolean {
  const u = (parent.unit ?? '').trim().toLowerCase()
  return !isAutoKr(parent) && rollsUp(child) && u !== '' && u === (child.unit ?? '').trim().toLowerCase()
}

/** Gộp số của KR cha với số từ các KR con. Tháng nào đã có số từ KR con thì bỏ số ghi thẳng ở KR cha trong tháng đó (tránh đếm trùng). */
export function rollUp(own: ActualEntry[], children: ActualEntry[]): { entries: ActualEntry[]; skipped: number } {
  const months = new Set(children.map((e) => e.date.slice(0, 7)))
  const kept = own.filter((e) => !months.has(e.date.slice(0, 7)))
  return { entries: [...kept, ...children].sort((a, b) => a.date.localeCompare(b.date)), skipped: own.length - kept.length }
}

/** Ngày ghi của "Thực tế đóng góp" tuần: Chủ nhật, nhưng không vượt cuối kỳ của KR (tuần cắt ngang 2 tháng, SPEC §19 Q7). */
export const contribDate = (sunday: string, periodEnd: string) => (sunday > periodEnd ? periodEnd : sunday)
