// Xuất toàn bộ bảng OKRs Kaizen ra backups/YYYY-MM-DD.json. Chạy bằng Node 20 trở lên (có fetch sẵn).
// Dùng khoá mới của Supabase (sb_secret_...). Khoá này không phải JWT: chỉ gửi ở header apikey, không gửi Authorization.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs'

const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, '')
const key = process.env.SUPABASE_SECRET_KEY?.trim()
if (!url || !key) throw new Error('Thiếu SUPABASE_URL hoặc SUPABASE_SECRET_KEY')
if (!key.startsWith('sb_secret_')) throw new Error('SUPABASE_SECRET_KEY phải bắt đầu bằng sb_secret_ (Supabase → Settings → API Keys → Secret keys)')

const tables = ['visions', 'goals', 'metrics', 'vision_items', 'periods', 'objectives', 'schedule_series', 'income_models', 'key_results', 'key_actions', 'kr_actuals', 'plan_changes', 'events', 'schedule_items', 'observations', 'next_actions', 'validations', 'settings', 'aff_config', 'aff_months', 'aff_projects', 'aff_entries', 'aff_tallies', 'notes']
const order = { settings: 'user_id', aff_config: 'user_id' } // khoá chính; các bảng khác là id

// Supabase trả tối đa ~1000 dòng mỗi lần, nên đọc từng trang tới khi hết.
async function readAll(t) {
  const rows = []
  for (;;) {
    const res = await fetch(`${url}/rest/v1/${t}?select=*&order=${order[t] ?? 'id'}&limit=1000&offset=${rows.length}`, { headers: { apikey: key } })
    if (!res.ok) {
      const body = await res.text()
      const hint = body.includes('42501') ? ' → chưa cấp quyền đọc, chạy câu SQL ở bước 2 trong README' : ''
      throw new Error(`${t}: HTTP ${res.status} ${body}${hint}`)
    }
    const page = await res.json()
    if (!page.length) return rows
    rows.push(...page)
  }
}

const out = { exported_at: new Date().toISOString(), version: 2 }
for (const t of tables) out[t] = await readAll(t)
if (!out.settings.length) throw new Error('Bảng settings trống: có thể sai project hoặc sai khoá, không ghi bản sao lưu')

mkdirSync('backups', { recursive: true })
const day = new Date().toISOString().slice(0, 10)
writeFileSync(`backups/${day}.json`, JSON.stringify(out, null, 2))

// Giữ 60 bản gần nhất
const files = readdirSync('backups').filter((f) => f.endsWith('.json')).sort()
for (const f of files.slice(0, Math.max(0, files.length - 60))) rmSync(`backups/${f}`)
console.log(`Đã sao lưu ${tables.map((t) => `${t}=${out[t].length}`).join(', ')}`)
