import { useState } from 'react'
import { bumpReject, rejectSum, type Tally } from '../../lib/affProjects'
import { MODEL3, MODEL3_NAME, type Model3 } from '../../lib/affSource'
import type { useRows } from '../../lib/ctx'
import { monthEnd, today } from '../../lib/dates'
import { monthOf } from '../../lib/affiliate'

/** Bộ đếm research +1 (dùng tới trước ngày tự đếm, xem ResearchToday), hôm nay + "Loại vì…". */
export default function SearchTally({ ts, labels }: { ts: ReturnType<typeof useRows<Tally>>; labels: string[] }) {
  const t0 = today()
  const [tm3, setTm3] = useState<Model3>('phys')
  const [lastRej, setLastRej] = useState<string | null>(null)
  const todayTally = ts.rows.find((x) => x.date === t0 && x.model === (tm3 as Tally['model']))
  // "Loại vì…": chạm 1 lần +1 cho nhãn; nhớ nhãn vừa chạm để hoàn tác
  const rejToday = todayTally?.reject_reasons ?? {}
  const rejMonth = Object.entries(rejectSum(ts.rows, monthOf(t0), monthEnd(t0))).sort((x, y) => y[1] - x[1])
  async function bumpRej(label: string, d: number) {
    const next = bumpReject(todayTally?.reject_reasons, label, d)
    if (todayTally) ts.patch(todayTally.id, { reject_reasons: next })
    else if (d > 0) await ts.add({ date: t0, kind: 'search', model: tm3, count: 0, reject_reasons: next })
    setLastRej(d > 0 ? label : null)
  }
  async function setSearch(n: number) {
    const v = Math.max(0, Math.round(n))
    if (todayTally) ts.patch(todayTally.id, { count: v })
    else if (v > 0) await ts.add({ date: t0, kind: 'search', model: tm3, count: v })
  }
  return (
    <>
      <div className="tally">
        <span className="tally-l">Research hôm nay</span>
        {MODEL3.map((m) => (
          <button key={m} className="chip" aria-pressed={tm3 === m} onClick={() => setTm3(m)}>
            {MODEL3_NAME[m]}
          </button>
        ))}
        <button className="btn" aria-label="Bớt 1" disabled={!todayTally?.count} onClick={() => setSearch((todayTally?.count ?? 0) - 1)}>
          −1
        </button>
        <input type="number" min={0} aria-label="Số dự án đã research hôm nay" value={todayTally?.count ?? 0} onChange={(e) => setSearch(Number(e.target.value))} />
        {[1, 5, 10].map((n) => (
          <button key={n} className="btn" onClick={() => setSearch((todayTally?.count ?? 0) + n)}>
            +{n}
          </button>
        ))}
      </div>
      <div className="tally rej">
        <span className="tally-l">Loại vì…</span>
        {labels.map((l) => (
          <button key={l} className="chip" onClick={() => bumpRej(l, 1)} title={`Chạm để +1: ${l}`}>
            {l}
            {rejToday[l] ? <b> · {rejToday[l]}</b> : null}
          </button>
        ))}
        {lastRej && (
          <button className="btn mini ghost" onClick={() => bumpRej(lastRej, -1)}>
            ↶ Hoàn tác
          </button>
        )}
      </div>
      {rejMonth.length > 0 && (
        <p className="note">
          Tháng này loại nhiều nhất: {rejMonth.slice(0, 3).map(([k, v]) => `${k} (${v})`).join(' · ')}. Lý do lặp lại nhiều thì siết bộ lọc ở bước research để đỡ tốn công.
        </p>
      )}
    </>
  )
}
