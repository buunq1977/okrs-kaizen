import { useEffect, useRef } from 'react'
import { WORKSPACE_URL } from './config'
import { supabase } from './supabase'

/* Sổ ghi chú nổi: dùng chung file js/note-pad.js của Workspace (sửa ở đó), ghi vào bảng notes bằng phiên đang đăng nhập.
   Workspace lỗi thì chỉ mất nút này, trang Ghi chú vẫn chạy. */
type Pad = { sync: () => void; close: () => void; remove: () => void }
type PadOpts = { client: unknown; okrUrl: string; mount: HTMLElement; cls: string; dark: boolean; page: () => boolean; onOkr: () => void }
declare global {
  interface Window {
    NotePad?: (o: PadOpts) => Pad
  }
}

let loading: Promise<void> | null = null
const loadFile = () =>
  (loading ??= new Promise<void>((ok, fail) => {
    const s = document.createElement('script')
    s.src = WORKSPACE_URL.replace(/\/+$/, '') + '/js/note-pad.js?v=2'
    s.onload = () => ok()
    s.onerror = () => {
      loading = null
      s.remove()
      fail(new Error('note-pad'))
    }
    document.head.append(s)
  }))

/** Bấm Đăng xuất: xoá chữ đang gõ dở trong sổ khỏi máy này. */
export const clearPadDraft = () => {
  try {
    localStorage.removeItem('note-pad-draft')
  } catch {
    /* trình duyệt chặn lưu trữ thì không có gì để xoá */
  }
}

/** Gắn nút vào thẻ nhận ref. show = false (trang Ghi chú) thì ẩn nút và đóng cửa sổ. */
export function useNotePad(uid: string, show: boolean, onOkr: () => void) {
  const mount = useRef<HTMLSpanElement>(null)
  const pad = useRef<Pad | null>(null)
  const live = useRef({ show, onOkr })
  useEffect(() => {
    live.current = { show, onOkr }
    if (!show) pad.current?.close()
    pad.current?.sync()
  })
  useEffect(() => {
    let gone = false
    loadFile()
      .then(() => {
        if (gone || !mount.current || !window.NotePad) return
        pad.current = window.NotePad({
          client: supabase,
          okrUrl: window.location.origin + import.meta.env.BASE_URL,
          mount: mount.current,
          cls: 'acct-b',
          dark: true,
          page: () => live.current.show,
          onOkr: () => live.current.onOkr(),
        })
      })
      .catch(() => {})
    return () => {
      gone = true
      pad.current?.remove()
      pad.current = null
    }
  }, [uid])
  return mount
}
