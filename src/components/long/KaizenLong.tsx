import type { ReactNode } from 'react'
import { fmtDM, mondayOf, today } from '../../lib/dates'
import { planBar, tally } from '../../lib/kzView'
import { AREA_NAME, type LongSum } from '../../lib/long'
import { fmtNum } from '../../lib/pace'
import type { KaizenData, KR, PlanChange } from '../../lib/types'
import { DecisionBar, StatTile } from '../KzNum'
import { Step, Txt } from '../ui'
import { CAUSES } from './ChangeDialog'
import { StatusPill } from './NumericKr'

const TYPE_VI: Record<PlanChange['type'], string> = { add: 'Thêm', raise: 'Nâng', method: 'Đổi cách làm', lower: 'Hạ', cut: 'Cắt', stop: 'Dừng', pause: 'Tạm dừng' }
const uid = () => Math.random().toString(36).slice(2, 10)

/** Kaizen số liệu 5 bước cho Tháng/Quý/Năm (§11). */
export function KaizenLong(props: {
  sum: LongSum
  k: KaizenData
  save: (k: Partial<KaizenData>) => void
  changes: PlanChange[]
  onAdjust: (kr: KR) => void
  onCancelChange: (c: PlanChange) => void
  adjustNote: string
  /** Khối số Affiliate, đặt ngay sau bảng số liệu. */
  affiliate?: ReactNode
}) {
  const { sum, k, save, changes, onAdjust, onCancelChange, adjustNote, affiliate } = props
  const rows = sum.objs.flatMap((o) => o.krs.map((x) => ({ ...x, area: o.o.area! })))
  const bad = rows.filter((r) => r.st.color === 'red' || r.st.color === 'yellow')
  const diag = k.diagnoses ?? {}
  const dec = k.decisions ?? {}
  const lessons = k.num_lessons ?? []
  const cnt = tally(rows.map((r) => r.st.color))
  const decided = rows.filter((r) => dec[r.kr.id]).length

  return (
    <div className="kaizen">
      <Step n="1" title="Số liệu" hint="Lấy tự động: kế hoạch cộng dồn, thực tế, chênh lệch, tình trạng của từng KR." open done={rows.length > 0}>
        {!rows.length && <p className="note">Kỳ này chưa có KR. Lập KR ở tab OKR trước.</p>}
        {rows.length > 0 && (
          <div className="stiles kz-four">
            <StatTile label="KR đỏ" value={cnt.red} unit={`/ ${rows.length}`} tone={cnt.red ? 'red' : 'none'} sub={cnt.red ? 'cần xử lý' : 'không có'} />
            <StatTile label="KR vàng" value={cnt.yellow} unit={`/ ${rows.length}`} tone={cnt.yellow ? 'yellow' : 'none'} sub={cnt.yellow ? 'gần đạt' : 'không có'} />
            <StatTile label="KR xanh" value={cnt.green} unit={`/ ${rows.length}`} tone={cnt.green ? 'green' : 'none'} sub={cnt.none ? `${cnt.none} KR chưa có số` : cnt.green ? 'đúng tiến độ' : 'không có'} />
            <StatTile label="Quyết định" value={decided} unit={`/ ${rows.length}`} tone={rows.length > 0 && decided === rows.length ? 'green' : 'none'} sub={decided === rows.length ? '✓ đủ' : `còn ${rows.length - decided}`} />
          </div>
        )}
        <div className="kzr-list">
          {rows.map(({ kr, st, area }) => {
            const b = planBar(kr, st)
            return (
              <div key={kr.id} className={'kzr ' + st.color}>
                <div className="kzr-t">
                  <small>{AREA_NAME[area as keyof typeof AREA_NAME]}</small>
                  <b>{kr.title}</b>
                </div>
                <div className="kzr-n">
                  <b>{st.actual === null ? '–' : fmtNum(st.actual)}</b>
                  <small>
                    / {kr.target == null ? '–' : fmtNum(kr.target)} {kr.unit}
                  </small>
                </div>
                <div className="kzr-b">
                  {b && (
                    <span className="kzr-bar">
                      <i style={{ width: b.fill + '%' }} />
                      <em style={{ left: b.mark + '%' }} />
                    </span>
                  )}
                  <small>
                    Kế hoạch đến nay {b ? fmtNum(b.planned) : '–'} · chênh lệch <b>{b?.gap == null ? '–' : (b.gap > 0 ? '+' : '') + fmtNum(b.gap)}</b>
                  </small>
                </div>
                <StatusPill v={st.status} color={st.color} />
              </div>
            )
          })}
        </div>
        {rows.length > 0 && <p className="note kzr-key"><i /> thực tế <em /> mốc kế hoạch đến hôm nay · TT = tình trạng</p>}
      </Step>

      {affiliate}

      <Step n="2" title="Chẩn đoán" hint="Mỗi KR vàng/đỏ chọn 1 nhóm và ghi số liệu chứng minh. (a) làm chưa đủ · (b) làm đủ mà ít kết quả · (c) có vào nhưng rời đi · (d) ngoài tầm kiểm soát." open done={bad.every((r) => diag[r.kr.id]?.evidence?.trim())}>
        {!bad.length && <p className="note">Không có KR vàng/đỏ.</p>}
        <div className="kz-2">
        {bad.map(({ kr, st }) => {
          const d = diag[kr.id]
          const lead = (kr.leading_ind ?? []).map((l) => {
            const vals = Object.values(l.actuals ?? {})
            const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null
            return `${l.name}: TB ${avg === null ? '–' : fmtNum(Math.round(avg))}/tuần so với ${l.per_week ?? '–'}`
          })
          return (
            <div key={kr.id} className="diag">
              <div className="diag-h">
                {kr.title} <StatusPill v={st.status} color={st.color} />
              </div>
              {lead.length > 0 && <p className="note">Dẫn trước: {lead.join(' · ')}</p>}
              <div className="causebar">
                {CAUSES.map((c) => (
                  <button key={c.id} className="chip" aria-pressed={d?.group === c.id} title={`${c.label}. ${c.sign}`} onClick={() => save({ diagnoses: { ...diag, [kr.id]: { group: c.id, evidence: d?.evidence ?? '' } } })}>
                    {c.label.split(':')[0]}
                  </button>
                ))}
              </div>
              <Txt
                value={d?.evidence}
                onSave={(v) => save({ diagnoses: { ...diag, [kr.id]: { group: d?.group ?? 'a', evidence: v } } })}
                placeholder={d ? CAUSES.find((c) => c.id === d.group)?.sign : 'Số liệu chứng minh'}
                label="Số liệu chứng minh"
              />
            </div>
          )
        })}
        </div>
      </Step>

      <Step n="3" title="Quyết định" hint="Mỗi KR chọn đúng 1: Giữ · Tăng nỗ lực · Cắt phạm vi · Đổi cách làm · Dừng." open done={rows.every((r) => dec[r.kr.id])}>
        {rows.map(({ kr, st }) => {
          const d = dec[kr.id]
          const group = diag[kr.id]?.group
          return (
            <div key={kr.id} className="decide">
              <div className="diag-h">
                {kr.title} <StatusPill v={st.status} color={st.color} />
              </div>
              <DecisionBar
                value={d?.decision}
                blocked={(v) => (group === 'a' && (v === 'cut' || v === 'stop') ? 'Nhóm (a) làm chưa đủ: không được hạ mục tiêu' : '')}
                onPick={(v) => save({ decisions: { ...dec, [kr.id]: { decision: v, reason: d?.reason ?? '', at: new Date().toISOString(), week: mondayOf(today()) } } })}
              />
              {d && <Txt value={d.reason} onSave={(v) => save({ decisions: { ...dec, [kr.id]: { ...d, reason: v } } })} placeholder="Vì sao quyết định vậy?" label="Lý do quyết định" />}
              {d && (d.decision === 'cut' || d.decision === 'stop' || d.decision === 'change') && (
                <button className="btn" onClick={() => onAdjust(kr)}>
                  Tạo điều chỉnh cho KR này
                </button>
              )}
            </div>
          )
        })}
      </Step>

      <Step n="4" title="Bài học" hint="Tối đa 3 câu, mỗi câu kèm 1 con số chứng minh." open done={lessons.some((l) => l.text.trim() && l.number.trim())}>
        {lessons.map((l) => (
          <div key={l.id} className="lead-r">
            <Txt className="strong" value={l.text} onSave={(v) => save({ num_lessons: lessons.map((x) => (x.id === l.id ? { ...x, text: v } : x)) })} placeholder="Bài học" label="Bài học" />
            <Txt className={l.number.trim() ? '' : 'need'} value={l.number} onSave={(v) => save({ num_lessons: lessons.map((x) => (x.id === l.id ? { ...x, number: v } : x)) })} placeholder="Con số chứng minh" label="Con số" />
            <button className="x" aria-label="Xoá bài học" onClick={() => save({ num_lessons: lessons.filter((x) => x.id !== l.id) })}>
              ×
            </button>
          </div>
        ))}
        {lessons.length < 3 && (
          <button className="add" onClick={() => save({ num_lessons: [...lessons, { id: uid(), text: '', number: '' }] })}>
            + Bài học ({lessons.length}/3)
          </button>
        )}
      </Step>

      <Step n="5" title="Điều chỉnh" hint={adjustNote} open done={changes.length > 0}>
        {rows.length > 0 && (
          <div className="seg3">
            <span className="fld-l">Chọn KR để điều chỉnh</span>
            {rows.map(({ kr }) => (
              <button key={kr.id} className="btn mini kz-adj" onClick={() => onAdjust(kr)}>
                {kr.title || 'KR'}
              </button>
            ))}
          </div>
        )}
        <div className="fld-l">Lịch sử phiên bản</div>
        {!changes.length && <p className="note">Chưa có điều chỉnh. Đang dùng bản gốc.</p>}
        <ul className="log">
          {changes.map((c) => {
            const kr = rows.find((r) => r.kr.id === c.kr_id)?.kr
            return (
              <li key={c.id} className={c.status}>
                <b>{TYPE_VI[c.type]}</b> {kr?.title ?? ''} · {fmtDM(c.created_at.slice(0, 10))} · {c.reason}
                {c.cause_group && ` · nhóm (${c.cause_group})`}
                {c.evidence && ` · ${c.evidence}`}
                {c.mentor && ` · mentor ${c.mentor}`}
                {c.status === 'pending' && (
                  <>
                    {' '}
                    · <em>chờ áp dụng {c.apply_at ? new Date(c.apply_at).toLocaleString('vi-VN') : ''}</em>{' '}
                    <button className="linkbtn" onClick={() => onCancelChange(c)}>
                      Huỷ đề xuất
                    </button>
                  </>
                )}
                {c.status === 'cancelled' && ' · đã huỷ'}
              </li>
            )
          })}
        </ul>
      </Step>
    </div>
  )
}
