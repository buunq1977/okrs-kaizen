/* Đọc KA kèm số đếm từ nguồn (KA có chỉ tiêu) và tự tick. Mọi màn dùng chung hàm này để % KR / % O giống nhau ở mọi nơi. */
import { loadAffData } from './affData'
import { affTickChanges, metricCount } from './affLink'
import { listIn, update } from './db'
import { addDays } from './dates'
import { longEnd } from './long'
import type { KA, KR, Period } from './types'

const endOfPeriod = (p: Period) => (p.kind === 'day' ? p.start_date : p.kind === 'week' ? addDays(p.start_date, 6) : longEnd(p.kind, p.start_date, p.end_date))

export async function loadKas(krIds: string[]): Promise<KA[]> {
  const kas = await listIn<KA>('key_actions', 'kr_id', krIds)
  const aff = kas.filter((k) => k.aff_metric && k.aff_target != null)
  if (!aff.length) return kas
  const krs = await listIn<KR>('key_results', 'id', [...new Set(aff.map((k) => k.kr_id))])
  const [ps, data] = await Promise.all([listIn<Period>('periods', 'id', [...new Set(krs.map((k) => k.period_id))], 'start_date'), loadAffData()])
  const count = new Map<string, number | null>()
  for (const a of aff) {
    const p = ps.find((x) => x.id === krs.find((k) => k.id === a.kr_id)?.period_id)
    count.set(a.id, p ? metricCount(a.aff_metric!, data, p.start_date, endOfPeriod(p)) : null)
  }
  const ch = affTickChanges(aff, (k) => count.get(k.id) ?? null)
  await Promise.all(ch.map((c) => update('key_actions', c.id, { done: c.done, auto_ticked: c.auto_ticked })))
  return kas.map((k) => ({ ...k, ...ch.find((c) => c.id === k.id), aff_count: count.get(k.id) ?? null }))
}
