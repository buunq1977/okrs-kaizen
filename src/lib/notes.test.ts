import { describe, expect, it } from 'vitest'
import { fmtStamp, nextStart, oneLine, splitNotes, targetName } from './notes'
import type { Note, NoteLevel } from './types'

const n = (id: string, level: NoteLevel, at: string, done: string | null = null): Note => ({
  id, content: id, level, created_at: at, edited_at: null, done_at: done, sent_kind: null, sent_start: null,
})

describe('Ghi chú', () => {
  it('Gấp lên đầu, cùng mức thì mới nhất trước; đã xử lý tách riêng', () => {
    const r = splitNotes([
      n('thuong', 1, '2026-12-26T10:00:00Z'), n('gap-cu', 3, '2026-12-20T10:00:00Z'), n('xong-truoc', 3, '2026-12-26T10:00:00Z', '2026-12-26T11:00:00Z'),
      n('chu-y', 2, '2026-12-26T09:00:00Z'), n('gap-moi', 3, '2026-12-25T10:00:00+07:00'), n('xong-sau', 1, '2026-12-01T10:00:00Z', '2026-12-26T12:00:00Z'),
    ])
    expect(r.open.map((x) => x.id)).toEqual(['gap-moi', 'gap-cu', 'chu-y', 'thuong'])
    expect(r.done.map((x) => x.id)).toEqual(['xong-sau', 'xong-truoc'])
  })
  it('kỳ tiếp theo, kể cả khi qua năm mới', () => {
    expect((['day', 'week', 'month', 'quarter'] as const).map((k) => nextStart(k, '2026-12-31'))).toEqual(['2027-01-01', '2027-01-04', '2027-01-01', '2027-01-01'])
    expect((['day', 'week', 'month', 'quarter'] as const).map((k) => nextStart(k, '2027-01-31'))).toEqual(['2027-02-01', '2027-02-01', '2027-02-01', '2027-04-01'])
  })
  it('tên kỳ', () => {
    expect(targetName('day', '2026-12-27')).toBe('ngày 27/12/2026')
    expect(targetName('week', '2026-12-28')).toBe('tuần 28/12 – 03/01/2027')
    expect(targetName('month', '2027-01-01')).toBe('tháng 01/2027')
    expect(targetName('quarter', '2027-01-01')).toBe('quý 1/2027')
  })
  it('gộp dòng và ghi giờ', () => {
    expect(oneLine(' a \n\n b\nc ')).toBe('a · b · c')
    expect(fmtStamp(new Date(2026, 11, 6, 9, 5).toISOString())).toBe('09:05 06/12/2026')
  })
})
