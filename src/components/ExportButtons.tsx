import { useEffect, useState } from 'react'
import { useApp } from '../lib/ctx'
import { errMsg } from '../lib/db'
import { exportPeriodXlsx } from '../lib/export'
import type { Period } from '../lib/types'

/** Xuất Excel và in / lưu PDF cho kỳ đang xem. */
export function ExportButtons({ p, title }: { p: Period | null; title: string }) {
  const { toast } = useApp()
  const [busy, setBusy] = useState(false)
  // Bản in / PDF phải đủ nội dung: mở mọi phần đang thu gọn, in xong trả lại như cũ
  useEffect(() => {
    let opened: HTMLDetailsElement[] = []
    const before = () => {
      opened = [...document.querySelectorAll<HTMLDetailsElement>('main details:not([open])')]
      opened.forEach((d) => (d.open = true))
    }
    const after = () => {
      opened.forEach((d) => (d.open = false))
      opened = []
    }
    window.addEventListener('beforeprint', before)
    window.addEventListener('afterprint', after)
    return () => {
      window.removeEventListener('beforeprint', before)
      window.removeEventListener('afterprint', after)
    }
  }, [])
  if (!p) return null
  return (
    <span className="export no-print">
      <button
        className="btn ghost"
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          try {
            await exportPeriodXlsx(p, title)
          } catch (e) {
            toast(errMsg(e))
          }
          setBusy(false)
        }}
      >
        ⤓ Excel
      </button>
      <button className="btn ghost" onClick={() => window.print()} title="Chọn 'Lưu dưới dạng PDF' trong hộp thoại in">
        ⎙ PDF
      </button>
    </span>
  )
}
