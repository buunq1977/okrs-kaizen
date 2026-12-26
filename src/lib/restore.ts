/** Khôi phục từ bản sao lưu (SPEC §16.1): đọc file, tách đúng tài khoản, so với dữ liệu đang có. */

/** Mọi bảng trong bản xuất. Phải khớp với `backup-template/backup.mjs` và `v_tables` trong migration 022 (có test). */
export const BACKUP_TABLES = [
  'visions', 'goals', 'metrics', 'vision_items', 'periods', 'objectives', 'schedule_series', 'income_models', 'key_results', 'key_actions',
  'kr_actuals', 'plan_changes', 'events', 'schedule_items', 'observations', 'next_actions', 'validations', 'settings',
  'aff_config', 'aff_months', 'aff_projects', 'aff_entries', 'aff_tallies', 'notes',
] as const
export type BackupTable = (typeof BACKUP_TABLES)[number]
type Row = Record<string, unknown>
export type Dump = Record<BackupTable, Row[]>

/** Thiếu một trong các bảng này thì không phải bản sao lưu của app. */
const CORE: BackupTable[] = ['periods', 'objectives', 'key_results', 'key_actions', 'settings']

export const TABLE_LABEL: Record<BackupTable, string> = {
  visions: 'Tầm nhìn (bản đầu)', goals: 'Mục tiêu (bản đầu)', metrics: 'Chỉ số (bản đầu)', vision_items: 'Tầm nhìn theo năm',
  periods: 'Kỳ (ngày, tuần, tháng…)', objectives: 'O', schedule_series: 'Lịch lặp lại', income_models: 'Mô hình thu nhập cũ',
  key_results: 'KR', key_actions: 'KA', kr_actuals: 'Số thực tế của KR', plan_changes: 'Điều chỉnh kế hoạch', events: 'Sự kiện',
  schedule_items: 'Việc trong lịch', observations: 'Quan sát Kaizen', next_actions: 'Hành động tiếp theo', validations: 'Kiểm chứng 3 chiều',
  settings: 'Cài đặt', aff_config: 'Cấu hình Affiliate', aff_months: 'Tháng Affiliate', aff_projects: 'Dự án Affiliate',
  aff_entries: 'Số liệu dự án', aff_tallies: 'Bộ đếm research cũ', notes: 'Ghi chú',
}

export interface Owner { id: string; rows: number }
export interface BackupFile { exportedAt: string; dump: Dump; missing: BackupTable[]; owners: Owner[] }

const isRow = (r: unknown): r is Row => typeof r === 'object' && r !== null && !Array.isArray(r)

export function parseBackup(text: string): BackupFile {
  let j: unknown
  try {
    j = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    throw new Error('File hỏng hoặc không phải JSON.')
  }
  if (!isRow(j) || CORE.some((t) => !Array.isArray(j[t]))) throw new Error('Đây không phải bản sao lưu của OKRs Kaizen.')
  if (typeof j.exported_at !== 'string' || Number.isNaN(Date.parse(j.exported_at))) throw new Error('File không ghi ngày sao lưu.')
  const dump = {} as Dump
  const missing: BackupTable[] = []
  const count = new Map<string, number>()
  for (const t of BACKUP_TABLES) {
    const rows = j[t]
    if (rows === undefined) missing.push(t)
    else if (!Array.isArray(rows)) throw new Error(`Bảng ${TABLE_LABEL[t]} trong file bị hỏng.`)
    dump[t] = (rows as unknown[] | undefined ?? []).map((r) => {
      if (!isRow(r) || typeof r.user_id !== 'string') throw new Error(`Bảng ${TABLE_LABEL[t]} trong file bị hỏng.`)
      count.set(r.user_id, (count.get(r.user_id) ?? 0) + 1)
      return r
    })
  }
  // Tài khoản không có dòng cài đặt thì không khôi phục được
  const owners = dump.settings
    .map((s) => ({ id: s.user_id as string, rows: count.get(s.user_id as string)! }))
    .sort((a, b) => b.rows - a.rows)
  if (!owners.length) throw new Error('File không có dữ liệu của tài khoản nào.')
  return { exportedAt: j.exported_at, dump, missing, owners }
}

/** Tài khoản đang đăng nhập có trong file thì luôn lấy đúng nó. Không có (project Supabase mới) thì chỉ tự chọn khi file có 1 tài khoản. */
export function defaultOwner(owners: Owner[], uid: string): string | null {
  if (owners.some((o) => o.id === uid)) return uid
  return owners.length === 1 ? owners[0].id : null
}

export function pickOwner(dump: Dump, owner: string): Dump {
  return Object.fromEntries(BACKUP_TABLES.map((t) => [t, dump[t].filter((r) => r.user_id === owner)])) as Dump
}

export interface CompareRow { table: BackupTable; now: number; file: number }
/** Bỏ bảng trống ở cả hai bên. */
export function compareDump(now: Dump, file: Dump): CompareRow[] {
  return BACKUP_TABLES.map((table) => ({ table, now: now[table].length, file: file[table].length })).filter((r) => r.now || r.file)
}
