import { useEffect, useMemo, useState } from 'react'
import { adCharges, analyze, coeffsOf, extraNeeded, monthOf, nextBudget, paceSpend, profitAfterFees, seasonWarn, v2Of, winsLabel, type AffConfig } from '../../lib/affiliate'
import { loadAffData } from '../../lib/affData'
import { AH_METRICS, FIN_METRICS, fmtRoas, gateFromData, kpiTargets, metricCount, metricReady, metricSource, metricSum, METRIC_NAME, METRIC_UNIT, type AffData, type Level, type MonthActuals } from '../../lib/affLink'
import { BENCH, diagnose, extraFindings } from '../../lib/affDiag'
import { errMsg, insert } from '../../lib/db'
import { countBetween, flags, measure, totals } from '../../lib/affProjects'
import { measureData } from '../../lib/affBuild'
import { buildLedger, MODEL3, ROI_MIN_TOTAL, roiByField, winOrders, winRoas, type RoiBucket } from '../../lib/affSource'
import { roiBar, roiView, vsBench } from '../../lib/kzView'
import { useApp } from '../../lib/ctx'
import { addMonths, fmtDM, monthEnd, today } from '../../lib/dates'
import { krKind } from '../../lib/krKind'
import { fmtNum } from '../../lib/pace'
import type { AffMetric, KA, KaizenData, KR, Objective } from '../../lib/types'
import SrcLink from '../SrcLink'
import { StatTile, TargetTile } from '../KzNum'
import { sourceFor, useStaff } from '../../lib/srcRole'
import { toNum } from '../ui'
import { useAff } from './useAff'

const usd = (n: number) => (n < 0 ? '−$' : '$') + fmtNum(Math.round(Math.abs(n)))
interface Rows<T> {
  rows: T[]
  add: (r: Record<string, unknown>) => Promise<T | null>
  reload: () => void
}

/** Dữ liệu Sổ dự án; tải lại khi `key` đổi. */
function useAffData(key: string) {
  const { sync } = useApp()
  const [data, setData] = useState<AffData | null>(null)
  useEffect(() => {
    let live = true
    loadAffData().then((d) => live && setData(d))
    return () => {
      live = false
    }
  }, [key, sync])
  return data
}

/** Đang ở Cổng 0 (chưa có dự án đủ điều kiện scale) → chỉ tiêu test theo nhịp khối lượng; chưa có số Research → null (theo mô hình). */
function paceOf(data: AffData | null, cfg: AffConfig | null): number | null {
  if (!cfg) return null
  const g = gateFromData(data, cfg)
  return g && g.gate === 0 ? v2Of(cfg).kickoff_tests_month : null
}
const srcLabel = (d: AffData | null) => (d?.source === 'research' ? 'Research + Ads-Hub' : 'Sổ dự án')

/* ---------- Ngày / Tuần: KR "Nhịp phễu Affiliate" + KA tự tick ---------- */
interface DayWeekProps { level: 'day' | 'week'; start: string; end: string; periodId: string; objectiveId: string; krs: Rows<KR>; kas: Rows<KA> & { rows: KA[] }; editable: boolean; maxKr: number }
export function AffDayWeek(props: DayWeekProps) {
  return useStaff() ? <StaffDayWeek {...props} /> : <OwnerDayWeek {...props} />
}
function OwnerDayWeek(props: DayWeekProps) {
  const { level, start, end, periodId, objectiveId, krs, kas, editable, maxKr } = props
  const { toast, go } = useApp()
  const aff = useAff()
  const kaKey = kas.rows.map((k) => k.id + (k.done ? 1 : 0)).join(',')
  const data = useAffData(start + kaKey)
  const affKas = kas.rows.filter((k) => k.aff_metric)
  const pace = paceOf(data, aff.cfg)
  const t = useMemo(() => (aff.cfg && (aff.months.length || pace) ? kpiTargets(level, start, end, aff.months, aff.cfg, start, aff.live, pace) : null), [aff.cfg, aff.months, level, start, end, aff.live, pace])
  // null = chưa đọc được nguồn (hiện "–"). KA tự tick ngay lúc đọc: src/lib/kas.ts
  const count = (m: AffMetric) => (data ? metricCount(m, data, start, end) : null)

  if (!aff.cfg) return null
  async function create() {
    if (!t) return
    if (krs.rows.length >= maxKr) return toast(`Đã đủ ${maxKr} KR. Xoá bớt 1 KR hoặc gộp trước khi lấy chỉ tiêu Affiliate.`)
    const kr = await krs.add({ period_id: periodId, objective_id: objectiveId, title: level === 'day' ? `Nhịp phễu Affiliate ngày ${fmtDM(start)}` : 'Nhịp phễu Affiliate tuần này', sort: krs.rows.length })
    if (!kr) return
    const items = (['search', 'dang_ky', 'test'] as const).filter((m) => t[m] > 0)
    let i = 0
    // Research / đăng ký theo phễu minh hoạ 5:2:1 → mức tham khảo; Lên camp test là chỉ tiêu bắt buộc
    for (const m of items) await kas.add({ kr_id: kr.id, title: `${METRIC_NAME[m]} ${t[m]} ${METRIC_UNIT[m]}${m === 'test' ? '' : ' (tham khảo)'}`, sort: i++, aff_metric: m, aff_target: t[m] })
    kas.reload()
  }
  const hasAff = affKas.length > 0
  return (
    <div className="aff-q">
      <div className="aff-q-h">
        <b>Affiliate {level === 'week' ? 'tuần này' : start === today() ? 'hôm nay' : `ngày ${fmtDM(start)}`}</b>
        {(['search', 'dang_ky', 'test'] as const).map((m) => (
          <span key={m} className={'pace-n ' + (t && (count(m) ?? -1) >= t[m] ? 'ok' : '')}>
            {METRIC_NAME[m]} <b>{count(m) ?? '–'}</b>
            {t ? ` / ${t[m]}` : ''}
          </span>
        ))}
        <button className="linkbtn" onClick={() => go('projects')}>
          Mở Sổ dự án
        </button>
      </div>
      {!aff.months.length ? (
        <p className="note">Chưa có bảng phân bổ Affiliate: tạo ở Mô hình thu nhập → Affiliate Global để có chỉ tiêu.</p>
      ) : hasAff ? (
        <p className="note">
          KA Affiliate tự tick khi số đếm ở {srcLabel(data)} đạt chỉ tiêu.{pace ? ` Cổng 0: chỉ tiêu theo nhịp ${pace} test/tháng.` : ''}
        </p>
      ) : editable ? (
        <button className="btn" onClick={create} disabled={!t}>
          Lấy chỉ tiêu từ mô hình Affiliate
        </button>
      ) : (
        <p className="note">Kế hoạch đang khoá thêm KR: mở khoá (hoặc viết Bài học nếu đang khoá do đỏ liên tiếp) rồi lấy chỉ tiêu Affiliate.</p>
      )}
    </div>
  )
}

/* ---------- Thêm KR từ số khác của Ads-Hub / Workspace KQKD (SPEC §9.5) ---------- */
const OWNER_GROUPS: [string, readonly AffMetric[]][] = [
  ['Ads-Hub', AH_METRICS],
  ['Workspace KQKD', FIN_METRICS],
]
const MORE_NOTE: Partial<Record<AffMetric, string>> = {
  ads_spend: 'Chỉ tiêu cần chi đủ. Chưa gồm phí, thuế.',
  orders: 'Đơn chờ + đã duyệt + đã trả, theo ngày đặt đơn.',
  comm_ok: 'Đơn đã duyệt hoặc đã trả, theo ngày đặt đơn. Chưa trừ chi phí.',
  roas: 'Tính trên cả kỳ, không cộng dồn. Đầu kỳ thường thấp vì đơn chưa được duyệt.',
  paypal_in: 'Tiền hoa hồng về ví PayPal theo ngày về, trước phí PayPal. Không phải lợi nhuận.',
  topup: 'Trần chi: đạt khi hết kỳ không vượt số này. Đã trừ tiền rút về.',
  overhead: 'Trần chi: đạt khi hết kỳ không vượt số này.',
}
const metricVal = (m: AffMetric, v: number) => (METRIC_UNIT[m] === '$' ? usd(v) : `${m === 'roas' ? fmtRoas(v) : fmtNum(Math.round(v * 100) / 100)} ${METRIC_UNIT[m]}`)
function MoreKr(p: { groups?: [string, readonly AffMetric[]][]; start: string; end: string; periodId: string; o: Objective; krs: Rows<KR>; have: Set<unknown>; full: boolean; maxOpen: number; locked: boolean; data: AffData | null }) {
  const { toast } = useApp()
  const [reason, setReason] = useState('')
  const [m, setM] = useState<AffMetric | ''>('')
  const [target, setTarget] = useState('')
  const [busy, setBusy] = useState(false)
  const v = toNum(target)
  const cap = !!m && krKind({ aff_metric: m }) === 'cap'
  const now = m && p.data ? (metricReady(m, p.data) ? metricCount(m, p.data, p.start, p.end) : null) : null
  async function add() {
    if (!m || !v || v <= 0) return
    if (p.locked && !reason.trim()) return toast('Kế hoạch đã chốt: ghi lý do thêm KR.')
    setBusy(true)
    try {
      const kr = await p.krs.add({
        period_id: p.periodId,
        objective_id: p.o.id,
        kind: 'numeric',
        title: `${METRIC_NAME[m].replace(/ \(.*\)$/, '')} ${cap ? 'không quá ' : ''}${metricVal(m, v)}`,
        baseline: 0,
        target: v,
        unit: METRIC_UNIT[m],
        deadline: p.end,
        source: `${sourceFor(metricSource(m))} (tự đếm)`,
        aff_metric: m,
        sort: p.krs.rows.length,
      })
      if (!kr) return // lỗi đã báo ở krs.add
      if (p.locked) await insert('plan_changes', { kr_id: kr.id, period_id: p.periodId, type: 'add', reason: reason.trim(), status: 'applied', applied_at: new Date().toISOString() })
      setReason('')
      setM('')
      setTarget('')
    } catch (e) {
      toast(errMsg(e))
    } finally {
      setBusy(false)
    }
  }
  const opts = (ms: readonly AffMetric[]) =>
    ms.map((x) => (
      <option key={x} value={x} disabled={p.have.has(x)}>
        {METRIC_NAME[x]}
        {p.have.has(x) ? ' (đã có)' : ''}
      </option>
    ))
  return (
    <>
      <div className="addrow">
        <select value={m} onChange={(e) => setM(e.target.value as AffMetric | '')} aria-label="Số tự đếm khác">
          <option value="">{p.groups ? '+ Chọn số tự đếm…' : '+ Số tự đếm khác…'}</option>
          {(p.groups ?? OWNER_GROUPS).map(([g, ms]) => (
            <optgroup key={g} label={g}>
              {opts(ms)}
            </optgroup>
          ))}
        </select>
        {m && (
          <>
            <input className="num" inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} placeholder={cap ? `Trần (${METRIC_UNIT[m]})` : `Đích (${METRIC_UNIT[m]})`} aria-label={cap ? 'Trần chi' : 'Đích'} />
            {p.locked && <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Lý do thêm KR (kế hoạch đã chốt)" aria-label="Lý do thêm số tự đếm" />}
            <button className="btn" disabled={busy || p.full || !v || v <= 0} onClick={add}>
              Thêm KR
            </button>
          </>
        )}
      </div>
      {m && (
        <p className="note">
          {MORE_NOTE[m]} Kỳ này đến nay: <b>{now === null ? `– (chưa đọc được ${sourceFor(metricSource(m))})` : m === 'roas' && now === 0 ? 'chưa có' : metricVal(m, now)}</b>.{p.full && ` Đã đủ ${p.maxOpen} KR đang mở.`}
        </p>
      )}
    </>
  )
}

/* ---------- Tháng / Quý / Năm / Khởi động: KR số tự đếm ---------- */
interface LongProps { level: Level; start: string; end: string; periodId: string; o: Objective; krs: Rows<KR>; locked: boolean; openKrs: number; maxOpen: number; patchObj: (p: Partial<Objective>) => void }
export function AffLongKrs(props: LongProps) {
  return useStaff() ? <StaffLongKrs {...props} /> : <OwnerLongKrs {...props} />
}
function OwnerLongKrs(props: LongProps) {
  const { level, start, end, periodId, o, krs, locked, openKrs, maxOpen, patchObj } = props
  const { toast } = useApp()
  const aff = useAff()
  const data = useAffData('long' + start + end)
  const pace = paceOf(data, aff.cfg)
  const have = new Set(krs.rows.filter((k) => k.objective_id === o.id && k.aff_metric).map((k) => k.aff_metric))
  const more = <MoreKr locked={locked} start={start} end={end} periodId={periodId} o={o} krs={krs} have={have} full={openKrs >= maxOpen} maxOpen={maxOpen} data={data} />
  if (!aff.cfg || (!aff.months.length && !pace))
    return (
      <div className="aff-q">
        <p className="note">Chưa có bảng phân bổ Affiliate (Mô hình thu nhập → Affiliate Global) nên chưa lấy được chỉ tiêu.</p>
        {more}
      </div>
    )
  const t = kpiTargets(level, start, end, aff.months, aff.cfg, start, aff.live, pace)
  const gate = gateFromData(data, aff.cfg)
  const plan: [AffMetric, number | null][] = [
    ['test', t.test],
    ['search', t.search],
    ['dang_ky', t.dang_ky],
    ['win', t.win],
    ['profit', t.profit],
    // Cổng 0–1: KR kết quả là có dự án đủ điều kiện scale (winner đầu tiên)
    ['scale_ready', gate && gate.gate <= 1 ? Math.max(1, (data?.flags?.ready ?? 0) + (gate.gate === 1 ? 1 : 0)) : null],
  ]
  const todo = plan.filter(([m, v]) => v !== null && v > 0 && !have.has(m)) as [AffMetric, number][]
  const val = (m: AffMetric, v: number) => (m === 'profit' ? usd(v) : `${v} ${METRIC_UNIT[m]}`)

  async function create() {
    const room = Math.max(0, maxOpen - openKrs)
    const take = todo.slice(0, room)
    for (const [m, v] of take)
      await krs.add({
        period_id: periodId,
        objective_id: o.id,
        kind: 'numeric',
        title: m === 'profit' ? `Lợi nhuận đã nhận tháng cuối kỳ ${usd(v)}` : `${METRIC_NAME[m]} ${v} ${METRIC_UNIT[m]}`,
        baseline: 0,
        target: v,
        unit: METRIC_UNIT[m],
        deadline: end,
        source: `${srcLabel(data)} (tự đếm)`,
        aff_metric: m,
        sort: krs.rows.length,
      })
    if (!o.title.trim()) patchObj({ title: `Affiliate: ${t.test} camp test${t.win ? `, ${t.win} camp thắng` : ''}${t.profit ? `, lợi nhuận ${usd(t.profit)}/tháng` : ''}` })
    if (take.length < todo.length) toast(`Chỉ thêm được ${take.length} KR (trần ${maxOpen} KR đang mở). Còn thiếu: ${todo.slice(take.length).map(([m]) => METRIC_NAME[m]).join(', ')}.`)
  }
  return (
    <div className="aff-q">
      <div className="aff-q-h">
        <b>Mô hình Affiliate gợi ý</b>
        {plan.map(([m, v]) => (
          <span key={m} className="pace-n ok">
            {METRIC_NAME[m]} <b>{v === null ? (m === 'win' ? '< 1' : '–') : val(m, v)}</b>
          </span>
        ))}
      </div>
      {locked ? (
        <p className="note">Kế hoạch đã chốt: thêm KR theo luật điều chỉnh (ô lý do bên dưới).</p>
      ) : todo.length ? (
        <button className="btn" onClick={create}>
          Tạo {todo.length} KR tự đếm từ {srcLabel(data)}
        </button>
      ) : (
        <p className="note">
          Đã có đủ KR Affiliate. Thực tế tự đếm từ {srcLabel(data)}.{pace ? ` Cổng 0: chỉ tiêu theo nhịp ${pace} test/tháng.` : ''}
        </p>
      )}
      {more}
    </div>
  )
}

/* ---------- Kaizen: cập nhật Sổ dự án ---------- */
interface PulseProps { level: 'day' | 'week' | 'month' | 'quarter' | 'year' | 'kickoff'; start: string; end: string }
export function AffPulse(props: PulseProps) {
  return useStaff() ? <StaffPulse {...props} /> : <OwnerPulse {...props} />
}
function OwnerPulse({ level, start, end }: PulseProps) {
  const { go } = useApp()
  const aff = useAff()
  const data = useAffData(start + end)
  if (!aff.cfg || !data) return null
  const cfg = aff.cfg
  const pace = paceOf(data, cfg)
  const t = aff.months.length || pace ? kpiTargets(level, start, end, aff.months, cfg, start, aff.live, pace) : null
  const c = coeffsOf({ coeffs: null }, cfg, aff.live)
  const byP = new Map<string, typeof data.entries>()
  for (const e of data.entries) byP.set(e.project_id, [...(byP.get(e.project_id) ?? []), e])
  const testing = data.projects.filter((p) => p.stage === 'test')
  const appr = measure(data.projects, data.entries, data.tallies, 'phys', '2000-01-01', end).approval
  const fl = testing.map((p) => flags(p, totals(byP.get(p.id) ?? []), c, cfg.test_cap_mult, winOrders(aff.th), appr, winRoas(aff.th)))
  const fromRs = data.source === 'research'
  const kill = fromRs ? (data.flags?.stop ?? 0) : fl.filter((f) => f.kill).length
  const ready = fromRs ? (data.flags?.candidate ?? 0) + (data.flags?.ready ?? 0) : fl.filter((f) => f.winReady).length
  const noCost = level === 'day' && !fromRs ? testing.filter((p) => !(byP.get(p.id) ?? []).some((e) => e.date === start)).length : 0
  // Kaizen tháng đã chốt sổ: đọc bản chụp số thực tế (không đổi theo dữ liệu Ads-Hub về sau)
  const snap = level === 'month' ? (aff.months.find((x) => x.month === start && x.actuals)?.actuals as MonthActuals | undefined) : undefined
  const sum = (m: AffMetric) => (snap && m in snap.counts ? snap.counts[m as keyof MonthActuals['counts']] : metricCount(m, data, start, end))
  const profit = sum('profit')
  const isLong = level !== 'day' && level !== 'week'
  const rows: [AffMetric, number | null][] = [
    ['search', t?.search ?? null],
    ['chon', null],
    ['dang_ky', t?.dang_ky ?? null],
    ['duyet', null],
    ['test', t?.test ?? null],
    ...(isLong ? ([['win', t?.win ?? null]] as [AffMetric, number | null][]) : []),
  ]
  const curMonth = monthOf(end)
  const recvMonth = metricSum('profit', data, curMonth, monthEnd(curMonth))
  const recvTotals = totals(data.entries, curMonth, monthEnd(curMonth))
  const netRecv = profitAfterFees(recvTotals, cfg).net
  const floor = paceSpend(cfg, c.phys.test_cost)
  const nb = nextBudget(floor, cfg.reinvest_pct, netRecv)
  return (
    <div className="aff-q">
      <div className="aff-q-h">
        <b>Affiliate · đo lường ({snap ? `bản chụp lúc chốt sổ ${fmtDM(snap.at.slice(0, 10))}` : srcLabel(data)})</b>
        <button className="linkbtn" onClick={() => go('projects')}>
          Mở Sổ dự án để cập nhật
        </button>
      </div>
      <div className="stiles">
        {rows.map(([m, v]) => (
          <TargetTile key={m} label={METRIC_NAME[m]} n={sum(m)} target={v} targetLabel={v !== null && m === 'win' ? winsLabel(v) : undefined} ended={end < today()} />
        ))}
        <StatTile label="Lợi nhuận đã nhận" value={profit === null ? '–' : usd(profit)} tone={profit === null || profit === 0 ? 'none' : profit > 0 ? 'green' : 'red'} sub={profit === null || profit === 0 ? undefined : profit > 0 ? 'đang lãi' : 'đang âm'} />
      </div>
      <ul className="alerts">
        {noCost > 0 && <li className="yellow">🟡 {noCost} camp đang test chưa nhập chi phí hôm nay (lấy số từ Google Ads).</li>}
        {kill > 0 && <li className="red">🔴 {kill} dự án nên dừng: {fromRs ? 'chạm trần tiền test (maxtest) mà 0 đơn' : 'đã tiêu hết tiền test mà 0 đơn'}.</li>}
        {fromRs && (data.flags?.consider ?? 0) > 0 && <li className="yellow">🟡 {data.flags!.consider} dự án cân nhắc dừng: đủ click/sale mà 0 đơn.</li>}
        {ready > 0 && <li className="green">🟢 {ready} dự án {fromRs ? 'ứng viên thắng / đủ điều kiện scale' : 'đạt tiêu chí thắng'}: xem checklist scale ở Sổ dự án.</li>}
        {level === 'week' && !fromRs && <li>Cuối tuần: nhập Doanh số + Thực nhận từ network cho các dự án đang chạy.</li>}
        {isLong && (
          <li>
            <details className="kzd-in">
              <summary>
                Ngân sách test tháng sau <b>{usd(nb)}</b> · vốn ngoài cần bù <b>{usd(extraNeeded(adCharges(nb, v2Of(cfg).fee_pct, v2Of(cfg).tax_pct).total, cfg.reinvest_pct, netRecv))}</b>
              </summary>
              Lấy số lớn hơn trong hai số: sàn nhịp {usd(floor)} ({v2Of(cfg).kickoff_tests_month} test × maxtest {usd(c.phys.test_cost)}) hoặc {cfg.reinvest_pct}% lợi nhuận đã nhận tháng {curMonth.slice(5, 7)} sau phí, thuế ({usd(netRecv)}; trước phí {usd(recvMonth)}).
            </details>
          </li>
        )}
      </ul>
    </div>
  )
}

/** Kaizen tuần, khi O tuần góp vào KR tự đếm: chỉ hiện số của tuần, không cho nhập (tránh đếm trùng). */
export function AffWeekActual({ kr, start, end }: { kr: KR; start: string; end: string }) {
  const data = useAffData('wk' + start)
  const n = kr.aff_metric && data ? metricCount(kr.aff_metric, data, start, end, kr.aff_model) : null
  return (
    <p className="note">
      Đóng góp KR tháng: <b>{kr.title}</b> tự đếm{kr.aff_metric ? <>, tuần này <b>{n === null ? '–' : fmtNum(Math.round(n * 10) / 10)}</b> {kr.unit}</> : ' từ lịch lặp lại'}. Không cần nhập tay.
      {kr.aff_metric && <> <SrcLink metric={kr.aff_metric} /></>}
    </p>
  )
}

/* ---------- Kaizen tháng/quý/năm: chẩn đoán phễu ---------- */
interface DiagProps { level: Level; start: string; end: string; k: KaizenData; save: (p: Partial<KaizenData>) => void }
/** Chẩn đoán dựa trên tiền của cả nhóm: nhân viên không có. */
export function AffDiagnosis(props: DiagProps) {
  return useStaff() ? null : <OwnerDiagnosis {...props} />
}
function OwnerDiagnosis({ level, start, end, k, save }: DiagProps) {
  const aff = useAff()
  const data = useAffData('diag' + start + end)
  if (!aff.cfg || !data) return null
  const cfg = aff.cfg
  const pace = paceOf(data, cfg)
  const t = aff.months.length || pace ? kpiTargets(level, start, end, aff.months, cfg, start, aff.live, pace) : null
  const c = countBetween(data.projects, data.tallies, start, end)
  const to = end < today() ? end : today()
  const since = addMonths(to, -3)
  const mp = measureData(data, 'phys', since, to)
  const ms = measureData(data, 'saas', since, to)
  const set = coeffsOf({ coeffs: null }, cfg, aff.live)
  const waiting = data.projects.filter((p) => p.stage === 'duoc_duyet').length
  const fromRs = data.source === 'research'
  // % duyệt: Ads-Hub tính trên đơn đã quá hạn payout (không lẫn đơn chờ); Sổ nhập tay thì như cũ
  const apprR = fromRs && data.appr ? data.appr.phys : null
  const fs = [
    ...diagnose(c, t && !metricReady('search', data) ? { ...t, search: 0 } : t, fromRs ? { ...mp, approval: null } : mp, set, waiting),
    ...(fromRs
      ? extraFindings({
          testCost: mp.test_cost,
          nTests: mp.n_tests,
          maxTest: aff.th?.max_test_usd ?? null,
          approval: data.appr ? { pct: data.appr.phys.pct, resolved: MODEL3.reduce((s, m) => s + data.appr![m].resolved, 0) } : null,
          warnPct: v2Of(cfg).approval_warn_pct,
          pendingComm: (data.ah?.orders ?? []).filter((o) => o.status === 'pending' && o.d >= start && o.d <= end).reduce((s, o) => s + Number(o.comm), 0),
          deniedComm: (data.ah?.orders ?? []).filter((o) => o.status === 'denied' && o.d >= start && o.d <= end).reduce((s, o) => s + Number(o.comm), 0),
          seasonWarn: seasonWarn(aff.months, today()),
          capitalShort: aff.months.length ? (analyze(aff.months, cfg, today(), aff.live).capitalShort[0] ?? null) : null,
        })
      : []),
  ]
  const lessons = k.num_lessons ?? []
  const saved = new Set(lessons.map((l) => l.text))
  const icon = { red: '🔴', yellow: '🟡', green: '🟢', info: 'ℹ️' } as const
  const pct = (n: number) => Math.round(n) + '%'
  const int = (n: number) => String(Math.round(n))
  type M = { label: string; n: number | null; bench: number | null; fmt: (n: number) => string; better: 'high' | 'low'; benchName?: string }
  const apprM = (n: number | null): M =>
    fromRs
      ? { label: 'Hoa hồng được duyệt', n, bench: v2Of(cfg).approval_warn_pct, fmt: pct, better: 'high', benchName: 'ngưỡng' }
      : { label: 'Hoa hồng được duyệt', n, bench: BENCH.commission_approval, fmt: pct, better: 'high' }
  // Chuẩn duyệt link và tỷ lệ có đơn chỉ đặt cho Vật lý; SaaS chưa có chuẩn nên không so
  const phys: M[] = [
    { label: 'Tiền test 1 dự án', n: mp.test_cost, bench: set.phys.test_cost, fmt: usd, better: 'low' },
    { label: 'Số test ra 1 thắng', n: mp.tests_per_win, bench: set.phys.tests_per_win, fmt: int, better: 'low' },
    { label: 'Lợi nhuận 1 thắng / tháng', n: mp.win_profit, bench: set.phys.win_profit, fmt: usd, better: 'high' },
    { label: 'Đăng ký được duyệt link', n: mp.reg_approved, bench: BENCH.reg_approved, fmt: pct, better: 'high' },
    { label: 'Dự án test có đơn', n: mp.order_rate, bench: BENCH.order_rate, fmt: pct, better: 'high' },
    apprM(fromRs ? (apprR?.pct ?? null) : mp.approval),
  ]
  const saas: M[] = [
    { label: 'Tiền test 1 dự án', n: ms.test_cost, bench: set.saas.test_cost, fmt: usd, better: 'low' },
    { label: 'Số test ra 1 thắng', n: ms.tests_per_win, bench: set.saas.tests_per_win, fmt: int, better: 'low' },
    { label: 'Lợi nhuận 1 thắng / tháng', n: ms.win_profit, bench: null, fmt: usd, better: 'high' },
    { label: 'Đăng ký được duyệt link', n: ms.reg_approved, bench: null, fmt: pct, better: 'high' },
    { label: 'Dự án test có đơn', n: ms.order_rate, bench: null, fmt: pct, better: 'high' },
    { ...apprM(fromRs ? (data.appr?.saas.pct ?? null) : ms.approval), ...(fromRs ? {} : { bench: null }) },
  ]
  const model = (name: string, m: typeof mp, list: M[]) => !m.n_tests && list.every((x) => x.n === null) ? (
    <p className="note"><b>{name}:</b> chưa test dự án nào.</p>
  ) : (
    <div className="fun-g">
      <b className="fun-h">{name}</b>
      <div className="stiles">
        <StatTile label="Dự án đã test" value={m.n_tests} sub={`${m.n_wins} thắng`} />
        {list
          .filter((x) => x.n !== null)
          .map((x) => {
            const tone = vsBench(x.n, x.bench, x.better)
            const same = x.bench !== null && x.fmt(x.n!) === x.fmt(x.bench)
            return (
              <StatTile
                key={x.label}
                label={x.label}
                value={x.fmt(x.n!)}
                unit={x.bench === null ? undefined : `${x.benchName ?? 'chuẩn'} ${x.fmt(x.bench)}`}
                tone={same ? 'green' : tone}
                sub={x.bench === null ? 'chưa có chuẩn' : same ? '✓ đúng chuẩn' : tone === 'green' ? '✓ tốt hơn' : x.better === 'low' ? '▲ cao hơn' : '▼ thấp hơn'}
              />
            )
          })}
      </div>
      {m.n_tests > 0 && list.some((x) => x.n === null) && (
        <p className="note">
          Chưa đủ số để đo:{' '}
          {list
            .filter((x) => x.n === null)
            .map((x) => x.label.toLowerCase())
            .join(', ')}
          .
        </p>
      )}
    </div>
  )
  const finding = (f: (typeof fs)[number]) => {
      const text = `${f.stage}: ${f.text} → ${f.action}`
      return (
        <li key={f.key} className={f.level === 'info' ? '' : f.level}>
          {icon[f.level]} <b>{f.stage}:</b> {f.text}. {f.action}{' '}
          {f.level !== 'green' &&
            (saved.has(text) ? (
              <span className="note">· đã ghi bài học</span>
            ) : (
              <button className="btn mini" onClick={() => save({ num_lessons: [...lessons, { id: Math.random().toString(36).slice(2, 10), text, number: f.number }] })}>
                Ghi thành bài học có số
              </button>
            ))}
        </li>
      )
  }
  const jam = fs.filter((f) => f.level === 'red' || f.level === 'yellow')
  const rest = fs.filter((f) => f.level !== 'red' && f.level !== 'yellow')
  return (
    <div className="aff-q">
      <div className="aff-q-h">
        <b>Phễu Affiliate đang nghẽn ở đâu</b>
        <span className="note">Khối lượng tính trong kỳ; tỷ lệ đo trên 3 tháng gần nhất để đủ mẫu</span>
      </div>
      {jam.length > 0 ? <ul className="alerts">{jam.map(finding)}</ul> : <p className="note">Chưa thấy khâu nghẽn.</p>}
      <details className="kzd" open={window.innerWidth >= 1000}>
        <summary>
          <span className="kzd-more">Tỷ lệ phễu, ROI{rest.length > 0 ? ` và ${rest.length} ghi chú` : ''}</span>
        </summary>
        <div className="kzd-b">
          {model('Vật lý', mp, phys)}
          {model('SaaS', ms, saas)}
          <p className="note">Chuẩn duyệt link {BENCH.reg_approved}% và tỷ lệ có đơn {BENCH.order_rate}% là số minh hoạ; các chuẩn khác lấy từ Mô hình thu nhập.</p>
          {fromRs && data.ws && <RoiByField data={data} />}
          {rest.length > 0 && <ul className="alerts">{rest.map(finding)}</ul>}
          <p className="note">Hệ số đo được khác số đặt nhiều thì cập nhật ở Mô hình thu nhập → Cấu hình mô hình trong buổi rà đầu kỳ (nút "Dùng số đo").</p>
        </div>
      </details>
    </div>
  )
}

/** GĐ6: ROI theo trường lọc của Research (hoa hồng / đơn, loại hoa hồng, thị trường, cookie). Chỉ kết luận khi đủ dự án đã test. */
function RoiByField({ data }: { data: AffData }) {
  const r = roiByField(buildLedger(data.ws!, data.ah ?? null), data.ws!)
  if (!r.enough)
    return (
      <p className="note">
        ROI theo trường lọc của Research: cần ≥ {ROI_MIN_TOTAL} dự án đã test để so (đang có {r.total}).
      </p>
    )
  const pct = (n: number | null) => (n === null ? '–' : `${n > 0 ? '+' : n < 0 ? '−' : ''}${fmtNum(Math.abs(Math.round(n)))}%`)
  const cost = r.groups[0].buckets.reduce((a, b) => a + b.cost, 0)
  const received = r.groups[0].buckets.reduce((a, b) => a + b.received, 0)
  const all = cost > 0 ? ((received - cost) / cost) * 100 : null
  const max = Math.max(0, ...r.groups.flatMap((g) => g.buckets.filter((b) => !b.few).map((b) => Math.abs(b.roi ?? 0))))
  const line = (b: RoiBucket) => {
    const bar = b.few ? null : roiBar(b.roi, max)
    const net = b.received - b.cost
    return (
      <div key={b.bucket} className={'roi-r ' + (b.few || b.roi === null ? '' : b.roi < 0 ? 'red' : 'green')}>
        <span className="roi-n">{b.bucket}</span>
        <span className="roi-b" aria-hidden>
          {bar && <i style={{ left: bar.left + '%', width: bar.width + '%' }} />}
        </span>
        <b className="roi-v">{pct(b.roi)}</b>
        <small className="roi-s">
          {b.n} dự án · chi {usd(b.cost)} · nhận {usd(b.received)} · {net < 0 ? 'lỗ' : 'lãi'} {usd(Math.abs(net))}
        </small>
      </div>
    )
  }
  return (
    <div className="roi">
      <b className="fun-h">ROI theo trường lọc của Research</b>
      <div className="stiles roi-top">
        <StatTile label="ROI chung" value={pct(all)} tone={all === null ? 'none' : all < 0 ? 'red' : 'green'} sub={all === null ? undefined : all < 0 ? 'đang lỗ' : 'đang lãi'} />
        <StatTile label="Dự án đã test" value={r.total} sub="từ trước tới nay" />
        <StatTile label="Chi phí" value={usd(cost)} />
        <StatTile label="Đã nhận" value={usd(received)} />
      </div>
      <div className="roi-gs">
        {r.groups.map((g) => {
          const v = roiView(g.buckets)
          return (
            <section key={g.field} className="roi-g">
              <h4>{g.field}</h4>
              {v.main.map(line)}
              {!v.main.length && <p className="note">Chưa nhóm nào đủ mẫu.</p>}
              {v.few.length > 0 && (
                <details className="kzd roi-few">
                  <summary>
                    <span className="kzd-more">{v.few.length} nhóm ít mẫu, chỉ để tham khảo</span>
                  </summary>
                  <div>{v.few.map(line)}</div>
                </details>
              )}
            </section>
          )
        })}
      </div>
      <p className="note">Xếp ROI cao xuống thấp; thanh sang phải là lãi, sang trái là lỗ. Nhóm lỗ rõ và đủ mẫu thì siết bộ lọc ở Research.</p>
    </div>
  )
}

/* ---------- Nhân viên: chỉ tính việc mình phụ trách, chỉ tiêu tự nhập, không có tiền KQKD, lợi nhuận, cổng (SPEC §9.6) ---------- */
const STAFF_DAY = ['search', 'dang_ky', 'test'] as const
const STAFF_ALL = ['search', 'chon', 'dang_ky', 'duyet', 'test'] as const
const STAFF_GROUPS: [string, readonly AffMetric[]][] = [
  ['Việc của tôi', STAFF_ALL],
  ['Kết quả của tôi (Ads-Hub)', [...AH_METRICS, 'win']],
]
function StaffDayWeek({ level, start, end, periodId, objectiveId, krs, kas, editable, maxKr }: DayWeekProps) {
  const { toast, go } = useApp()
  const affKas = kas.rows.filter((k) => k.aff_metric)
  const data = useAffData(start + affKas.map((k) => k.id + (k.done ? 1 : 0)).join(','))
  const [t, setT] = useState<Partial<Record<AffMetric, string>>>({})
  const [busy, setBusy] = useState(false)
  const items = STAFF_DAY.map((m) => [m, Math.round(toNum(t[m] ?? '') ?? 0)] as const).filter(([, v]) => v > 0)
  async function create() {
    if (krs.rows.length >= maxKr) return toast(`Đã đủ ${maxKr} KR. Xoá bớt 1 KR hoặc gộp trước khi thêm.`)
    setBusy(true)
    try {
      const kr = await krs.add({ period_id: periodId, objective_id: objectiveId, title: level === 'day' ? `Nhịp phễu Affiliate ngày ${fmtDM(start)}` : 'Nhịp phễu Affiliate tuần này', sort: krs.rows.length })
      if (!kr) return
      let i = 0
      for (const [m, v] of items) await kas.add({ kr_id: kr.id, title: `${METRIC_NAME[m]} ${v} ${METRIC_UNIT[m]}`, sort: i++, aff_metric: m, aff_target: v })
      kas.reload()
      setT({})
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="aff-q">
      <div className="aff-q-h">
        <b>Affiliate của tôi {level === 'week' ? 'tuần này' : start === today() ? 'hôm nay' : `ngày ${fmtDM(start)}`}</b>
        {STAFF_DAY.map((m) => (
          <span key={m}>
            {METRIC_NAME[m]} <b>{(data && metricCount(m, data, start, end)) ?? '–'}</b>
          </span>
        ))}
        <button className="linkbtn" onClick={() => go('projects')}>
          Mở Sổ dự án
        </button>
      </div>
      {affKas.length > 0 ? (
        <p className="note">KA Affiliate tự tick khi số của bạn đạt chỉ tiêu.</p>
      ) : editable ? (
        <div className="addrow">
          {STAFF_DAY.map((m) => (
            <input key={m} className="num" inputMode="numeric" value={t[m] ?? ''} onChange={(e) => setT({ ...t, [m]: e.target.value })} placeholder={METRIC_NAME[m]} aria-label={`Chỉ tiêu ${METRIC_NAME[m]}`} />
          ))}
          <button className="btn" disabled={busy || !items.length} onClick={create}>
            Thêm KR tự đếm
          </button>
        </div>
      ) : null}
    </div>
  )
}
function StaffLongKrs({ start, end, periodId, o, krs, locked, openKrs, maxOpen }: LongProps) {
  const data = useAffData('long' + start + end)
  const have = new Set(krs.rows.filter((k) => k.objective_id === o.id && k.aff_metric).map((k) => k.aff_metric))
  return (
    <div className="aff-q">
      <p className="note">KR tự đếm phần bạn phụ trách ở Workspace: chọn số, nhập đích.</p>
      <MoreKr groups={STAFF_GROUPS} locked={locked} start={start} end={end} periodId={periodId} o={o} krs={krs} have={have} full={openKrs >= maxOpen} maxOpen={maxOpen} data={data} />
    </div>
  )
}
function StaffPulse({ level, start, end }: PulseProps) {
  const { go } = useApp()
  const data = useAffData(start + end)
  if (!data) return null
  return (
    <div className="aff-q">
      <div className="aff-q-h">
        <b>Affiliate · số của tôi</b>
        <button className="linkbtn" onClick={() => go('projects')}>
          Mở Sổ dự án
        </button>
      </div>
      <div className="stiles">
        {STAFF_ALL.map((m) => (
          <TargetTile key={m} label={METRIC_NAME[m]} n={metricCount(m, data, start, end)} target={null} ended={end < today()} />
        ))}
        {[...AH_METRICS, ...(level === 'day' || level === 'week' ? [] : (['win'] as const))].map((m) => {
          const n = metricCount(m, data, start, end)
          return <StatTile key={m} label={METRIC_NAME[m]} value={n === null || (m === 'roas' && !n) ? '–' : metricVal(m, n)} tone="none" />
        })}
      </div>
    </div>
  )
}
