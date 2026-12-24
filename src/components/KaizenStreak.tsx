import { useEffect, useState } from 'react'
import { useApp } from '../lib/ctx'
import { errMsg, findPeriods } from '../lib/db'
import { addDays, today } from '../lib/dates'
import { kaizenConfirm, kaizenDeadline } from '../lib/okr'
import { kaizenStreak, type Streak } from '../lib/recap'

const LOOK_BACK = 120 // ngày

/** Chuỗi ngày xác nhận Kaizen đúng hạn. Bấm để mở trang Hôm nay. */
export function KaizenStreak() {
  const { settings: s, go, toast, sync } = useApp()
  const [k, setK] = useState<Streak | null>(null)
  const t0 = today()
  useEffect(() => {
    let live = true
    findPeriods('day', addDays(t0, -LOOK_BACK), t0)
      .then((ps) => {
        if (!live) return
        const days = ps.map((p) => ({ date: p.start_date, confirm: kaizenConfirm(p.start_date, p.kaizen, s) }))
        setK(kaizenStreak(days, t0, new Date() > kaizenDeadline(t0, s), s.rest_weekdays))
      })
      .catch((e) => toast(errMsg(e)))
    return () => {
      live = false
    }
  }, [t0, s, sync, toast])
  if (!k) return null
  return (
    <button className="kstreak" onClick={() => go('today', t0)} title="Đếm ngày Xác nhận Kaizen đúng hạn">
      <b>{k.current}</b>
      <span>
        ngày Kaizen liền
        <small>
          {k.todayOpen ? `Hôm nay: xác nhận trước ${s.lock_time.slice(0, 5)}` : k.current ? 'Hôm nay đã xong ✓' : 'Bắt đầu lại từ hôm nay'}
          {k.best > k.current && ` · dài nhất ${k.best}`}
        </small>
      </span>
    </button>
  )
}
