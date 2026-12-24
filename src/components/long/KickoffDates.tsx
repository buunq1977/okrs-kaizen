import { useState } from 'react'
import { useApp } from '../../lib/ctx'
import { addDays, fmtDMY, today } from '../../lib/dates'
import { errMsg, insert, saveSettings, update } from '../../lib/db'
import { kickoffKrPatches, kickoffSpan } from '../../lib/kickoff'
import type { KR, Period } from '../../lib/types'

/** Đổi ngày bắt đầu Kỳ khởi động và ngày bắt đầu Năm 1 (§8.2). */
export default function KickoffDates({ p, end, krs, locked, onSaved }: { p: Period; end: string; krs: KR[]; locked: boolean; onSaved: (p: Period) => void }) {
  const { settings, setSettings, toast } = useApp()
  const [start, setStart] = useState(p.start_date)
  const [year1, setYear1] = useState(addDays(end, 1))
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const { span, days, error } = kickoffSpan(start, year1)
  const same = !!span && span.start === p.start_date && span.end === end && settings.vision_start === year1
  const patches = span ? kickoffKrPatches(krs, { start: p.start_date, end }, span, locked) : []

  const save = async () => {
    if (!span) return
    setBusy(true)
    try {
      for (const x of patches) {
        await update('key_results', x.id, x.after)
        if (locked) await insert('plan_changes', { kr_id: x.id, period_id: p.id, type: 'method', before: x.before, after: x.after, reason: 'Đổi thời gian kỳ khởi động: ' + reason.trim(), status: 'applied', applied_at: new Date().toISOString() })
      }
      if (settings.vision_start !== year1) setSettings(await saveSettings({ ...settings, vision_start: year1 }))
      const dates = { start_date: span.start, end_date: span.end }
      await update('periods', p.id, dates)
      toast(`Kỳ khởi động: ${fmtDMY(span.start)} – ${fmtDMY(span.end)}`)
      onSaved({ ...p, ...dates })
    } catch (e) {
      toast(errMsg(e))
      setBusy(false)
    }
  }

  return (
    <details className="kick-dates">
      <summary>Đổi thời gian</summary>
      <div className="kick-f">
        <label className="fld">
          <span>Kỳ khởi động bắt đầu</span>
          <input type="date" value={start} onChange={(e) => setStart(e.target.value)} />
        </label>
        <label className="fld">
          <span>Năm 1 bắt đầu</span>
          <input type="date" value={year1} onChange={(e) => setYear1(e.target.value)} />
        </label>
        {start !== today() && (
          <button className="btn" onClick={() => setStart(today())}>
            Bắt đầu từ hôm nay
          </button>
        )}
      </div>
      {error && <p className="flag">{error}</p>}
      {span && !same && (
        <ul className="note">
          <li>
            Kỳ khởi động: <b>{fmtDMY(span.start)} – {fmtDMY(span.end)}</b> ({days} ngày). Năm 1 bắt đầu <b>{fmtDMY(year1)}</b>.
          </li>
          {krs.length > 0 && <li>{patches.length ? `${patches.length} KR đổi hạn hoặc mốc kế hoạch theo kỳ mới.` : 'Hạn và mốc kế hoạch của KR giữ nguyên.'} Đích giữ nguyên, anh xem lại cho vừa {days} ngày.</li>}
          {span.start !== p.start_date && <li>KR tự đếm sẽ đếm từ {fmtDMY(span.start)}. Số ghi tay trước ngày đó vẫn được tính.</li>}
        </ul>
      )}
      {locked && !same && <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Lý do đổi (kế hoạch đã chốt)" aria-label="Lý do đổi thời gian" />}
      <button className="btn primary" disabled={!span || same || busy || (locked && !reason.trim())} onClick={save}>
        {busy ? 'Đang lưu…' : 'Lưu thời gian'}
      </button>
    </details>
  )
}
