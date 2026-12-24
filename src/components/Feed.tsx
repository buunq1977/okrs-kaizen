import { useEffect, useRef, useState } from 'react'
import { useApp } from '../lib/ctx'
import { errMsg, getFeed, saveFeed } from '../lib/db'
import { fmtDM, iso, today } from '../lib/dates'
import { diff, snapshot, toSeen, withNew, type FeedGroup, type FeedItem, type Mark, type Seen } from '../lib/feed'
import { loadNow } from '../lib/feedData'
import { focusOn } from '../lib/focus'
import { fmtNum } from '../lib/pace'

const SHOW = 3 // số O hiện sẵn, còn lại bấm "Xem thêm"
const MARK: Record<Mark, { cls: string; text: string }> = {
  reached: { cls: 'green', text: '★ Đạt đích' },
  green: { cls: 'green', text: '▲ Về đúng tiến độ' },
  red: { cls: 'red', text: '▼ Chuyển đỏ' },
}
const when = (at: string) => {
  const d = new Date(at)
  return `${fmtDM(iso(d))} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

type State = { need: boolean; at: string; groups: FeedGroup[]; cur: Seen }

/** Bản tin "Từ lần xem trước" (SPEC §14). `compact`: 1 dòng ở trang Hôm nay, bấm mới mở. */
export function Feed({ compact }: { compact: boolean }) {
  const { uid, settings: s, toast, go, sync } = useApp()
  const [st, setSt] = useState<State | null>(null)
  const [open, setOpen] = useState(false)
  const [all, setAll] = useState(false)
  const [saving, setSaving] = useState(false)
  const turn = useRef(0) // lần đọc cũ về muộn thì bỏ

  useEffect(() => {
    const t = turn
    const my = ++t.current
    ;(async () => {
      try {
        const row = await getFeed()
        if (row === 'missing') {
          if (my === turn.current) setSt({ need: true, at: '', groups: [], cur: toSeen(null) })
          return
        }
        const at = row?.seen_at ?? new Date().toISOString()
        let seen = toSeen(row?.seen)
        const now = await loadNow(today(), iso(new Date(at)), s)
        if (my !== turn.current) return
        // Lần đầu dùng: lấy số hiện tại làm mốc. Các lần sau: chỉ thêm mốc cho O, KR mới lập.
        const base = row ? withNew(now, seen) : snapshot(now, seen)
        if (base) {
          await saveFeed(uid, base, row ? undefined : at)
          seen = base
        }
        if (my === turn.current) setSt({ need: false, at, groups: diff(seen, now), cur: snapshot(now, seen) })
      } catch (e) {
        if (my === turn.current) toast(errMsg(e))
      }
    })()
    return () => {
      t.current++
    }
  }, [uid, s, sync, toast])

  if (!st) return null
  if (st.need)
    return compact ? null : (
      <p className="note">
        Bản tin "Từ lần xem trước" chưa bật: chạy <code>supabase/migrations/017_feed_state.sql</code> trong Supabase SQL Editor rồi mở lại app.
      </p>
    )
  const { groups, at } = st
  if (!groups.length) return compact ? null : <p className="note">Chưa có thay đổi nào từ {when(at)}.</p>

  const count = groups.reduce((n, g) => n + Math.max(1, g.items.length), 0)
  const shown = all ? groups : groups.slice(0, SHOW)
  const markSeen = async () => {
    setSaving(true)
    const t = new Date().toISOString()
    try {
      await saveFeed(uid, st.cur, t)
      turn.current++ // bỏ lần đọc đang chạy dở với mốc cũ
      setSt({ ...st, at: t, groups: [] })
      setOpen(false)
      setAll(false)
    } catch (e) {
      toast(errMsg(e))
    } finally {
      setSaving(false)
    }
  }
  const openItem = (g: FeedGroup, i?: FeedItem) => {
    go(g.o.screen, g.o.date)
    if (i) focusOn(`${i.type}-${i.id}`)
  }

  return (
    <section className={'sec feed' + (compact ? ' compact' : '')} aria-label="Từ lần xem trước">
      <div className="feed-h">
        {compact ? (
          <button className="feed-t" aria-expanded={open} onClick={() => setOpen(!open)}>
            <b>{count} thay đổi</b> <small>từ {when(at)}</small> <span aria-hidden>{open ? '▴' : '▾'}</span>
          </button>
        ) : (
          <h3>
            Từ lần xem trước <span className="hint">{when(at)}</span>
          </h3>
        )}
        <button className="btn" onClick={markSeen} disabled={saving} title="Lấy số hiện tại làm mốc cho lần sau">
          Đã xem
        </button>
      </div>
      {(!compact || open) && (
        <>
          {shown.map((g) => (
            <div key={g.o.id} className="feed-g">
              <button className="feed-o" onClick={() => openItem(g)}>
                <small>{g.o.label}</small>
                <span>{g.o.title || 'Chưa viết O'}</span>
                {g.pct && (
                  <b>
                    {g.pct.from}% → {g.pct.to}%
                  </b>
                )}
              </button>
              {g.items.length > 0 && (
                <ul>
                  {g.items.map((i) => (
                    <li key={i.id}>
                      <button onClick={() => openItem(g, i)}>
                        <Line i={i} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))}
          {groups.length > SHOW && (
            <button className="linkbtn" onClick={() => setAll(!all)}>
              {all ? 'Thu gọn' : `Xem thêm ${groups.length - SHOW} O`}
            </button>
          )}
        </>
      )}
    </section>
  )
}

function Line({ i }: { i: FeedItem }) {
  if (i.type === 'ka')
    return (
      <>
        <span className="feed-n">✓ KA tự tick: {i.title}</span>
        {i.target !== null && (
          <b>
            {i.count ?? '–'}/{fmtNum(i.target)}
          </b>
        )}
      </>
    )
  return (
    <>
      <span className="feed-n">{i.title}</span>
      <b>
        {i.from !== i.to && `${fmtNum(i.from)} → `}
        {fmtNum(i.to)}
        {i.target !== null && `/${fmtNum(i.target)}`} {i.unit}
      </b>
      {i.mark && <span className={'pill ' + MARK[i.mark].cls}>{MARK[i.mark].text}</span>}
      {i.source && i.from !== i.to && <small>nguồn: {i.source}</small>}
    </>
  )
}
