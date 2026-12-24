import type { ReactNode } from 'react'
import { useApp } from '../lib/ctx'
import { colorOf } from '../lib/okr'
import { fmtNum } from '../lib/pace'
import { barPct, targetTone, type Tone } from '../lib/kzView'
import type { Decision, KA, KR, Objective } from '../lib/types'
import { StatusPill } from './long/NumericKr'
import { PctPill } from './ui'

const DECISIONS: [Decision['decision'], string][] = [
  ['keep', 'Giữ'],
  ['increase', 'Tăng nỗ lực'],
  ['cut', 'Cắt phạm vi'],
  ['change', 'Đổi cách làm'],
  ['stop', 'Dừng'],
]

/** Ô số lớn: nhãn, số, thanh tiến độ, dòng phụ. Màu chỉ ở thanh và dòng phụ; số giữ màu chữ. */
export function StatTile({ label, value, unit, sub, tone = 'none', bar, title }: { label: string; value: ReactNode; unit?: ReactNode; sub?: ReactNode; tone?: Tone | 'yellow'; bar?: number | null; title?: string }) {
  return (
    <div className={'stile ' + tone} title={title}>
      <span className="stile-l">{label}</span>
      <span className="stile-v">
        <b>{value}</b>
        {unit && <small>{unit}</small>}
      </span>
      {bar != null && (
        <span className="stile-bar">
          <i style={{ width: bar + '%' }} />
        </span>
      )}
      {sub && <span className="stile-s">{sub}</span>}
    </div>
  )
}

/** Ô số có chỉ tiêu: chưa đủ thì trung tính, hết kỳ mới đỏ (SPEC §14). */
export function TargetTile({ label, n, target, targetLabel, ended }: { label: string; n: number | null; target: number | null; targetLabel?: string; ended: boolean }) {
  const tone = targetTone(n, target, ended)
  const left = n !== null && target !== null ? Math.round((target - n) * 10) / 10 : null
  return (
    <StatTile
      label={label}
      value={n === null ? '–' : fmtNum(n)}
      unit={target !== null ? `/ ${targetLabel ?? fmtNum(target)}` : undefined}
      bar={barPct(n, target)}
      tone={tone}
      sub={left === null ? undefined : tone === 'green' ? '✓ đủ' : `${ended ? 'thiếu' : 'còn'} ${fmtNum(left)}`}
    />
  )
}

/** Đầu tab Kaizen Ngày/Tuần: tiêu điểm, % hoàn thành, số chính và từng KR (chỉ đọc, C19). */
export function KaizenHero({ label, o, krs, kas, pcts, exec, actual }: { label: string; o: Objective; krs: KR[]; kas: KA[]; pcts: number[]; exec: number | null; actual: number | null }) {
  const { settings } = useApp()
  const main = actual ?? exec
  const done = kas.filter((a) => a.done).length
  const oNum = o.o_target !== null && o.o_actual !== null
  return (
    <section className="kzh">
      <div className={'kzh-top ' + colorOf(main, settings)}>
        <div className="kzh-p">
          <b>{main === null ? '–' : main + '%'}</b>
          <small>Hoàn thành</small>
        </div>
        <div className="kzh-t">
          <small>{label}</small>
          <b>{o.title.trim() || 'Chưa đặt tiêu điểm'}</b>
        </div>
      </div>
      <div className="stiles kzh-s">
        <StatTile label="Thực thi" value={exec === null ? '–' : exec + '%'} sub="từ KR và KA" />
        <StatTile
          label="O thực tế"
          value={oNum ? fmtNum(o.o_actual!) : actual === null ? '–' : actual + '%'}
          unit={o.o_target !== null ? `/ ${fmtNum(o.o_target)}` : undefined}
          sub={actual === null ? 'chưa đo, nhập ở bước 1' : oNum ? `${o.o_metric} · ${actual}%` : 'tự đánh giá'}
        />
        <StatTile label="KA xong" value={done} unit={`/ ${kas.length}`} sub={!kas.length ? 'chưa có KA' : done === kas.length ? '✓ đủ' : `còn ${kas.length - done}`} />
      </div>
      {krs.length > 0 && (
        <details className="kzd">
          <summary>
            <span className="kzh-krs">
              {krs.map((k, i) => (
                <span key={k.id} className={'kzh-kr ' + colorOf(pcts[i], settings)}>
                  <span className="kzh-krt">
                    <b>KR{i + 1}</b> {k.title}
                  </span>
                  <PctPill pct={pcts[i]} />
                  <span className="stile-bar">
                    <i style={{ width: Math.min(100, pcts[i]) + '%' }} />
                  </span>
                </span>
              ))}
            </span>
            <span className="kzd-more">Xem {kas.length} KA đã lập</span>
          </summary>
          <div className="sum-krs">
            {krs.map((k, i) => (
              <div key={k.id} className="sum-kr">
                <b>KR{i + 1}</b>
                <ul>
                  {kas
                    .filter((a) => a.kr_id === k.id)
                    .map((a) => (
                      <li key={a.id} className={a.done ? 'done' : ''}>
                        {a.done ? '✓' : '○'} {a.title}
                        {a.aff_target != null && a.aff_count != null && ` (${a.aff_count}/${a.aff_target})`}
                      </li>
                    ))}
                </ul>
              </div>
            ))}
          </div>
        </details>
      )}
    </section>
  )
}

/** 5 nút quyết định trên một hàng. */
export function DecisionBar({ value, onPick, blocked }: { value?: Decision['decision']; onPick: (v: Decision['decision']) => void; blocked?: (v: Decision['decision']) => string }) {
  return (
    <div className="decbar" role="group" aria-label="Quyết định">
      {DECISIONS.map(([v, l]) => {
        const why = blocked?.(v) ?? ''
        return (
          <button key={v} type="button" aria-pressed={value === v} disabled={!!why} title={why} onClick={() => onPick(v)}>
            {l}
          </button>
        )
      })}
    </div>
  )
}

/** Luật kích hoạt (§11.3): gom mọi KR trễ vào một khối, mỗi KR một dòng. */
export function TriggerPanel({ items, scope, onPick }: { items: { kr: KR; st: { status: number | null; color: string } }[]; scope?: string; onPick: (krId: string, v: Decision['decision']) => void }) {
  const { settings: s } = useApp()
  if (!items.length) return null
  return (
    <section className="trig" role="alert">
      <p>
        <b>
          {items.length} KR{scope ? ' ' + scope : ''} trễ hơn {s.trigger_lag_pct}% trong {s.trigger_weeks} tuần liền.
        </b>{' '}
        Bắt buộc chọn quyết định ngay tuần này:
      </p>
      {items.map(({ kr, st }) => (
        <div key={kr.id} className="trig-r">
          <span className="trig-t">
            <b>{kr.title}</b> <StatusPill v={st.status} color={st.color} />
          </span>
          <DecisionBar onPick={(v) => onPick(kr.id, v)} />
        </div>
      ))}
    </section>
  )
}
