import { useSyncExternalStore } from 'react'

/* Vai trò của email đang kết nối Research (ws_users.role, SQL 18 của Workspace). Nhân viên: số tự đếm chỉ tính phần mình phụ trách,
   app ẩn mọi số tiền và Ads-Hub. Nhớ trong trình duyệt để lần mở sau không hiện thoáng qua màn của chủ. Quyền thật chặn ở database. */
export type SrcRole = 'owner' | 'staff'
const KEY = 'okr-ws-role'
const subs = new Set<() => void>()
let role: SrcRole | null = read()

function read(): SrcRole | null {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'owner' || v === 'staff' ? v : null
  } catch {
    return null
  }
}
/** null = chưa kết nối Research. */
export const srcRole = () => role
export function setSrcRole(r: SrcRole | null) {
  if (r === role) return
  role = r
  try {
    if (r) localStorage.setItem(KEY, r)
    else localStorage.removeItem(KEY)
  } catch {
    // trình duyệt chặn bộ nhớ: vẫn đúng trong lần mở này
  }
  subs.forEach((f) => f())
}
export const useSrcRole = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f)
      return () => subs.delete(f)
    },
    srcRole,
  )
export const useStaff = () => useSrcRole() === 'staff'
/** Tên nguồn của KR tự đếm: nhân viên không có Ads-Hub nên bỏ khỏi tên. */
export const sourceFor = (name: string) => (role === 'staff' ? name.replace(' + Ads-Hub', '') : name)
