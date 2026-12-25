import { useCallback, useEffect, useRef, useState } from 'react'
import { loadAffData } from '../lib/affData'
import { SYNC_EVERY_MIN, SYNC_MIN_GAP_MIN } from '../lib/config'
import { useApp } from '../lib/ctx'
import { openIncomeTab } from '../lib/incomeTab'
import { useSrcRole } from '../lib/srcRole'

export interface Syncer {
  tick: number
  busy: boolean
  at: number | null
  warn: string[]
  run: () => void
}

/** Đọc lại số từ nguồn: khi mở app, khi quay lại app, và định kỳ khi app đang hiện. */
export function useSync(): Syncer {
  const [st, setSt] = useState<Omit<Syncer, 'run'>>({ tick: 0, busy: false, at: null, warn: [] })
  const last = useRef(0)
  const running = useRef(false)
  const read = useCallback(async (force: boolean) => {
    if (running.current) return
    running.current = true
    last.current = Date.now()
    setSt((x) => ({ ...x, busy: true }))
    try {
      const d = await loadAffData(force)
      setSt((x) => ({ tick: force ? x.tick + 1 : x.tick, busy: false, at: d.warn?.length ? x.at : (d.at ?? Date.now()), warn: d.warn ?? [] }))
    } catch {
      setSt((x) => ({ ...x, busy: false, warn: ['Chưa đọc được số mới. Kiểm tra mạng rồi bấm Làm mới.'] }))
    } finally {
      running.current = false
    }
  }, [])
  useEffect(() => {
    read(false)
    const back = () => {
      if (document.visibilityState === 'visible' && Date.now() - last.current >= SYNC_MIN_GAP_MIN * 60e3) read(true)
    }
    const t = window.setInterval(() => document.visibilityState === 'visible' && read(true), SYNC_EVERY_MIN * 60e3)
    document.addEventListener('visibilitychange', back)
    window.addEventListener('focus', back)
    return () => {
      window.clearInterval(t)
      document.removeEventListener('visibilitychange', back)
      window.removeEventListener('focus', back)
    }
  }, [read])
  const run = useCallback(() => void read(true), [read])
  return { ...st, run }
}

const hm = (t: number) => new Date(t).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })

/** Dòng "Cập nhật lúc…" + cảnh báo mất kết nối nguồn số. */
export function SyncBar({ s }: { s: Syncer }) {
  const { go } = useApp()
  const role = useSrcRole()
  return (
    <div className={'syncbar' + (s.warn.length ? ' bad' : '')} role="status">
      <span>{s.busy ? 'Đang đọc số mới…' : s.at ? `Cập nhật lúc ${hm(s.at)}` : 'Chưa đọc được đủ số'}</span>
      {role && <span title={role === 'staff' ? 'KR tự đếm chỉ tính đăng ký, link, lần test bạn phụ trách ở Workspace' : 'KR tự đếm tính của mọi người trong Workspace'}>{role === 'staff' ? 'Số của tôi' : 'Số cả nhóm'}</span>}
      <button className="linkbtn" onClick={s.run} disabled={s.busy}>
        Làm mới
      </button>
      {s.warn.length > 0 && (
        <span className="syncbar-w">
          ⚠ {s.warn.join(' ')}{' '}
          <button
            className="linkbtn"
            onClick={() => {
              openIncomeTab('sources')
              go('income')
            }}
          >
            Mở Kết nối nguồn số
          </button>
        </span>
      )}
    </div>
  )
}
