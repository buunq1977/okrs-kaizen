import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { CATS } from '../components/day/Observe'
import { useApp, useRows } from '../lib/ctx'
import { today } from '../lib/dates'
import { errMsg, getPeriod, insert, listBy, listNotes } from '../lib/db'
import { fmtStamp, LEVELS, nextStart, oneLine, splitNotes, targetName } from '../lib/notes'
import { effectiveLock } from '../lib/okr'
import type { Note, NoteLevel, NoteTarget, ObsCategory, Observation } from '../lib/types'

/** Chữ đang gõ dở: giữ lại khi chuyển sang tab khác rồi quay về. */
const draft = { uid: '', text: '', level: 1 as NoteLevel }

/** Ô chữ tự cao theo nội dung. */
function useAutoHeight(v: string) {
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const fit = () => {
      el.style.height = 'auto'
      el.style.height = el.scrollHeight + 2 + 'px'
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [v])
  return ref
}

export default function Notes() {
  const { uid } = useApp()
  const notes = useRows<Note>('notes', uid, listNotes)
  const [active, setActive] = useState('')
  const listRef = useRef<HTMLDivElement>(null)
  const { open, done } = splitNotes(notes.rows)

  // Chạm vào ghi chú thì hiện ngày giờ và nút; chạm ra ngoài thì ẩn
  useEffect(() => {
    const down = (e: PointerEvent) => {
      if (!listRef.current?.contains(e.target as Node)) setActive('')
    }
    document.addEventListener('pointerdown', down)
    return () => document.removeEventListener('pointerdown', down)
  }, [])

  const card = (n: Note) => (
    <NoteCard key={n.id} n={n} on={active === n.id} onActive={() => setActive(n.id)} patch={(p) => notes.patch(n.id, p)} del={() => notes.del(n.id)} />
  )
  return (
    <div className="notes">
      <QuickAdd uid={uid} add={(content, level) => notes.add({ content, level })} />
      <div ref={listRef} className="note-list">
        {!notes.ready ? (
          <p className="note">Đang mở ghi chú…</p>
        ) : (
          <>
            {open.map(card)}
            {!open.length && <p className="empty">Chưa có ghi chú nào cần xử lý.</p>}
            {done.length > 0 && (
              <details className="note-done">
                <summary>Đã xử lý ({done.length})</summary>
                <div className="note-list">{done.map(card)}</div>
              </details>
            )}
          </>
        )}
      </div>
    </div>
  )
}

function QuickAdd({ uid, add }: { uid: string; add: (content: string, level: NoteLevel) => Promise<Note | null> }) {
  if (draft.uid !== uid) Object.assign(draft, { uid, text: '', level: 1 })
  const [text, setText] = useState(draft.text)
  const [level, setLevel] = useState<NoteLevel>(draft.level)
  const [busy, setBusy] = useState(false)
  const ref = useAutoHeight(text)
  // Bàn phím điện thoại không có Shift + Enter: Enter xuống dòng, lưu bằng nút
  const [touch] = useState(() => window.matchMedia('(pointer: coarse)').matches)
  const put = (t: string) => {
    draft.text = t
    setText(t)
  }
  const pick = (l: NoteLevel) => {
    draft.level = l
    setLevel(l)
    ref.current?.focus()
  }
  async function save() {
    if (busy || !text.trim()) return
    setBusy(true)
    const r = await add(text.trim(), level)
    setBusy(false)
    if (!r) return // lưu lỗi: giữ nguyên chữ để bấm lại
    put('')
    pick(1)
  }
  return (
    <section className={'nq l' + level}>
      <textarea
        ref={ref}
        autoFocus
        rows={3}
        value={text}
        readOnly={busy}
        onChange={(e) => put(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== 'Enter' || e.shiftKey || touch || e.nativeEvent.isComposing) return
          e.preventDefault()
          save()
        }}
        placeholder={touch ? 'Ghi nhanh…' : 'Ghi nhanh… Enter để lưu, Shift + Enter để xuống dòng'}
        aria-label="Ghi chú mới"
      />
      <div className="nq-b">
        <LevelPick value={level} onPick={pick} />
        <button className="btn primary" disabled={busy || !text.trim()} onClick={save}>
          {busy ? 'Đang lưu…' : 'Lưu'}
        </button>
      </div>
    </section>
  )
}

function LevelPick({ value, onPick }: { value: NoteLevel; onPick: (l: NoteLevel) => void }) {
  return (
    <div className="nlv" role="group" aria-label="Mức độ">
      {LEVELS.map((l) => (
        <button key={l.id} type="button" className={'l' + l.id} aria-pressed={value === l.id} onClick={() => onPick(l.id)}>
          {l.label}
        </button>
      ))}
    </div>
  )
}

function NoteCard({ n, on, onActive, patch, del }: { n: Note; on: boolean; onActive: () => void; patch: (p: Partial<Note>) => Promise<void>; del: () => Promise<void> }) {
  const [v, setV] = useState(n.content)
  const [sending, setSending] = useState(false)
  const [asking, setAsking] = useState(false)
  const ref = useAutoHeight(v)
  const now = () => new Date().toISOString()
  const isDone = !!n.done_at
  return (
    <article className={`ncard l${n.level}${on ? ' on' : ''}${isDone ? ' done' : ''}`} onFocus={onActive} onClick={onActive}>
      <textarea
        ref={ref}
        rows={1}
        value={v}
        readOnly={isDone}
        aria-label={`Ghi chú mức ${LEVELS[n.level - 1].label}`}
        onChange={(e) => setV(e.target.value)}
        onBlur={() => {
          const t = v.trim()
          setV(t || n.content) // xoá trắng thì trả lại chữ cũ; muốn bỏ hẳn thì bấm Xoá
          if (t && t !== n.content) patch({ content: t, edited_at: now() })
        }}
      />
      <div className="nmeta">
        <span className="ntime">
          Nhập {fmtStamp(n.created_at)}
          {n.edited_at && <> · Sửa {fmtStamp(n.edited_at)}</>}
          {n.sent_kind && n.sent_start && <> · Đã đưa vào OKR {targetName(n.sent_kind, n.sent_start)}</>}
        </span>
        {asking ? (
          <span className="nacts">
            Xoá hẳn ghi chú này?
            <button className="btn danger" onClick={del}>
              Xoá
            </button>
            <button className="btn" onClick={() => setAsking(false)}>
              Không
            </button>
          </span>
        ) : (
          <span className="nacts">
            {!isDone && <LevelPick value={n.level} onPick={(level) => level !== n.level && patch({ level, edited_at: now() })} />}
            {!isDone && (
              <button className="btn" aria-expanded={sending} onClick={() => setSending((x) => !x)}>
                Đưa vào OKR
              </button>
            )}
            <button className="btn" onClick={() => patch(isDone ? { done_at: null, sent_kind: null, sent_start: null } : { done_at: now() })}>
              {isDone ? 'Mở lại' : 'Xong'}
            </button>
            <button className="btn ghost" onClick={() => setAsking(true)}>
              Xoá
            </button>
          </span>
        )}
      </div>
      {sending && !isDone && <SendRow text={v} onClose={() => setSending(false)} onSent={(kind, start) => patch({ done_at: now(), sent_kind: kind, sent_start: start })} />}
    </article>
  )
}

const KINDS: { id: NoteTarget; label: string }[] = [
  { id: 'day', label: 'Ngày mai' },
  { id: 'week', label: 'Tuần sau' },
  { id: 'month', label: 'Tháng sau' },
  { id: 'quarter', label: 'Quý sau' },
]

/** Đưa ghi chú vào bước Quan sát của kỳ tới, không tạo thẳng KR (SPEC §14). */
function SendRow({ text, onClose, onSent }: { text: string; onClose: () => void; onSent: (kind: NoteTarget, start: string) => Promise<void> }) {
  const { uid, settings, toast } = useApp()
  const [kind, setKind] = useState<NoteTarget>('week')
  const [cat, setCat] = useState<ObsCategory>('work_finance')
  const [busy, setBusy] = useState(false)
  const start = nextStart(kind, today())
  async function run() {
    if (busy || !text.trim()) return
    setBusy(true)
    try {
      const p = await getPeriod(uid, kind, start)
      if (effectiveLock(p, settings, new Date()).locked) throw new Error(`OKR ${targetName(kind, start)} đã chốt. Mở khoá kỳ đó rồi đưa vào.`)
      const obs = await listBy<Observation>('observations', 'period_id', p.id)
      await insert('observations', { period_id: p.id, category: cat, content: oneLine(text), sort: obs.length })
      toast(`Đã đưa vào bước Quan sát của OKR ${targetName(kind, start)}.`)
      await onSent(kind, start)
    } catch (e) {
      toast(errMsg(e))
      setBusy(false)
    }
  }
  return (
    <div className="nsend">
      <select value={kind} onChange={(e) => setKind(e.target.value as NoteTarget)} aria-label="Kỳ nhận">
        {KINDS.map((k) => (
          <option key={k.id} value={k.id}>
            {k.label} ({targetName(k.id, nextStart(k.id, today()))})
          </option>
        ))}
      </select>
      <select value={cat} onChange={(e) => setCat(e.target.value as ObsCategory)} aria-label="Mảng">
        {CATS.map((c) => (
          <option key={c.id} value={c.id}>
            {c.label}
          </option>
        ))}
      </select>
      <button className="btn primary" disabled={busy} onClick={run}>
        {busy ? 'Đang đưa…' : 'Đưa vào Quan sát'}
      </button>
      <button className="btn ghost" onClick={onClose}>
        Huỷ
      </button>
    </div>
  )
}
