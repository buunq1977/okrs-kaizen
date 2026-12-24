/* Cách tính của KR số (SPEC §9.5). Logic thuần. */
import type { AffMetric } from './types'

/** sum = cộng dồn tới đích · ratio = tỷ lệ tính trên cả kỳ (ROAS) · cap = trần chi, càng ít càng tốt. */
export type KrKind = 'sum' | 'ratio' | 'cap'
export const krKind = (k: { aff_metric?: string | null }): KrKind => (k.aff_metric === 'roas' ? 'ratio' : k.aff_metric === 'topup' || k.aff_metric === 'overhead' ? 'cap' : 'sum')

/** KR chi phí và tỷ lệ không cộng lên KR cha: cùng đơn vị "$" nhưng cộng vào lợi nhuận là sai. */
const NO_ROLL: AffMetric[] = ['ads_spend', 'topup', 'overhead', 'roas']
export const rollsUp = (k: { aff_metric?: string | null }) => !NO_ROLL.includes(k.aff_metric as AffMetric)
