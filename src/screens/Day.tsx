import { useEffect, useRef, useState } from 'react'
import { ConfirmBar, DayKaizenPane, DayPeek } from '../components/day/DayKaizen'
import { Kaizen } from '../components/day/Kaizen'
import { KaizenHero } from '../components/KzNum'
import { KrBlocks, ObjectiveBlock } from '../components/day/Okr'
import { Analyze, CarryOver, Observe, RootCauses } from '../components/day/Observe'
import { Schedule, toggleEntry } from '../components/day/Schedule'
import { WorkPanel } from '../components/day/WorkPanel'
import { FocusBand, Step, UpperBand, type Upper } from '../components/ui'
import { statusColor as statusColorN } from '../lib/numeric'
import { useApp, useMainObjective, usePeriod, useRows } from '../lib/ctx'
import { useFocusTab } from '../lib/focus'
import { errMsg, eventsBetween, findPeriods, listBy, listIn, objectivesOf, seriesActiveOn, update } from '../lib/db'
import { loadKas } from '../lib/kas'
import { AREA_NAME, loadLongSummary } from '../lib/long'
import { ExportButtons } from '../components/ExportButtons'
import { addDays, fmtDM, fmtDMY, mondayOf, today } from '../lib/dates'
import {
  carryCandidates, dayScore, defaultTab, effectiveLock, kaizenConfirm, type DayTab, execPercent, hasLessons, kaizenStarted, krPercent, lockCheck,
  oActualPercent, redStreak, remindTime, scheduleLoad, type DayRecord,
} from '../lib/okr'
import { eventEntries, mergeSchedule } from '../lib/schedule'
import type { EventItem, KA, KR, NextAction, Observation, ScheduleItem, ScheduleSeries } from '../lib/types'
import { AffDayWeek, AffPulse } from '../components/aff/AffOkr'
import { PeriodNav } from './PeriodNav'


export default function Day({ date, setDate, mode }: { date: string; setDate: (d: string) => void; mode: 'today' | 'plan' }) {
  const { settings: s, toast, go, sync } = useApp()
  const { p, patch, patchKaizen } = usePeriod('day', date)
  const pid = p?.id ?? ''
  const { o, patch: patchO } = useMainObjective(pid)
  const none = <T,>() => Promise.resolve([] as T[])
  const items = useRows<ScheduleItem>('schedule_items', pid, () => (pid ? listBy('schedule_items', 'period_id', pid, 'created_at') : none()))
  const series = useRows<ScheduleSeries>('schedule_series', date, () => seriesActiveOn(date))
  const obs = useRows<Observation>('observations', pid, () => (pid ? listBy('observations', 'period_id', pid) : none()))
  const krs = useRows<KR>('key_results', pid, () => (pid ? listBy('key_results', 'period_id', pid) : none()))
  const krIds = krs.rows.map((k) => k.id).join(',')
  const kas = useRows<KA>('key_actions', krIds, () => (krIds ? loadKas(krIds.split(',')) : none()))
  const acts = useRows<NextAction>('next_actions', pid, () => (pid ? listBy('next_actions', 'period_id', pid) : none()))

  const [now, setNow] = useState(() => new Date())
  const [tab, setTabRaw] = useState<DayTab>(() => defaultTab(date, today(), new Date(), s))
  const picked = useRef(false)
  const settled = useRef(false) // chỉ tự chọn tab ở lần tải đầu; lần làm mới sau không đổi tab đang mở
  const setTab = (t: DayTab) => {
    picked.current = true
    setPeek(null)
    setTabRaw(t)
    window.scrollTo(0, 0)
  }
  const [peek, setPeek] = useState<DayTab | null>(null)
  useFocusTab(() => setTab('okr'))
  const [prevConfirmed, setPrevConfirmed] = useState(true)
  const [prevObs, setPrevObs] = useState<Observation[]>([])
  const [upper, setUpper] = useState<Upper[]>([])
  const [events, setEvents] = useState<EventItem[]>([])
  const [weekKrs, setWeekKrs] = useState<KR[]>([])
  const [weekKas, setWeekKas] = useState<KA[]>([])
  const [streak, setStreak] = useState<{ locked: boolean; day?: string }>({ locked: false })
  const [todayKaizenDone, setTodayKaizenDone] = useState(true)
  const [lockReason, setLockReason] = useState('')
  const [unlockReason, setUnlockReason] = useState('')
  const [showUnlock, setShowUnlock] = useState(false)
  const [full, setFull] = useState(false) // đã chốt mà vẫn muốn xem kế hoạch đầy đủ

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(t)
  }, [])

  // Cấp trên (tuần, tháng, năm), quan sát hôm qua, chuỗi đỏ, Kaizen hôm nay
  useEffect(() => {
    let live = true
    ;(async () => {
      try {
        const ws = mondayOf(date)
        const [wp] = await findPeriods('week', ws, ws)
        const os = await objectivesOf([wp?.id].filter(Boolean) as string[])
        const t00 = today()
        const [ms, ys] = await Promise.all([loadLongSummary('month', date, t00, s), loadLongSummary('year', date, t00, s)])
        const evs = await eventsBetween(date, date)
        const wk = wp ? await listBy<KR>('key_results', 'period_id', wp.id) : []
        const wka = await loadKas(wk.map((k) => k.id))
        const wo = os.find((x) => x.period_id === wp?.id && !x.area)
        const wExec = execPercent(wk.map((k) => ({ pct: krPercent(k, wka.filter((a) => a.kr_id === k.id), s.weights_enabled), weight: k.weight })), s.weights_enabled)
        const up: Upper[] = [{ label: 'O tuần', title: wo?.title ?? '', pct: wo ? (oActualPercent(wo) ?? wExec) : null, go: () => go('week', date) }]
        if (!ms.objs.length) up.push({ label: 'O tháng', title: '', pct: null, note: 'Chưa lập OKR tháng', go: () => go('month', date) })
        for (const o of ms.objs) up.push({ label: `O ${AREA_NAME[o.o.area!]} · tháng`, title: o.o.title, pct: o.pct, note: o.status !== null ? `Tình trạng ${o.status}%` : undefined, color: statusColorN(o.status, s), go: () => go('month', date) })
        const ycv = ys.objs.find((o) => o.o.area === 'cv_tc')
        up.push({ label: 'O năm', title: ys.objs.map((x) => x.o.title).filter(Boolean).join(' · '), pct: ycv?.pct ?? null, note: ycv?.status != null ? `Tình trạng CV/TC ${ycv.status}%` : undefined, color: statusColorN(ycv?.status ?? null, s), go: () => go('year', date) })

        const [pp] = await findPeriods('day', addDays(date, -1), addDays(date, -1))
        const po = pp ? await listBy<Observation>('observations', 'period_id', pp.id) : []
        const pc = kaizenConfirm(addDays(date, -1), pp?.kaizen, s) !== 'none'

        const t0 = today()
        let st: { locked: boolean; day?: string } = { locked: false }
        let tk = true
        if (date >= t0) {
          const past = await findPeriods('day', addDays(t0, -45), t0)
          const pos = await objectivesOf(past.map((x) => x.id))
          const pk = await listIn<KR>('key_results', 'period_id', past.map((x) => x.id))
          const pa = await loadKas(pk.map((x) => x.id))
          const recs: DayRecord[] = past
            .filter((d) => d.start_date < t0)
            .map((d) => {
              const od = pos.find((x) => x.period_id === d.id && !x.area)
              const ks = pk.filter((k) => k.period_id === d.id)
              const ex = execPercent(ks.map((k) => ({ pct: krPercent(k, pa.filter((a) => a.kr_id === k.id), s.weights_enabled), weight: k.weight })), s.weights_enabled)
              return { date: d.start_date, hasO: !!od?.title.trim(), pct: dayScore(ex, od ? oActualPercent(od) : null), lessons: hasLessons(d.kaizen) }
            })
          st = redStreak(t0, recs, s)
          if (date > t0) tk = kaizenStarted(past.find((x) => x.start_date === t0)?.kaizen)
        }
        if (!live) return
        setUpper(up)
        setEvents(evs)
        setWeekKrs(wk)
        setWeekKas(wka)
        setPrevObs(po)
        setStreak(st)
        setTodayKaizenDone(tk)
        setPrevConfirmed(pc)
        if (!picked.current && !settled.current) setTabRaw(defaultTab(date, today(), new Date(), s, pc))
        settled.current = true
      } catch (e) {
        toast(errMsg(e))
      }
    })()
    return () => {
      live = false
    }
  }, [date, s, toast, go, sync])
  const kasSync = kas.reload
  useEffect(() => {
    if (sync) kasSync()
  }, [sync, kasSync])

  if (!p || !o) return <p className="note">Đang mở ngày…</p>

  const t0 = today()
  const prev = addDays(date, -1)
  const lock = effectiveLock(p, s, now)
  const editable = !lock.locked
  const canAdd = editable && !streak.locked
  const entries = [...mergeSchedule(series.rows, items.rows, date), ...eventEntries(events, date)].sort((a, b) => (a.time_from ?? '99').localeCompare(b.time_from ?? '99'))
  const krPcts = krs.rows.map((k) => krPercent(k, kas.rows.filter((a) => a.kr_id === k.id), s.weights_enabled))
  const exec = execPercent(krs.rows.map((k, i) => ({ pct: krPcts[i], weight: k.weight })), s.weights_enabled)
  const actual = oActualPercent(o)
  const check = lockCheck('day', o, krs.rows.map((k) => ({ ...k, kas: kas.rows.filter((a) => a.kr_id === k.id).length })), s)
  const load = scheduleLoad(entries, s.day_start, s.day_end)
  const carry = carryCandidates(prevObs, obs.rows)

  const sel = obs.rows.filter((x) => x.is_selected)
  const done = [
    p.no_fixed_schedule || entries.some((e) => e.title.trim()),
    obs.rows.some((x) => x.content.trim()),
    sel.length > 0,
    sel.some((x) => x.tham.trim() || x.san.trim() || x.si.trim()),
    !!o.title.trim(),
    krs.rows.length > 0,
    kas.rows.length > 0,
  ]
  const open = (i: number) => done.slice(0, i).every(Boolean) || done[i] || (i >= 4 && (!!o.title.trim() || krs.rows.length > 0))
  // Hôm nay đã chốt và có KR: chế độ Làm việc
  const canWork = mode === 'today' && date === t0 && !editable && krs.rows.length > 0
  const showMode = (f: boolean) => {
    setFull(f)
    window.scrollTo(0, 0)
  }
  const causes = sel.flatMap((x) => [x.tham, x.san, x.si].map((y) => y.trim()).filter(Boolean))
  const remind = remindTime(s.lock_time, s.remind_lead_min)
  const nowHM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

  const keep = async (x: Observation) => {
    await obs.add({ period_id: pid, category: x.category, content: x.content, consequence: x.consequence, tham: x.tham, san: x.san, si: x.si, cause_note: x.cause_note, carried_from: x.id, sort: obs.rows.length })
  }
  const close = async (x: Observation) => {
    try {
      await update('observations', x.id, { closed: true })
      setPrevObs((xs) => xs.map((y) => (y.id === x.id ? { ...y, closed: true } : y)))
    } catch (e) {
      toast(errMsg(e))
    }
  }

  return (
    <>
      <PeriodNav kind="day" start={date} onShift={(n) => setDate(addDays(date, n))} extra={
          <>
            <span className="period-tag">{mode === 'plan' ? 'Lập kế hoạch' : date === t0 ? 'Hôm nay' : ''}</span>
            {date === t0 && (
              <button className="btn" onClick={() => go('plan', addDays(t0, 1))}>
                Lập OKR ngày mai
              </button>
            )}
            {date > t0 && (
              <button className="btn" onClick={() => go('today', t0)}>
                ‹ Về hôm nay
              </button>
            )}
            <ExportButtons p={p} title={`OKR + Kaizen ngày ${fmtDM(date)}`} />
          </>
        }
      />

      <div className="tabs daytabs" role="tablist">
        {(
          [
            ['prev', `Kaizen ${fmtDMY(prev)}`, prevConfirmed ? '✓' : '!'],
            ['okr', `OKR ${fmtDMY(date)}`, editable ? '' : '🔒'],
            ['kaizen', `Kaizen ${fmtDMY(date)}`, kaizenConfirm(date, p.kaizen, s) !== 'none' ? '✓' : ''],
          ] as [DayTab, string, string][]
        ).map(([k, label, mark]) => (
          <span key={k} className="dtab">
            <button role="tab" aria-label={label + (mark === '✓' ? ', đã xác nhận' : mark === '!' ? ', chưa xác nhận' : mark ? ', đã chốt' : '')} aria-selected={tab === k} onClick={() => setTab(k)}>
              <span className="tk">{label.split(' ')[0]}</span>{' '}
              <span className="td">
                {label.split(' ')[1].slice(0, 5)}
                <span className="yr">{label.split(' ')[1].slice(5)}</span>
              </span>
              {mark && <i className={'mk ' + (mark === '!' ? 'warn' : '')}>{mark}</i>}
            </button>
            {tab !== k && (
              <button className="peek-btn" title="Xem nhanh, không rời tab đang làm" aria-label={`Xem nhanh ${label}`} aria-pressed={peek === k} onClick={() => setPeek(peek === k ? null : k)}>
                👁
              </button>
            )}
          </span>
        ))}
      </div>
      {peek && peek !== tab && (
        <DayPeek date={peek === 'prev' ? prev : date} kind={peek === 'okr' ? 'okr' : 'kaizen'} onClose={() => setPeek(null)} onOpen={() => setTab(peek)} />
      )}

      {streak.locked && (
        <div className="alert red">
          <b>Đã đỏ {s.red_streak} ngày liền.</b> Không thêm KR/KA mới cho đến khi viết Bài học cho ngày {fmtDM(streak.day!)}.{' '}
          <button className="btn" onClick={() => go('day', streak.day)}>
            Viết Kaizen ngày {fmtDM(streak.day!)}
          </button>
        </div>
      )}
      {date > t0 && !todayKaizenDone && (
        <div className="alert yellow">
          Chưa làm Kaizen hôm nay. Thứ tự đúng: Kaizen ngày {fmtDMY(t0)} trước, rồi lập OKR ngày {fmtDMY(date)}.{' '}
          <button className="btn" onClick={() => setTab('prev')}>
            Mở Kaizen {fmtDM(t0)}
          </button>
        </div>
      )}
      {date === t0 && !prevConfirmed && tab !== 'prev' && (
        <div className="alert yellow">
          Kaizen ngày {fmtDMY(prev)} chưa xác nhận.{' '}
          <button className="btn" onClick={() => setTab('prev')}>
            Mở Kaizen {fmtDM(prev)}
          </button>
        </div>
      )}
      {date === t0 && editable && nowHM < s.okr_lock_time.slice(0, 5) && (
        <div className="alert blue">
          <span>
            Chốt OKR ngày {fmtDMY(date)} trước <b>{s.okr_lock_time.slice(0, 5)}</b>
            {s.auto_lock ? ', sau giờ đó kế hoạch tự khoá' : ''}.
          </span>
        </div>
      )}
      {mode === 'today' && date === t0 && nowHM >= remind && kaizenConfirm(date, p.kaizen, s) === 'none' && (
        <div className="alert blue">
          Đã {remind}: còn ít hơn {s.remind_lead_min} phút đến giờ chốt Kaizen hôm nay ({s.lock_time.slice(0, 5)}). Làm và xác nhận Kaizen hôm nay, rồi lập OKR ngày mai (chốt trước {s.okr_lock_time.slice(0, 5)} sáng mai).{' '}
          {tab === 'okr' && (
            <button className="btn" onClick={() => setTab('kaizen')}>
              Mở Kaizen
            </button>
          )}
          <button className="btn" onClick={() => go('plan', addDays(t0, 1))}>
            Lập OKR ngày mai
          </button>
        </div>
      )}

      {tab === 'prev' ? (
        <DayKaizenPane key={prev} date={prev} />
      ) : tab === 'okr' && !krs.ready ? (
        <p className="note">Đang mở kế hoạch…</p>
      ) : tab === 'okr' && canWork && !full ? (
        <WorkPanel
          o={o}
          krs={krs.rows}
          kas={kas.rows}
          pcts={krPcts}
          score={dayScore(exec, actual)}
          entries={entries}
          nowHM={nowHM}
          onKa={(a) => kas.patch(a.id, { done: !a.done })}
          onEntry={(e) => toggleEntry(items, pid, date, e)}
          onFull={() => showMode(true)}
          onKaizen={() => setTab('kaizen')}
        />
      ) : tab === 'okr' ? (
        <div className="stack">
          {canWork && (
            <button className="btn wk-back" onClick={() => showMode(false)}>
              ‹ Về chế độ Làm việc
            </button>
          )}
          <UpperBand items={upper} />
          <FocusBand title={o.title} exec={exec} actual={actual} />
          <div className="lockbar">
            {editable ? (
              <span>
                Kế hoạch đang mở
                {s.auto_lock && lock.deadline && (
                  <>
                    , tự khoá lúc <b>{s.okr_lock_time.slice(0, 5)} ngày {fmtDMY(date)}</b>
                  </>
                )}
                .
              </span>
            ) : (
              <>
                <span>🔒 Kế hoạch đã chốt. Vẫn tick KA, Check lịch và viết Kaizen được.</span>
                {!showUnlock ? (
                  <button className="btn ghost" onClick={() => setShowUnlock(true)}>
                    Mở khoá để sửa
                  </button>
                ) : (
                  <span className="addrow">
                    <input autoFocus value={unlockReason} onChange={(e) => setUnlockReason(e.target.value)} placeholder="Vì sao phải sửa kế hoạch đã chốt?" aria-label="Lý do mở khoá" />
                    <button
                      className="btn"
                      disabled={!unlockReason.trim()}
                      onClick={async () => {
                        await patch({ unlocks: [...p.unlocks, { at: new Date().toISOString(), reason: unlockReason.trim() }] })
                        setUnlockReason('')
                        setShowUnlock(false)
                        setNow(new Date())
                      }}
                    >
                      Mở khoá
                    </button>
                  </span>
                )}
              </>
            )}
          </div>

          <Step n="1" title="1a. Quan sát · Lịch cố định & cam kết" hint="Làm trước: biết quỹ thời gian mới chọn được việc khả thi (chữ A)." open done={done[0]}>
            <Schedule date={date} periodId={pid} entries={entries} items={items} reloadSeries={series.reload} editable={editable} />
            <label className="li">
              <input type="checkbox" checked={p.no_fixed_schedule} disabled={!editable} onChange={() => patch({ no_fixed_schedule: !p.no_fixed_schedule })} />
              Ngày này không có lịch cố định
            </label>
          </Step>

          <Step n="2" title="1b. Quan sát · Vấn đề, nỗi đau, tồn đọng, cơ hội" hint="Mỗi ý trả lời: Nếu không làm thì sao?" open={open(1)} done={done[1]} lockedMsg="Ghi lịch cố định (hoặc tick 'không có lịch cố định') trước.">
            {editable && <CarryOver prev={carry} onKeep={keep} onClose={close} label="hôm qua" />}
            <Observe periodId={pid} obs={obs} editable={editable} />
          </Step>

          <Step n="3" title="2. Phân tích" hint="Tô đậm việc đủ điều kiện (nhân duyên) giải quyết ngay trong ngày." open={open(2)} done={done[2]} lockedMsg="Ghi ít nhất 1 quan sát ở bước 2 trước.">
            <Analyze obs={obs} editable={editable} />
          </Step>

          <Step n="4" title="3. Nguyên nhân lõi" hint="Với từng việc tô đậm: gốc rễ ở Tham, Sân hay Si?" open={open(3)} done={done[3]} lockedMsg="Tô đậm ít nhất 1 việc ở bước 3 trước.">
            <RootCauses obs={obs} editable={editable} />
          </Step>

          <Step n="5" title="Tiêu điểm (O)" hint="1 câu, có số đo, kiểm đủ 6 tiêu chí." open={open(4)} done={done[4]} lockedMsg="Tìm nguyên nhân ở bước 4 trước.">
            <ObjectiveBlock level="day" o={o} patch={patchO} editable={editable} causes={causes} krCount={krs.rows.length} load={load} weekKrs={weekKrs} weekKas={weekKas} />
          </Step>

          <Step n="6–7" title="KR và KA" hint="Để O hoàn thành cần những KR nào? Mỗi KR có danh sách KA riêng." open={open(5)} done={done[5] && done[6]} lockedMsg="Viết tiêu điểm O ở bước 5 trước.">
            <KrBlocks
              periodId={pid}
              objectiveId={o.id}
              krs={krs}
              kas={kas}
              pcts={krPcts}
              editable={editable}
              canAdd={canAdd}
              addBlockedMsg={streak.locked ? `Đang khoá thêm việc: viết Bài học cho ngày ${fmtDM(streak.day!)} trước.` : ''}
            />
            <AffDayWeek level="day" start={date} end={date} periodId={pid} objectiveId={o.id} krs={krs} kas={kas} editable={editable && canAdd} maxKr={s.day_max_kr} />
          </Step>

          <section className="lockpanel">
            {check.blockers.length > 0 && (
              <ul className="blockers">
                {check.blockers.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            )}
            {check.warnings.length > 0 && (
              <ul className="warnings">
                {check.warnings.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            )}
            {editable && (
              <div className="lock-a">
                {check.blockers.length === 0 ? (
                  <button className="btn primary" onClick={() => patch({ status: 'locked', locked_at: new Date().toISOString(), lock_reason: null })}>
                    Chốt kế hoạch
                  </button>
                ) : (
                  <span className="addrow">
                    <input value={lockReason} onChange={(e) => setLockReason(e.target.value)} placeholder="Chốt dù chưa đủ tiêu chí? Ghi lý do" aria-label="Lý do chốt khi chưa đủ tiêu chí" />
                    <button className="btn" disabled={!lockReason.trim()} onClick={() => patch({ status: 'locked', locked_at: new Date().toISOString(), lock_reason: lockReason.trim() })}>
                      Chốt bỏ qua
                    </button>
                  </span>
                )}
              </div>
            )}
            {!editable && p.lock_reason && <p className="note">Đã chốt khi chưa đủ tiêu chí. Lý do: {p.lock_reason}</p>}
          </section>
        </div>
      ) : date <= t0 ? (
        <div className="stack">
          <KaizenHero label={`Tiêu điểm ngày ${fmtDM(date)}`} o={o} krs={krs.rows} kas={kas.rows} pcts={krPcts} exec={exec} actual={actual} />
          <Kaizen
            level="day"
            p={p}
            save={patchKaizen}
            o={o}
            patchO={patchO}
            exec={exec}
            actual={actual}
            acts={acts}
            extraMeasure={<AffPulse level="day" start={date} end={date} />}
            prefill={() => [
              ...entries.filter((e) => e.title.trim()).map((e) => ({ time: e.time_from ?? '', did: e.title })),
              ...kas.rows.filter((a) => a.done).map((a) => ({ time: '', did: 'KA: ' + a.title })),
            ]}
          />
          <ConfirmBar date={date} k={p.kaizen ?? {}} save={patchKaizen} />
        </div>
      ) : (
        <p className="empty">Kaizen ngày {fmtDM(date)} mở vào cuối ngày đó.</p>
      )}
    </>
  )
}
