// okrs-push — Worker Cloudflare gửi thông báo đẩy nhắc giờ cho OKRs Kaizen (SPEC §13, migration 016).
// Mỗi 5 phút: gọi push_due(PUSH_KEY) trên Supabase → danh sách nhắc đến giờ → mã hoá (RFC 8291, aes128gcm)
// + ký VAPID (RFC 8292) bằng WebCrypto có sẵn → gửi tới máy đã bật. Không dùng service_role.
// Secret (wrangler secret put): SUPABASE_URL, SUPABASE_ANON_KEY, PUSH_KEY, VAPID_JWK. Biến thường: VAPID_PUBLIC, VAPID_SUB.
// Thông báo theo số (KR đạt / đỏ, bản tin tối): src/numbers.js, chạy trong Durable Object vì tính số cần hơn 10 ms CPU.
import { redact } from './env.js'
import { NumReader, readNumbers } from './numbers.js'
import { rpc, sendAll } from './push.js'

export { NumReader }

async function run(env) {
  const due = await rpc(env, 'push_due', { p_key: env.PUSH_KEY })
  const items = (due && due.items) || []
  if (!items.length) return { sent: 0 }
  const { ok, dead } = await sendAll(env, items)
  if (ok.length || dead.length) await rpc(env, 'push_report', { p_key: env.PUSH_KEY, p: { ok: [...new Set(ok)], dead: [...new Set(dead)] } })
  return { sent: ok.length, dead: dead.length, items: items.length }
}

export default {
  async scheduled(_ev, env, ctx) {
    // Hai việc độc lập: phần đọc số lỗi thì nhắc giờ vẫn gửi
    ctx.waitUntil(run(env).then((r) => console.log('okrs-push', JSON.stringify(r)), (e) => console.log('okrs-push lỗi', redact(e.message, env))))
    ctx.waitUntil(readNumbers(env).then((r) => r && console.log('okrs-push số', JSON.stringify(r)), (e) => console.log('okrs-push số lỗi', redact(e.message, env))))
  },
  async fetch() { return new Response('okrs-push: Worker gửi nhắc giờ OKRs Kaizen (chạy theo lịch mỗi 5 phút).', { headers: { 'content-type': 'text/plain; charset=utf-8' } }) },
}
