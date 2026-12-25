import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BACKUP_TABLES, compareDump, defaultOwner, parseBackup, pickOwner } from './restore'

const A = 'a', B = 'b'
const base = () => ({
  exported_at: '2026-12-24T21:35:32.174Z', version: 2,
  periods: [{ id: 'p1', user_id: A }, { id: 'p2', user_id: B }],
  objectives: [{ id: 'o1', user_id: A }], key_results: [], key_actions: [],
  settings: [{ user_id: B }, { user_id: A }],
})
const parse = (o: unknown) => parseBackup(JSON.stringify(o))

describe('đọc file sao lưu', () => {
  it('đếm theo tài khoản, nhiều dữ liệu đứng trước', () => {
    const f = parse(base())
    expect(f.owners).toEqual([{ id: A, rows: 3 }, { id: B, rows: 2 }])
    expect(f.missing).toContain('aff_tallies')
    expect(f.dump.aff_tallies).toEqual([])
  })
  it('từ chối file hỏng hoặc không phải bản sao lưu', () => {
    expect(() => parseBackup('{"a":')).toThrow('không phải JSON')
    for (const x of [null, [], {}, { ...base(), periods: undefined }]) expect(() => parse(x)).toThrow('không phải bản sao lưu')
    expect(() => parse({ ...base(), exported_at: 'x' })).toThrow('ngày sao lưu')
    expect(() => parse({ ...base(), events: {} })).toThrow('Sự kiện')
    expect(() => parse({ ...base(), events: [{ id: 'e' }] })).toThrow('Sự kiện')
    expect(() => parse({ ...base(), settings: [] })).toThrow('tài khoản nào')
  })
})

describe('chọn tài khoản', () => {
  const { owners, dump } = parse(base())
  it('đang đăng nhập thì lấy đúng tài khoản đó, không lấy của người khác', () => {
    expect(defaultOwner(owners, B)).toBe(B)
    const d = pickOwner(dump, B)
    expect(d.periods).toEqual([{ id: 'p2', user_id: B }])
    expect(d.objectives).toEqual([])
    expect(d.settings).toHaveLength(1)
  })
  it('tài khoản mới: file nhiều tài khoản thì phải tự chọn', () => {
    expect(defaultOwner(owners, 'moi')).toBeNull()
    expect(defaultOwner([owners[0]], 'moi')).toBe(A)
  })
  it('so sánh bỏ bảng trống cả hai bên', () => {
    expect(compareDump(pickOwner(dump, B), pickOwner(dump, A))).toEqual([
      { table: 'periods', now: 1, file: 1 }, { table: 'objectives', now: 0, file: 1 }, { table: 'settings', now: 1, file: 1 },
    ])
  })
})

describe('danh sách bảng khớp ở cả ba nơi', () => {
  const names = (path: string, re: RegExp) => [...re.exec(readFileSync(path, 'utf8'))![1].matchAll(/'(\w+)'/g)].map((m) => m[1]).sort()
  const want = [...BACKUP_TABLES].sort()
  it('backup.mjs', () => expect(names('backup-template/backup.mjs', /const tables = \[([^\]]+)\]/)).toEqual(want))
  it('migration 020', () => expect(names('supabase/migrations/020_restore_backup.sql', /v_tables text\[\] := array\[([^\]]+)\]/)).toEqual(want))
})
