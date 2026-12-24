import { useState, type KeyboardEvent, type PointerEvent } from 'react'
import { addDays, daysBetween, fmtDM, today } from '../../lib/dates'
import { krKind } from '../../lib/krKind'
import { fmtRoas } from '../../lib/affLink'
import { fmtNum } from '../../lib/pace'
import { trendAt, trendOf } from '../../lib/trend'
import type { KR } from '../../lib/types'

/** Đường xu hướng 1 KR: thực tế cộng dồn (liền) so với kế hoạch (đứt). Rê chuột, chạm hoặc phím ← → để xem số từng ngày. */
export function Trend({ kr, entries, start, end }: { kr: KR; entries: { date: string; value: number }[]; start: string; end: string }) {
  const [at, setAt] = useState<number | null>(null)
  const tr = trendOf(kr, entries, start, end, today())
  if (!tr) return null
  const type = krKind(kr)
  const num = type === 'ratio' ? fmtRoas : fmtNum
  const planName = type === 'cap' ? 'Trần chi' : type === 'ratio' ? 'Đích' : 'Kế hoạch'
  const x = (d: string) => (Math.max(0, Math.min(tr.days, daysBetween(start, d))) / tr.days) * 100
  const y = (v: number) => 100 - ((v - tr.min) / (tr.max - tr.min || 1)) * 100
  // Bậc thang: số giữ nguyên cho tới lần ghi kế tiếp
  const act = tr.actual.map((p, i) => (i ? `H${x(p.date)}V${y(p.value)}` : `M${x(p.date)} ${y(p.value)}`)).join('')
  const plan = tr.plan.map((p, i) => `${i ? 'L' : 'M'}${x(p.date)} ${y(p.value)}`).join('')
  const last = tr.actual[tr.actual.length - 1]
  const day = at === null ? null : addDays(start, at)
  const v = day ? trendAt(tr, kr, day) : null
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    setAt(Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * tr.days))
  }
  const key = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowLeft' ? -1 : e.key === 'ArrowRight' ? 1 : 0
    if (!step) return
    e.preventDefault()
    setAt(Math.max(0, Math.min(tr.days, (at ?? daysBetween(start, tr.upTo)) + step)))
  }
  return (
    <figure className="trend">
      <figcaption>
        <span className="tk">Thực tế</span>
        <span className="tk tk-plan">{planName}</span>
        <span className="trend-v" aria-live="polite">
          {day && v && (
            <>
              {fmtDM(day)}: <b>{v.actual === null ? '–' : num(v.actual)}</b> · {planName.toLowerCase()} {num(v.plan)} {kr.unit}
            </>
          )}
        </span>
      </figcaption>
      <div className="trend-b">
        <div className="trend-y" aria-hidden>
          <span>{num(tr.max)}</span>
          <span>{num(tr.min)}</span>
        </div>
        <div
          className="trend-p"
          role="img"
          tabIndex={0}
          aria-label={`Xu hướng ${kr.title}: ${num(last.value)} ${kr.unit} tính đến ${fmtDM(last.date)}, đích ${num(kr.target!)}`}
          onPointerMove={move}
          onPointerDown={move}
          onPointerLeave={() => setAt(null)}
          onBlur={() => setAt(null)}
          onKeyDown={key}
        >
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            <path className="g" d="M0 0H100M0 100H100" />
            <path className="t-plan" d={plan} />
            <path className="t-act" d={act} />
          </svg>
          {day && <i className="cross" style={{ left: x(day) + '%' }} />}
          <i className="dot" style={v && v.actual !== null && day ? { left: x(day) + '%', top: y(v.actual) + '%' } : { left: x(last.date) + '%', top: y(last.value) + '%' }} />
        </div>
      </div>
      <div className="trend-x" aria-hidden>
        <span>{fmtDM(start)}</span>
        <span>{fmtDM(end)}</span>
      </div>
    </figure>
  )
}
