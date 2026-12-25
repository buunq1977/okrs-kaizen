import { useRef, useState } from 'react'
import { useApp } from '../lib/ctx'
import { errMsg, exportAll, restoreBackup } from '../lib/db'
import { download } from '../lib/download'
import { compareDump, defaultOwner, parseBackup, pickOwner, TABLE_LABEL, type BackupFile, type Dump } from '../lib/restore'

const CONFIRM = 'KHÔI PHỤC'
const when = (iso: string) => new Date(iso).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })

/** Khôi phục từ file JSON (SPEC §16.1): chọn file → so sánh → gõ xác nhận → tự tải bản hiện tại → thay toàn bộ. */
export default function RestoreBox() {
  const { settings, toast } = useApp()
  const uid = settings.user_id
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<BackupFile | null>(null)
  const [now, setNow] = useState<Dump | null>(null)
  const [owner, setOwner] = useState<string | null>(null)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')
  const [done, setDone] = useState('')

  function reset() {
    setFile(null)
    setNow(null)
    setOwner(null)
    setTyped('')
    setErr('')
  }
  async function choose(f: File) {
    reset()
    setBusy('Đang đọc file…')
    try {
      const b = parseBackup(await f.text())
      setNow((await exportAll()) as unknown as Dump)
      setOwner(defaultOwner(b.owners, uid))
      setFile(b)
    } catch (e) {
      setErr(errMsg(e))
    } finally {
      setBusy('')
    }
  }
  async function run() {
    if (!file || !owner) return
    setErr('')
    setBusy('Đang khôi phục, đừng đóng app…')
    try {
      const before = await exportAll()
      download(`okrs-kaizen-truoc-khoi-phuc-${new Date().toISOString().slice(0, 19).replace(/[T:]/g, '-')}.json`, JSON.stringify(before, null, 2), 'application/json')
      const want = pickOwner(file.dump, owner)
      await restoreBackup(want)
      const after = await exportAll().catch(() => null)
      if (!after) {
        setDone('Đã khôi phục, nhưng chưa đọc lại được để đối chiếu.')
        return reset()
      }
      const diff = compareDump(after as unknown as Dump, want)
      const off = diff.filter((r) => r.now !== r.file)
      setDone(
        off.length
          ? `Đã khôi phục, nhưng số dòng lệch ở: ${off.map((r) => `${TABLE_LABEL[r.table]} (${r.now}/${r.file})`).join(', ')}.`
          : `Đã khôi phục ${diff.reduce((n, r) => n + r.file, 0)} dòng, đọc lại khớp với file.`,
      )
      reset()
    } catch (e) {
      const m = errMsg(e)
      // Mất mạng giữa chừng: không biết database đã thay xong hay đã huỷ
      setErr(/fetch|network/i.test(m) ? 'Mất kết nối giữa chừng. Tải lại app để xem dữ liệu đã đổi chưa; bản trước khi thay nằm trong thư mục tải về.' : m)
      toast('Chưa khôi phục được')
    } finally {
      setBusy('')
    }
  }

  if (done)
    return (
      <div className="restore">
        <p className="note">{done}</p>
        <button className="btn primary" onClick={() => window.location.reload()}>Tải lại app</button>
      </div>
    )

  const rows = file && now && owner ? compareDump(now, pickOwner(file.dump, owner)) : []
  return (
    <div className="restore">
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (f) void choose(f)
        }}
      />
      {!file && (
        <button className="btn" disabled={!!busy} onClick={() => input.current?.click()}>Khôi phục từ file (JSON)</button>
      )}
      {file && (
        <>
          <p className="note">
            Bản sao lưu lúc <b>{when(file.exportedAt)}</b>. Khôi phục sẽ <b>thay toàn bộ</b> dữ liệu đang có, gồm cả kỳ đã khoá và cài đặt. Những gì nhập sau thời điểm này sẽ mất.
          </p>
          {!file.owners.some((o) => o.id === uid) && (
            <label className="fld">
              <span>File này của tài khoản khác. Chọn dữ liệu để đưa vào tài khoản đang đăng nhập:</span>
              <select value={owner ?? ''} disabled={!!busy} onChange={(e) => setOwner(e.target.value || null)}>
                <option value="">Chọn…</option>
                {file.owners.map((o, i) => (
                  <option key={o.id} value={o.id}>{`Tài khoản ${i + 1}: ${o.rows} dòng`}</option>
                ))}
              </select>
            </label>
          )}
          {owner && (
            <>
              <table className="restore-t">
                <thead>
                  <tr><th>Dữ liệu</th><th>Đang có</th><th>Trong file</th></tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.table} className={r.now === r.file ? '' : 'diff'}>
                      <td>{TABLE_LABEL[r.table]}</td><td>{r.now}</td><td>{file.missing.includes(r.table) ? 'không có' : r.file}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="note">App sẽ tự tải bản hiện tại về máy trước khi thay. Gõ <b>{CONFIRM}</b> để xác nhận:</p>
              <div className="fld">
                <input aria-label={`Gõ ${CONFIRM} để xác nhận`} value={typed} disabled={!!busy} autoComplete="off" onChange={(e) => setTyped(e.target.value)} />
              </div>
            </>
          )}
          <div className="restore-b">
            <button className="btn danger" disabled={!!busy || !owner || typed.normalize('NFC').trim().toUpperCase() !== CONFIRM} onClick={() => void run()}>
              Thay toàn bộ dữ liệu
            </button>
            <button className="btn ghost" disabled={!!busy} onClick={reset}>Huỷ</button>
          </div>
        </>
      )}
      {busy && <p className="note">{busy}</p>}
      {err && <p className="note err">{err}</p>}
    </div>
  )
}
