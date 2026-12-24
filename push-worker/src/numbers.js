// Thông báo theo số (SPEC §13.1): mỗi 30 phút, 06:00–22:00 giờ VN, đọc OKR + Research/KQKD + Ads-Hub, tính KR bằng ĐÚNG code của app
// (src/lib), so với lần đọc trước → báo KR đạt / đỏ và bản tin tối. Chỉ đọc ba nguồn; chỉ ghi push_state ở OKR.
// Secret thêm: WS_URL, WS_ANON_KEY, WS_READ_KEY (Workspace) · AH_URL, AH_ANON_KEY, AH_READ_KEY (Ads-Hub). Thiếu thì phần này tắt, nhắc giờ vẫn chạy.
import { DurableObject } from 'cloudflare:workers'
import { addDays } from '../../src/lib/dates.ts'
import { buildNow, digestDueAt, krMessage, slotOf, step, toState } from '../../src/lib/pushNumbers.ts'
import { redact, sourceEnv } from './env.js'
import { call, rpc, sendAll } from './push.js'

const NEED = ['WS_URL', 'WS_ANON_KEY', 'WS_READ_KEY', 'AH_URL', 'AH_ANON_KEY', 'AH_READ_KEY']
const MAX_TRY = 3 // nguồn lỗi thì đọc lại ở lần chạy 5 phút sau, tối đa 3 lần mỗi lượt
const BASE = '/okrs-kaizen/'

export async function readNumbers(env, ms = Date.now()) {
  if (NEED.some((k) => !env[k])) return null
  if (!slotOf(ms)) return null
  return env.NUM.get(env.NUM.idFromName('main')).tick(ms)
}

/** Mỗi lượt 30 phút chỉ xử lý xong 1 lần. Lượt và số lần thử lưu trong Durable Object. */
export class NumReader extends DurableObject {
  async tick(ms) {
    const slot = slotOf(ms)
    if (!slot || this.busy) return null
    this.busy = true
    try {
      const done = (await this.ctx.storage.get('slot')) ?? { id: '', n: 0, ok: false }
      const n = done.id === slot.id ? done.n + 1 : 1
      if (done.id === slot.id && (done.ok || done.n >= MAX_TRY)) return null
      await this.ctx.storage.put('slot', { id: slot.id, n, ok: false })
      const r = await readOnce(this.env, slot, n >= MAX_TRY)
      if (r.complete) await this.ctx.storage.put('slot', { id: slot.id, n, ok: true })
      return { slot: slot.id, n, ...r }
    } finally {
      this.busy = false
    }
  }
}

async function readOnce(env, slot, last) {
  const okr = await rpc(env, 'push_num_read', { p_key: env.PUSH_KEY, p_day: slot.day })
  if (!okr) return { complete: true, skip: 'chưa máy nào bật thông báo' }
  const errs = []
  const soft = (f) => f().catch((e) => (errs.push(redact(e.message, env)), null))
  const [w, ah] = await Promise.all([
    soft(async () => { const s = sourceEnv(env, 'WS'); return call(s.url, s.anon, 'okr_ws_read', { p_key: s.key }) }),
    soft(async () => { const s = sourceEnv(env, 'AH'); return call(s.url, s.anon, 'okr_daily_key', { p_key: s.key, p_from: addDays(slot.day, -399), p_to: slot.day }) }),
  ])
  const now = buildNow(okr.rows, { ws: w?.ws ?? null, fin: w?.fin ?? null, ah }, slot.day)
  const complete = now.missing.length === 0
  const digestDue = digestDueAt(slot.time, okr.rows.settings.push_digest_time) && (complete || last)
  const out = step(toState(okr.state), now, slot.day, digestDue)
  // Lưu trước rồi mới gửi: lỗi giữa chừng thì mất 1 thông báo, không gửi lặp
  await rpc(env, 'push_num_save', { p_key: env.PUSH_KEY, p_state: out.state })
  const items = []
  for (const s of okr.subs) {
    const wants = (k) => s.prefs?.[k] !== false
    const to = { endpoint: s.endpoint, p256dh: s.p256dh, auth: s.auth }
    const m = krMessage(out.events, wants)
    if (m) items.push({ ...to, title: m.title, body: m.body, url: `${BASE}?go=${m.screen}`, tag: 'kr-' + slot.id })
    if (out.digest && wants('digest')) items.push({ ...to, ...out.digest, url: `${BASE}?go=today`, tag: 'digest' })
  }
  const res = items.length ? await sendAll(env, items) : { ok: [], dead: [] }
  if (res.ok.length || res.dead.length) await rpc(env, 'push_report', { p_key: env.PUSH_KEY, p: { ok: [...new Set(res.ok)], dead: [...new Set(res.dead)] } })
  // Log không ghi tên KR, số tiền, URL hay khoá
  return { complete, events: out.events.length, digest: !!out.digest, sent: res.ok.length, missing: now.missing, errs: errs.map((e) => e.slice(0, 160)) }
}
