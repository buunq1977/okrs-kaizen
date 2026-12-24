/** Supabase trả tối đa ~1000 dòng mỗi lần đọc: gọi `page(from, to)` nối tiếp tới khi hết. Trang phải xếp theo khoá chính để không sót, không trùng. */
export async function readAll<T>(page: (from: number, to: number) => PromiseLike<T[]>, size = 1000): Promise<T[]> {
  const rows: T[] = []
  for (;;) {
    const p = await page(rows.length, rows.length + size - 1)
    if (!p.length) return rows
    for (const r of p) rows.push(r)
  }
}
