import { describe, expect, it } from 'vitest'
import { readAll } from './readAll'

/** Nguồn giả n dòng, mỗi lần trả tối đa `cap` dòng như Supabase. */
const source = (n: number, cap: number) => {
  const all = Array.from({ length: n }, (_, i) => i)
  return async (from: number, to: number) => all.slice(from, Math.min(to + 1, from + cap))
}

describe('readAll', () => {
  it('đọc đủ, không trùng khi bảng quá 1000 dòng', async () => {
    const r = await readAll(source(2345, 1000))
    expect(r.length).toBe(2345)
    expect(new Set(r).size).toBe(2345)
  })
  it('đúng khi số dòng tròn 1000, và khi bảng trống', async () => {
    expect((await readAll(source(1000, 1000))).length).toBe(1000)
    expect(await readAll(source(0, 1000))).toEqual([])
  })
  it('vẫn đủ khi máy chủ giới hạn thấp hơn 1000 dòng', async () => {
    expect((await readAll(source(1201, 500))).length).toBe(1201)
  })
  it('lỗi ở trang sau thì báo lỗi, không trả dữ liệu thiếu', async () => {
    const src = source(2345, 1000)
    await expect(readAll(async (a, b) => { if (a > 0) throw new Error('mất mạng'); return src(a, b) })).rejects.toThrow('mất mạng')
  })
})
