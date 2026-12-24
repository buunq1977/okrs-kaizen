import { describe, expect, it } from 'vitest'
import type { NowKr, NowO } from './feed'
import { buildNow, digestDueAt, krMessage, slotOf, step, toState, type NowAll, type OkrRows } from './pushNumbers'

const kr = (id: string, a: number | null, p: number | null, c: NowKr['c'], x: Partial<NowKr> = {}): NowKr => ({ id, title: 'KR ' + id, unit: '$', target: 100, a, p, c, source: '', ...x })
const all = (krs: NowKr[], x: Partial<NowAll> = {}): NowAll => ({ os: [{ id: 'o', title: 'O', label: '', screen: 'month', date: '2026-12-01', p: null, krs, kas: [] } as NowO], day: { title: 'Lên 2 camp', pct: 60, left: 2, total: 5 }, caps: [], missing: [], ...x })
const D = '2026-12-24'
const start = step(null, all([kr('a', 50, 50, 'yellow'), kr('b', 90, 90, 'green')]), D, false)

describe('báo KR đạt / đỏ', () => {
  it('lần đọc đầu tiên chỉ lấy mốc', () => expect([start.events, start.digest]).toEqual([[], null]))
  it('báo khi đạt đích và khi chuyển đỏ, mỗi loại 1 lần / ngày / KR', () => {
    const r = step(start.state, all([kr('a', 40, 40, 'red'), kr('b', 100, 100, 'green')]), D, false)
    expect(r.events.map((e) => [e.kind, e.kr.id])).toEqual([['kr_red', 'a'], ['kr_hit', 'b']])
    const back = step(r.state, all([kr('a', 55, 55, 'yellow'), kr('b', 100, 100, 'green')]), D, false)
    expect(step(back.state, all([kr('a', 41, 41, 'red'), kr('b', 100, 100, 'green')]), D, false).events).toEqual([])
    const nextDay = step(back.state, all([kr('a', 41, 41, 'red')]), '2026-12-25', false)
    expect(nextDay.events.map((e) => e.kr.id)).toEqual(['a'])
  })
  it('không đọc được nguồn: không báo và giữ mốc cũ', () => {
    const lost = step(start.state, all([kr('a', null, null, 'none'), kr('b', 90, 90, 'green')], { missing: ['Ads-Hub'] }), D, false)
    expect(lost.events).toEqual([])
    expect(step(lost.state, all([kr('a', 40, 40, 'red'), kr('b', 90, 90, 'green')]), D, false).events).toHaveLength(1)
  })
  it('KR trần chi không báo đạt đích, nhưng vượt trần thì báo đỏ', () => {
    const s0 = step(null, all([kr('t', 50, 96, 'green')], { caps: ['t'] }), D, false)
    expect(step(s0.state, all([kr('t', 50, 100, 'green')], { caps: ['t'] }), D, false).events).toEqual([])
    expect(step(s0.state, all([kr('t', 200, 50, 'red')], { caps: ['t'] }), D, false).events.map((e) => e.kind)).toEqual(['kr_red'])
  })
  it('gộp nhiều KR vào 1 thông báo, bỏ loại máy đã tắt', () => {
    const ev = step(start.state, all([kr('a', 40, 40, 'red'), kr('b', 100, 100, 'green')]), D, false).events
    expect(krMessage(ev, () => true)).toEqual({ title: '🎯 KR đạt đích · 🔴 KR chuyển đỏ', body: '🎯 KR b: 100/100 $\n🔴 KR a: 40/100 $', screen: 'month' })
    expect(krMessage(ev, (k) => k === 'kr_red')).toEqual({ title: '🔴 KR chuyển đỏ', body: 'KR a: 40/100 $', screen: 'month' })
    expect(krMessage(ev, () => false)).toBeNull()
  })
})
describe('bản tin tối', () => {
  it('so với đầu ngày, gửi 1 lần', () => {
    const mid = step(start.state, all([kr('a', 60, 60, 'yellow'), kr('b', 90, 90, 'green')]), D, false)
    const r = step(mid.state, all([kr('a', 70, 70, 'yellow'), kr('b', 90, 90, 'green')], { missing: ['KQKD'] }), D, true)
    expect(r.digest).toEqual({ title: '🌆 Hôm nay 60% · còn 2/5 KA', body: 'Lên 2 camp\nKR a: 50 → 70/100 $\n⚠ Chưa đọc được KQKD.' })
    expect(step(r.state, all([kr('a', 70, 70, 'yellow')]), D, true).digest).toBeNull()
  })
  it('số đổi trong đêm tính cho ngày mới', () => {
    const r = step(start.state, all([kr('a', 55, 55, 'yellow'), kr('b', 90, 90, 'green')]), '2026-12-25', true)
    expect(r.digest!.body).toContain('KR a: 50 → 55/100 $')
  })
  it('chưa có OKR ngày, không có gì đổi', () => expect(step(start.state, all([kr('a', 50, 50, 'yellow'), kr('b', 90, 90, 'green')], { day: null }), D, true).digest).toEqual({ title: '🌆 Hôm nay chưa có OKR', body: 'KR hôm nay chưa đổi số.' }))
})
describe('thẻ OKR ở Workspace', () => {
  it('lưu O hôm nay kèm nguồn thiếu, luôn là số mới nhất', () => {
    const r = step(start.state, all([], { day: { title: 'Lên 2 camp', pct: 80, left: 1, total: 5 }, missing: ['Ads-Hub'] }), D, false)
    expect(r.state.card).toEqual({ title: 'Lên 2 camp', pct: 80, left: 1, total: 5, missing: ['Ads-Hub'] })
  })
  it('hôm nay chưa có OKR thì là null', () => expect(step(start.state, all([], { day: null }), D, false).state.card).toBeNull())
})
describe('lịch đọc theo giờ VN', () => {
  it('6:00–22:00, mỗi 30 phút', () => {
    expect(slotOf(Date.parse('2026-12-24T13:04:00Z'))).toEqual({ id: '2026-12-24 20:00', day: '2026-12-24', time: '20:00' })
    expect(slotOf(Date.parse('2026-12-23T23:00:00Z'))?.id).toBe('2026-12-24 06:00')
    expect(slotOf(Date.parse('2026-12-23T22:59:00Z'))).toBeNull()
    expect(slotOf(Date.parse('2026-12-24T15:10:00Z'))?.time).toBe('22:00')
    expect(slotOf(Date.parse('2026-12-24T15:30:00Z'))).toBeNull()
  })
  it('bản tin đúng lượt của giờ đã đặt', () => expect([digestDueAt('20:00', '20:00:00'), digestDueAt('20:30', '20:00:00'), digestDueAt('20:00', undefined)]).toEqual([true, false, true]))
  it('trạng thái hỏng coi như chưa có', () => expect([toState(null), toState({}), toState({ day: D })?.sent]).toEqual([null, null, []]))
})
describe('dựng số từ dữ liệu thô', () => {
  const s = { status_red: 80, status_green: 100, trigger_lag_pct: 20, trigger_weeks: 2, weights_enabled: false }
  const P = (id: string, kind: string, start_date: string) => ({ id, kind, start_date, end_date: null })
  const K = (id: string, period_id: string, x: object = {}) => ({ id, period_id, objective_id: 'o' + period_id, title: id, kind: 'numeric', baseline: 0, target: 10, unit: 'buổi', status: 'active', cumulative_plan: [], pct_override: null, weight: null, deadline: null, ...x })
  const rows = {
    settings: s,
    periods: [P('m', 'month', '2026-12-01'), P('q', 'quarter', '2026-10-01'), P('d', 'day', D), P('m11', 'month', '2026-11-01')],
    objectives: [{ id: 'om', period_id: 'm', area: 'mqh', title: 'M', sort: 0 }, { id: 'oq', period_id: 'q', area: 'mqh', title: 'Q', sort: 0 }, { id: 'od', period_id: 'd', area: null, title: 'Ngày', sort: 0, o_target: null, o_actual: null, o_result: null }],
    krs: [K('km', 'm', { parent_kr_id: 'kq' }), K('k11', 'm11', { parent_kr_id: 'kq' }), K('kq', 'q'), K('ka', 'm', { aff_metric: 'orders', unit: 'đơn' }), K('kd', 'd', { kind: 'tick' })],
    kas: [{ id: '1', kr_id: 'kd', title: 'x', done: true, auto_ticked: false }, { id: '2', kr_id: 'kd', title: 'y', done: false, auto_ticked: false, aff_metric: 'search', aff_target: 5 }],
    actuals: [{ kr_id: 'km', date: '2026-12-05', value: 3, note: '' }, { kr_id: 'k11', date: '2026-11-05', value: 4, note: '' }],
    series: [], items: [], cfg: null, projects: [], entries: [],
    tallies: [{ id: 't', date: D, kind: 'search', model: 'phys', count: 6 }],
  } as unknown as OkrRows
  it('cộng KR con lên KR quý, tính KA tự đếm, nguồn thiếu thì KR là "–"', () => {
    const n = buildNow(rows, { ws: null, ah: null, fin: null }, D)
    const get = (id: string) => n.os.flatMap((o) => o.krs).find((k) => k.id === id)!
    expect([get('km').a, get('kq').a, get('ka').a]).toEqual([3, 7, null])
    expect(n.day).toEqual({ title: 'Ngày', pct: 100, left: 0, total: 2 })
    expect(n.missing).toEqual(['Research', 'Ads-Hub'])
  })
  it('KR con chưa đọc được nguồn thì KR cha cũng "–", không báo số thiếu', () => {
    const r = { ...rows, krs: rows.krs.map((k) => (k.id === 'km' ? { ...k, aff_metric: 'orders' as const } : k)) }
    expect(buildNow(r, { ws: null, ah: null, fin: null }, D).os.flatMap((o) => o.krs).find((k) => k.id === 'kq')!.a).toBeNull()
  })
})
