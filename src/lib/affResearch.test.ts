import { describe, expect, it } from 'vitest'
import { buildAffData } from './affBuild'
import { metricCount } from './affLink'
import { peopleReport } from './affPeople'
import type { Tally } from './affProjects'
import { researchCount, researchHits, researchSum, withResearch, wsHits } from './affResearch'
import { personWs, type WsData, type WsReview } from './affSource'

const A = 'chu@x.vn'
const B = 'nv@x.vn'
let id = 0
const rv = (project_id: number, at: string, by = A, p: Partial<WsReview> = {}): WsReview => ({ id: ++id, project_id, kind: 'danh_gia', is_first: false, created_at: at, created_by: by, reasons: [], ...p })
const p = (pid: number, type_code: string | null, assignee = A) => ({ id: pid, name: 'P' + pid, type_code, trial_days: null, created_at: '2026-12-01T00:00:00Z', assignee })
const ws = (reviews?: WsReview[]): WsData => ({ settings: null, types: [], projects: [p(1, 'vat_ly'), p(2, 'saas'), p(3, null)], regs: [], runs: [], hasDates: true, reviews })
const tal = (date: string, count: number): Tally => ({ id: date, date, kind: 'search', model: 'phys', count })
const build = (w: WsData | null, tallies: Tally[], today: string, missing = {}) => buildAffData({ projects: [], tallies, entries: [], cfg: undefined, ws: w, ah: null, fin: null, today, missing, warn: [] })

describe('lượt research từ lịch sử đánh giá', () => {
  it('chỉ tính kết luận Đạt / Không đạt, không tính rà cũ, duyệt, trả lại', () => {
    const hs = researchHits(['danh_gia', 'ra_cu', 'duyet', 'tra_lai'].map((kind, i) => rv(i + 1, '2027-01-05T03:00:00Z', A, { kind })))
    expect(hs.map((h) => h.project_id)).toEqual([1])
  })
  it('ngày theo giờ VN', () => {
    expect(researchHits([rv(1, '2027-01-04T17:30:00Z')])[0].date).toBe('2027-01-05')
  })
  it('cùng dự án: dưới 30 ngày không tính, đủ 30 ngày tính, mốc là lần đã tính gần nhất', () => {
    const hs = researchHits([rv(1, '2027-02-10T03:00:00Z'), rv(1, '2027-01-05T03:00:00Z', A, { is_first: true }), rv(1, '2027-02-03T03:00:00Z', B), rv(1, '2027-02-04T03:00:00Z', B)])
    expect(hs.map((h) => [h.date, h.by, h.first])).toEqual([['2027-01-05', A, true], ['2027-02-04', B, false]])
    expect(researchCount(hs, '2027-01-01', '2027-02-28')).toEqual({ total: 2, fresh: 1, again: 1 })
  })
  it('lượt trước 2027 không vào số tự đếm nhưng vẫn chặn trùng 30 ngày', () => {
    expect(wsHits(ws([rv(1, '2026-12-20T03:00:00Z'), rv(1, '2027-01-05T03:00:00Z'), rv(2, '2027-01-05T03:00:00Z')])).map((h) => h.project_id)).toEqual([2])
  })
  it('ranh giới 1/1/2027 theo giờ VN', () => {
    expect(wsHits(ws([rv(1, '2026-12-31T16:59:00Z'), rv(2, '2026-12-31T17:00:00Z')])).map((h) => h.project_id)).toEqual([2])
  })
})

describe('chuyển từ bộ đếm +1', () => {
  const w = ws([rv(1, '2026-12-31T03:00:00Z'), rv(2, '2027-01-02T03:00:00Z', A, { reasons: ['CPC cao'] }), rv(3, '2027-01-02T04:00:00Z')])
  const old = [tal('2026-12-31', 7), tal('2027-01-02', 50)]
  it('mỗi ngày chỉ 1 nguồn, không cộng cả hai', () => {
    const d = build(w, old, '2027-01-05')
    expect(metricCount('search', d, '2026-12-01', '2026-12-31')).toBe(7)
    expect(metricCount('search', d, '2027-01-01', '2027-01-31')).toBe(2)
    expect(metricCount('search', d, '2026-12-28', '2027-01-03')).toBe(9)
    expect(metricCount('search', d, '2027-01-01', '2027-01-31', 'saas')).toBe(1)
    expect(metricCount('search', d, '2027-01-01', '2027-01-31', 'phys')).toBe(1) // loại trống tính Vật lý
    expect(withResearch([], w).find((t) => t.model === 'saas')?.reject_reasons).toEqual({ 'CPC cao': 1 })
  })
  it('từ 2027 chưa đọc được lịch sử: hiện "–", không phải 0; trước đó vẫn dùng +1', () => {
    expect(metricCount('search', build(ws(undefined), old, '2027-01-05'), '2027-01-01', '2027-01-31')).toBeNull()
    expect(metricCount('search', build(null, old, '2027-01-05', { ws: true }), '2027-01-01', '2027-01-31')).toBeNull()
    expect(metricCount('search', build(ws(undefined), old, '2026-12-31'), '2026-12-01', '2026-12-31')).toBe(7)
    expect(metricCount('search', build(ws([]), [], '2027-01-05'), '2027-01-01', '2027-01-31')).toBe(0)
  })
  it('bản không cấu hình Research: vẫn dùng +1', () => {
    expect(metricCount('search', build(null, old, '2027-01-05'), '2027-01-01', '2027-01-31')).toBe(50)
    expect(researchSum(old, null, '2027-01-01', '2027-01-31', '2027-01-05', false)).toBe(50)
  })
  it('Sổ dự án khớp KR', () => {
    expect(researchSum(old, w, '2026-12-28', '2027-01-03', '2027-01-03')).toBe(9)
    expect(researchSum(old, null, '2026-12-28', '2027-01-03', '2026-12-31')).toBe(7)
    expect(researchSum(old, null, '2026-12-28', '2027-01-03', '2027-01-01')).toBeNull()
  })
})

describe('theo người', () => {
  // dự án của chủ, nhân viên đánh giá lại sau 30 ngày; và 1 lần trong vòng 30 ngày sau chủ
  const team = ws([rv(1, '2027-01-02T03:00:00Z'), rv(2, '2027-01-03T03:00:00Z'), rv(2, '2027-01-10T03:00:00Z', B), rv(1, '2027-02-05T03:00:00Z', ' NV@x.vn')])
  it('nhân viên chỉ thấy phần mình, giữ đúng loại dự án của người khác, không tính là dự án mình chọn', () => {
    const mine = personWs(team, B)
    const d = build(mine, [], '2027-02-10')
    expect(metricCount('search', d, '2027-01-01', '2027-02-28')).toBe(1)
    expect(metricCount('search', d, '2027-01-01', '2027-02-28', 'phys')).toBe(1)
    expect(metricCount('chon', d, '2026-12-01', '2027-02-28')).toBe(0)
  })
  it('bảng theo người cộng lại = cả nhóm', () => {
    const r = peopleReport(team, { spend: [], orders: [], camps: [], settings: null }, '2027-01-01', '2027-02-28', () => false)
    expect(r.rows.map((x) => [x.email, x.research])).toEqual([[A, 2], [B, 1]])
    expect(r.total.research).toBe(3)
    expect(r.total.research).toBe(metricCount('search', build(team, [], '2027-02-10'), '2027-01-01', '2027-02-28'))
  })
})
