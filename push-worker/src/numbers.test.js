import { afterEach, describe, expect, it, vi } from 'vitest'
vi.mock('cloudflare:workers', () => ({ DurableObject: class { constructor(ctx, env) { this.ctx = ctx; this.env = env } } }))
const { NumReader } = await import('./numbers.js')

const K = 'a1'.repeat(24), S = 'b2'.repeat(24)
const env = { SUPABASE_URL: 'https://okr.x', SUPABASE_ANON_KEY: 'pk', PUSH_KEY: 'p'.repeat(20), WS_URL: 'https://ws.x', WS_ANON_KEY: 'pk_ws', WS_READ_KEY: K, AH_URL: 'https://ah.x', AH_ANON_KEY: 'pk_ah', AH_READ_KEY: K }
const src = {
  okr_ws_read: { ws: { settings: null, types: [], projects: [], runs: [], hasDates: true, regs: [{ id: 7, project_id: 1, ref_key: 'a' }] }, fin: null },
  okr_daily_key: { settings: null, camps: [{ camp: 'A', cust: '1', ref_key: 'a' }], spend: [{ d: '2026-12-25', camp: 'A', cust: '1', cost: 5, clicks: 1 }], orders: [] },
  push_num_read: null, // chưa máy nào bật thông báo
  okr_reg_save: 1,
}
const NOON = Date.parse('2026-12-25T05:00:00Z')
function setup(e, over = {}) {
  const calls = [], m = new Map()
  vi.stubGlobal('fetch', async (url, o) => {
    const fn = url.split('/').pop()
    calls.push({ fn, url, body: JSON.parse(o.body) })
    const v = fn in over ? over[fn] : src[fn]
    return v instanceof Error ? new Response(v.message, { status: 500 }) : Response.json(v)
  })
  const o = new NumReader({ storage: { get: async (k) => m.get(k), put: async (k, v) => void m.set(k, v) } }, e)
  return { calls, tick: (ms = NOON) => o.tick(ms), saves: () => calls.filter((c) => c.fn === 'okr_reg_save') }
}
afterEach(() => vi.unstubAllGlobals())

describe('Worker ghi số cho nhân viên', () => {
  it('chưa ai bật thông báo vẫn ghi; đúng nơi, đúng khoá, chỉ số theo đăng ký; mỗi lượt 1 lần', async () => {
    const t = setup({ ...env, WS_SAVE_KEY: S })
    expect(await t.tick()).toMatchObject({ complete: true, saved: 1 })
    expect(await t.tick()).toBe(null)
    expect(t.saves()).toEqual([{ fn: 'okr_reg_save', url: 'https://ws.x/rest/v1/rpc/okr_reg_save', body: { p_key: S, p_rows: [{ r: 7, d: '2026-12-25', c: 5, o: 0, m: 0 }] } }])
  })
  it('chưa có khoá ghi: chạy như cũ, không đọc nguồn, không ghi', async () => {
    const t = setup(env)
    expect(await t.tick()).toMatchObject({ complete: true })
    expect(t.calls.map((c) => c.fn)).toEqual(['push_num_read'])
  })
  it('một nguồn lỗi: không ghi số thiếu, thử lại tối đa 3 lần', async () => {
    const t = setup({ ...env, WS_SAVE_KEY: S }, { okr_daily_key: new Error('hỏng') })
    for (let i = 0; i < 5; i++) await t.tick()
    expect(t.saves()).toEqual([])
    expect(t.calls.filter((c) => c.fn === 'okr_daily_key').length).toBe(3)
  })
  it('ghi lỗi: báo chưa xong, log không lộ khoá', async () => {
    const r = await setup({ ...env, WS_SAVE_KEY: S }, { okr_reg_save: new Error('khoá ' + S) }).tick()
    expect(r.complete).toBe(false)
    expect(JSON.stringify(r)).not.toContain(S)
  })
})
