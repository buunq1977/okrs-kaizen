import { describe, expect, it } from 'vitest'
import { redact, saveKey, sourceEnv } from './env.js'

const K = 'a1'.repeat(24)
const good = { WS_URL: ' https://abc.supabase.co/ ', WS_ANON_KEY: 'sb_publishable_x', WS_READ_KEY: K + '\n' }
const err = (env) => { try { sourceEnv(env, 'WS'); return '' } catch (e) { return e.message } }

describe('secret của Worker', () => {
  it('nhận giá trị đúng, bỏ dấu cách và / thừa', () => {
    expect(sourceEnv(good, 'WS')).toEqual({ url: 'https://abc.supabase.co', anon: 'sb_publishable_x', key: K })
  })
  it('dán đổi chỗ URL và khoá đọc: chỉ báo tên ô, không lộ khoá', () => {
    const m = err({ ...good, WS_URL: K, WS_READ_KEY: 'https://abc.supabase.co' })
    expect(m).toContain('WS_URL không phải địa chỉ web')
    expect(m).toContain('WS_READ_KEY không phải khoá đọc')
    expect(m).not.toContain(K)
  })
  it('dán khoá đọc vào ô khoá công khai', () => {
    const m = err({ ...good, WS_ANON_KEY: K })
    expect(m).toContain('WS_ANON_KEY')
    expect(m).not.toContain(K)
  })
  it('khoá ghi: chưa đặt thì tắt, dán sai thì chỉ báo tên ô', () => {
    expect(saveKey({})).toBe(null)
    expect(saveKey({ WS_SAVE_KEY: ` ${K}\n` })).toBe(K)
    expect(() => saveKey({ WS_SAVE_KEY: 'sb_secret_abc' })).toThrow(/^WS_SAVE_KEY không phải khoá ghi 48 ký tự$/)
  })
  it('che mọi secret lọt vào thông báo lỗi', () => {
    expect(redact(`Invalid URL: ${K}/rest`, { WS_URL: K, NUM: {} })).toBe('Invalid URL: [WS_URL]/rest')
  })
})
