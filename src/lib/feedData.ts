/* Đọc số hiện tại của mọi O, KR, KA đang chạy cho bản tin "Từ lần xem trước". Chỉ đọc kỳ, không tạo kỳ mới. */
import { addDays, fmtDM, mondayOf } from './dates'
import { findPeriods, listIn, objectivesOf } from './db'
import { sourceName, type NowO } from './feed'
import { loadKas } from './kas'
import { AREA_NAME, KIND_NAME, loadKickoffSummary, loadLongSummary, type LongSum } from './long'
import { isAutoKr } from './rollup'
import type { KR, Settings } from './types'

/** Lâu không mở app thì chỉ xem lại KA tự tick của tối đa 7 ngày. */
const KA_BACK_DAYS = 7

export async function loadNow(todayIso: string, seenDate: string, s: Settings): Promise<NowO[]> {
  const kinds = ['month', 'quarter', 'year'] as const
  const [kick, ...cur] = await Promise.all([loadKickoffSummary(todayIso, todayIso, s), ...kinds.map((k) => loadLongSummary(k, todayIso, todayIso, s))])
  // Kỳ của lần xem trước đã khép lại (VD sang tháng mới): vẫn báo nốt những gì đổi vào cuối kỳ đó
  const old = seenDate < todayIso ? await Promise.all(kinds.map((k) => loadLongSummary(k, seenDate, todayIso, s))) : []
  const sums = [cur[0], ...(kick ? [kick] : []), cur[1], cur[2], ...old.filter((x, i) => x.start !== cur[i].start)]
  return [...(await loadKaDone(todayIso, seenDate)), ...sums.flatMap(fromLong)]
}

function fromLong(sm: LongSum): NowO[] {
  return sm.objs.map(({ o, krs, pct }) => {
    const ks = krs.map(({ kr, st, src }) => ({ id: kr.id, title: kr.title || 'KR chưa đặt tên', unit: kr.unit ?? '', target: kr.target ?? null, a: st.actual, p: st.pct, c: st.color, source: sourceName(isAutoKr(kr), src) }))
    // Có KR đủ Từ–Đến mà không ra số = chưa đọc được nguồn: % của O lúc này không tin được
    const lost = krs.some((x) => x.kr.baseline != null && x.kr.target != null && x.st.actual === null)
    return { id: o.id, title: o.title, label: `${sm.kind === 'kickoff' ? KIND_NAME.kickoff : 'O ' + KIND_NAME[sm.kind].toLowerCase()} · ${AREA_NAME[o.area!]}`, screen: sm.kind, date: sm.start, p: lost ? null : pct, krs: ks, kas: [] }
  })
}

async function loadKaDone(todayIso: string, seenDate: string): Promise<NowO[]> {
  const back = addDays(todayIso, -KA_BACK_DAYS)
  const from = seenDate < back ? back : seenDate > todayIso ? todayIso : seenDate
  const [days, weeks] = await Promise.all([findPeriods('day', from, todayIso), findPeriods('week', mondayOf(from), mondayOf(todayIso))])
  const ps = [...days.reverse(), ...weeks.reverse()]
  const ids = ps.map((p) => p.id)
  const [os, krs] = await Promise.all([objectivesOf(ids), listIn<KR>('key_results', 'period_id', ids)])
  const kas = await loadKas(krs.map((k) => k.id))
  return ps.flatMap((p) => {
    const o = os.find((x) => x.period_id === p.id && !x.area)
    if (!o) return []
    const mine = kas.filter((a) => krs.some((k) => k.id === a.kr_id && k.period_id === p.id))
    const label = p.kind === 'week' ? `O tuần ${fmtDM(p.start_date)}` : p.start_date === todayIso ? 'O hôm nay' : `O ngày ${fmtDM(p.start_date)}`
    return [{ id: o.id, title: o.title, label, screen: p.kind, date: p.start_date, p: null, krs: [], kas: mine.map((a) => ({ id: a.id, title: a.title, done: a.done, auto: !!a.auto_ticked, count: a.aff_count ?? null, target: a.aff_target ?? null })) }]
  })
}
