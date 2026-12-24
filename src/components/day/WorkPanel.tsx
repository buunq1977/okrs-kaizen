import { useState } from 'react'
import { useApp } from '../../lib/ctx'
import { splitByNow, type Entry } from '../../lib/schedule'
import type { KA, KR, Objective } from '../../lib/types'
import { KaizenStreak } from '../KaizenStreak'
import { Ring } from '../Ring'
import SrcLink from '../SrcLink'
import { PctPill } from '../ui'

/** Chế độ "Làm việc" (SPEC §14): OKR hôm nay đã chốt thì chỉ hiện O, KR + KA để tick và lịch sắp tới. */
export function WorkPanel(props: {
  o: Objective
  krs: KR[]
  kas: KA[]
  pcts: number[]
  score: number | null
  entries: Entry[]
  nowHM: string
  onKa: (a: KA) => void
  onEntry: (e: Entry) => void
  onFull: () => void
  onKaizen: () => void
}) {
  const { o, krs, kas, pcts, score, entries, nowHM, onKa, onEntry, onFull, onKaizen } = props
  const { settings: s } = useApp()
  const [showLate, setShowLate] = useState(false)
  const { next, late, untimed } = splitByNow(entries, nowHM)
  const left = kas.filter((a) => !a.done).length
  const done = kas.length > 0 && left === 0

  const row = (e: Entry, tag?: string) => (
    <li key={e.key}>
      <label>
        {e.readonly ? <i className="wk-ev" aria-hidden /> : <input type="checkbox" checked={e.done} onChange={() => onEntry(e)} />}
        {e.time_from && <time>{e.time_from.slice(0, 5)}</time>}
        <span>
          {e.title}
          {e.people && <small> với {e.people}</small>}
        </span>
        {tag && <em className="tag kz">{tag}</em>}
        {e.readonly && <em className="tag">Sự kiện</em>}
      </label>
    </li>
  )

  return (
    <div className="stack work">
      <section className="sec wk-top">
        <Ring pct={score} color={score !== null && score >= s.pass_pct ? 'green' : 'run'} size={84} />
        <div className="wk-o">
          <small>Tiêu điểm hôm nay</small>
          <b>{o.title || 'Chưa viết tiêu điểm'}</b>
          <span>{!kas.length ? 'Chưa có KA' : done ? `Đã xong cả ${kas.length} KA` : `Còn ${left}/${kas.length} KA`}</span>
        </div>
        <KaizenStreak />
      </section>

      {done && (
        <div className="alert green">
          Xong hết KA hôm nay. Ghi lại kết quả khi còn nhớ rõ.{' '}
          <button className="btn" onClick={onKaizen}>
            Viết Kaizen
          </button>
        </div>
      )}

      <div className="wk-cols">
        <section className="sec">
          <h3>KR và KA</h3>
          {krs.map((k, i) => (
            <div key={k.id} className="wk-kr">
              <div className="wk-krh">
                <b>KR{i + 1}</b> <span>{k.title || 'Chưa đặt tên'}</span> <PctPill pct={pcts[i]} />
              </div>
              <ul className="wk-list">
                {kas
                  .filter((a) => a.kr_id === k.id)
                  .map((a) => (
                    <li key={a.id} id={'ka-' + a.id} className={(a.done ? 'done' : '') + (a.aff_metric ? ' ka-src' : '')}>
                      <label>
                        <input type="checkbox" checked={a.done} onChange={() => onKa(a)} />
                        <span>{a.title}</span>
                        {a.aff_target != null && a.aff_metric && (
                          <em className="ka-n" title="Số đếm được / chỉ tiêu, tự cập nhật từ nguồn">
                            {a.aff_count ?? '–'} / {a.aff_target}
                          </em>
                        )}
                      </label>
                      {a.aff_metric && <SrcLink metric={a.aff_metric} short />}
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </section>

        <section className="sec">
          <h3>Lịch sắp tới</h3>
          {next.length > 0 ? (
            <ul className="wk-list">{next.slice(0, 5).map((e) => row(e, e.time_from!.slice(0, 5) <= nowHM ? 'Đang diễn ra' : undefined))}</ul>
          ) : (
            <p className="note">Không còn lịch nào từ giờ đến cuối ngày.</p>
          )}
          {next.length > 5 && <p className="note">Còn {next.length - 5} mục nữa trong ngày.</p>}
          {untimed.length > 0 && (
            <>
              <div className="fld-l">Chưa có giờ</div>
              <ul className="wk-list">{untimed.map((e) => row(e))}</ul>
            </>
          )}
          {late.length > 0 && (
            <>
              <button className="linkbtn" aria-expanded={showLate} onClick={() => setShowLate(!showLate)}>
                {late.length} mục đã qua giờ chưa tick {showLate ? '▴' : '▾'}
              </button>
              {showLate && <ul className="wk-list">{late.map((e) => row(e))}</ul>}
            </>
          )}
        </section>
      </div>

      <div className="lockbar">
        <span>🔒 Kế hoạch đã chốt. Quan sát, phân tích, nguyên nhân và nút mở khoá nằm trong kế hoạch đầy đủ.</span>
        <button className="btn" onClick={onFull}>
          Xem kế hoạch đầy đủ
        </button>
      </div>
    </div>
  )
}
