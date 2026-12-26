import type { SupabaseClient } from '@supabase/supabase-js'
import { buildAffData } from './affBuild'
import { mineAh, mineStale, type RegDay } from './affMine'
import type { AffConfig } from './affiliate'
import type { AffData } from './affLink'
import type { AffEntry, AffProject, Tally } from './affProjects'
import { personWs, sharedThresholds, type AhData, type SharedThresholds, type WsData, type WsProject, type WsReg, type WsReview, type WsRun, type WsSettings, type WsType } from './affSource'
import { listAll } from './db'
import type { FinData } from './finSource'
import { addDays, today as todayIso } from './dates'
import { setSrcRole, srcRole } from './srcRole'
import { ahClient, supabase, wsClient } from './supabase'

/** Tải dữ liệu cho OKR / Kaizen (KR tự đếm, nhịp, đo lường, chẩn đoán).
 *  Đã kết nối Research → dựng từ Research + Ads-Hub (GĐ5); chưa kết nối → Sổ nhập tay cũ. Bộ nhớ đệm 60 giây để nhiều khối trên một trang không tải lặp. */
let cache: { at: number; p: Promise<AffData> } | null = null
/** Số vừa nhập ở Sổ dự án: lần đọc sau lấy số mới. */
export const dropAffCache = () => {
  cache = null
}
/* Lần đọc được gần nhất của từng nguồn: mất kết nối tạm thời thì dùng tiếp số cũ và cảnh báo, không về 0. */
let lastWs: WsData | null = null
let lastAh: AhData | null = null
let lastFin: FinData | null = null
let lastMine: Mine | null = null // nhân viên: số Ads-Hub phần mình, tách khỏi lastAh của chủ
export function loadAffData(force = false): Promise<AffData> {
  if (!force && cache && Date.now() - cache.at < 60e3) return cache.p
  const p = loadAffDataNow()
  cache = { at: Date.now(), p }
  p.catch(() => {
    if (cache?.p === p) cache = null
  })
  return p
}
async function readCfg(): Promise<AffConfig[]> {
  if (!supabase) return []
  const { data } = await supabase.from('aff_config').select('*').maybeSingle()
  return data ? [data as AffConfig] : []
}
async function loadAffDataNow(): Promise<AffData> {
  const safe = <T,>(p: Promise<T[]>) => p.catch(() => [] as T[])
  const [projects, tl, entries, cfgs] = await Promise.all([
    safe(listAll<AffProject>('aff_projects')),
    listAll<Tally>('aff_tallies', 'date').catch(() => null),
    safe(listAll<AffEntry>('aff_entries', 'date')),
    readCfg().catch(() => [] as AffConfig[]),
  ])
  const tallies = tl ?? []
  const warn: string[] = []
  if (!tl) warn.push('Chưa đọc được bộ đếm research cũ.')
  const missing: NonNullable<AffData['missing']> = { tally: !tl }
  const own = { projects, tallies, entries, cfg: cfgs[0], missing, warn }
  const t0 = todayIso()
  if (!wsClient) return buildAffData({ ...own, ws: null, ah: null, fin: null, today: t0 }) // bản không cấu hình Research: dùng Sổ nhập tay
  const [wsR, ahR, finR] = await Promise.all([loadWs(), loadAh(addDays(t0, -399), t0).catch((e) => ({ data: null, error: 'Ads-Hub: ' + msgOf(e), needSql: false })), loadFin()])
  if (wsR.data) lastWs = wsR.data
  else warn.push(dot(wsR.error ?? 'Chưa đọc được Research.') + (lastWs ? ' Đang dùng số đọc lần trước.' : ''))
  if (srcRole() === 'staff') {
    // Nhân viên: Research + số Ads-Hub phần mình (Worker ghi sang Workspace), không đọc KQKD. KQKD bị RLS chặn nên trả rỗng: bỏ hẳn, không được hiện thành 0.
    lastAh = lastFin = null
    missing.ws = !lastWs
    const m = lastWs ? await loadMine().catch((e) => 'Số Ads-Hub của bạn: ' + msgOf(e)) : null
    if (m && typeof m === 'object') lastMine = m
    else if (m) warn.push(dot(m) + (lastMine ? ' Đang dùng số đọc lần trước.' : ''))
    if (lastMine && mineStale(lastMine.at, Date.now())) warn.push(`Số Ads-Hub của bạn dừng từ ${new Date(lastMine.at).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}, nhờ chủ Workspace kiểm tra.`)
    const ah = lastMine && lastWs ? mineAh(lastMine.rows, lastWs) : null
    missing.ah = missing.win = !ah
    return { ...buildAffData({ ...own, ws: lastWs, ah, fin: null, today: t0 }), mineAt: lastMine?.at ?? null }
  }
  if (ahR.data) lastAh = ahR.data
  else warn.push(dot(ahR.error ?? 'Ads-Hub chưa có hàm okr_daily (chạy ads-hub/supabase/12_okr_read.sql).') + (lastAh ? ' Đang dùng số đọc lần trước.' : ''))
  // RLS trả rỗng khi không có quyền: chỉ tin số KQKD khi Research đọc được (đã kiểm người dùng)
  if (wsR.data && finR) lastFin = finR
  else if (wsR.data) warn.push('Chưa đọc được số tiền ở Workspace KQKD.' + (lastFin ? ' Đang dùng số đọc lần trước.' : ''))
  missing.ws = !lastWs
  missing.ah = !lastAh
  return buildAffData({ ...own, ws: lastWs, ah: lastAh, fin: lastFin, today: t0 })
}

/* ---------- Nguồn số ngoài: Research + Ads-Hub (chỉ đọc) ---------- */
export type SrcKey = 'ws' | 'ah'
export const SRC: Record<SrcKey, { name: string; client: SupabaseClient | null; sql: string; member: string }> = {
  ws: { name: 'Research', client: wsClient, sql: 'workspace/supabase/09_reg_dates.sql', member: 'ws_users' },
  ah: { name: 'Ads-Hub', client: ahClient, sql: 'ads-hub/supabase/12_okr_read.sql', member: 'dash_users' },
}
export interface SrcResult<T> {
  data: T | null
  error: string | null // lỗi chặn (chưa đăng nhập, không có quyền…)
  needSql: boolean // app nguồn chưa chạy file SQL cho OKR
}

export async function srcEmail(k: SrcKey): Promise<string | null> {
  const c = SRC[k].client
  if (!c) return null
  const s = (await c.auth.getSession()).data.session
  return s?.user.email ?? null
}
export async function srcSignIn(k: SrcKey, email: string, password: string) {
  const c = SRC[k].client
  if (!c) throw new Error(`Chưa cấu hình kết nối ${SRC[k].name}.`)
  const { error } = await c.auth.signInWithPassword({ email: email.trim(), password })
  if (error) throw new Error(/invalid/i.test(error.message) ? `Sai email hoặc mật khẩu ${SRC[k].name}.` : error.message)
}
export async function srcSignOut(k: SrcKey) {
  if (k === 'ws') {
    lastWs = lastFin = lastMine = null
    setSrcRole(null)
  } else lastAh = null
  dropAffCache()
  await SRC[k].client?.auth.signOut({ scope: 'local' }) // chỉ ngắt ở trình duyệt này, không đăng xuất Workspace / Ads-Hub ở máy khác
}
/** Đăng xuất OKR thì ngắt luôn Research, Ads-Hub: người đăng nhập sau trên cùng máy không thấy số của người trước. */
export const srcSignOutAll = () => Promise.allSettled([srcSignOut('ws'), srcSignOut('ah')])

async function pageAll<T>(c: SupabaseClient, table: string, cols: string, order = 'id'): Promise<T[]> {
  const out: T[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await c.from(table).select(cols).order(order).range(from, from + 999)
    if (error) throw error
    out.push(...((data ?? []) as T[]))
    if (!data || data.length < 1000) break
  }
  return out
}
const dot = (s: string) => s.replace(/[.\s]*$/, '.')
const msgOf = (e: unknown) => (e && typeof e === 'object' && 'message' in e ? String((e as { message: unknown }).message) : String(e))
const codeOf = (e: unknown) => (e && typeof e === 'object' && 'code' in e ? String((e as { code: unknown }).code) : '')

/** Email + vai trò ở Workspace; null = không có quyền. Workspace chưa chạy SQL 18 thì ai cũng là chủ, đếm cả nhóm như trước. */
async function whoAmI(c: SupabaseClient): Promise<{ email: string; role: 'owner' | 'staff'; sql18: boolean } | null> {
  const me = await c.rpc('ws_me')
  if (!me.error) {
    const d = me.data as { email: string; role: string } | null
    return d ? { email: d.email, role: d.role === 'owner' ? 'owner' : 'staff', sql18: true } : null
  }
  if (codeOf(me.error) !== 'PGRST202') throw me.error
  const old = await c.rpc('is_ws_user')
  if (old.error) throw old.error
  return old.data === true ? { email: '', role: 'owner', sql18: false } : null
}

/** Lịch sử đánh giá (research). Lỗi thì undefined: research hiện "–", các số khác vẫn đọc bình thường. */
const loadReviews = (c: SupabaseClient) => pageAll<WsReview>(c, 'project_reviews', 'id, project_id, kind, is_first, created_at, created_by, reasons').catch(() => undefined)

/** Đọc Research: Cài đặt tính toán, loại dự án, dự án, đăng ký, lần test. Chỉ lấy cột cần (không lấy email, PayPal…). */
export async function loadWs(): Promise<SrcResult<WsData>> {
  const c = wsClient
  if (!c) return { data: null, error: 'Chưa cấu hình kết nối Research (thiếu VITE_WS_URL / VITE_WS_KEY).', needSql: false }
  if (!(await srcEmail('ws'))) return { data: null, error: 'Chưa đăng nhập Research.', needSql: false }
  try {
    const who = await whoAmI(c)
    if (!who) return { data: null, error: 'Email này chưa có trong danh sách người dùng Research (ws_users).', needSql: false }
    setSrcRole(who.role)
    const asg = who.sql18 ? ', assignee' : ''
    const regBase = 'id, project_id, ref_key, reg_status, test_status, test_result, created_at' + asg
    let hasDates = true
    let regs: WsReg[]
    try {
      regs = await pageAll<WsReg>(c, 'registrations', regBase + ', registered_on, approved_on, rejected_on')
    } catch (e) {
      if (codeOf(e) !== '42703' && !/registered_on/.test(msgOf(e))) throw e
      hasDates = false
      regs = await pageAll<WsReg>(c, 'registrations', regBase)
    }
    const [settings, types, projects, runs, reviews] = await Promise.all([
      c.from('settings').select('max_test_usd, usd_vnd, roa_hoa, roa_lai, roa_lai_tot, updated_at').eq('id', 1).maybeSingle(),
      pageAll<WsType>(c, 'project_types', 'code, name, tier_low_vnd, tier_high_vnd, clicks_low, clicks_mid, clicks_high, active', 'sort'),
      pageAll<WsProject>(c, 'projects', 'id, name, type_code, trial_days, created_at, fixed_commission, commission_pct, pricing, commission_type, top_countries, cookie_days' + asg),
      pageAll<WsRun>(c, 'test_runs', 'id, registration_id, started_on, cost_usd, clicks'),
      loadReviews(c),
    ])
    if (settings.error) throw settings.error
    const all: WsData = { settings: (settings.data as WsSettings | null) ?? null, types, projects, regs, runs, reviews, hasDates }
    return { data: who.role === 'staff' ? personWs(all, who.email) : all, error: null, needSql: !hasDates }
  } catch (e) {
    return { data: null, error: 'Research: ' + msgOf(e), needSql: false }
  }
}

/** Đọc tiền từ KQKD (cùng Supabase với Research). Chỉ lấy cột để tính tổng: không lấy tên brand, người trả, ghi chú, số tài khoản. null = không đọc được. */
export async function loadFin(): Promise<FinData | null> {
  const c = wsClient
  try {
    if (!c || !(await srcEmail('ws'))) return null
    const [fx, wallets, tx, tops, exps] = await Promise.all([
      pageAll<FinData['fx'][number]>(c, 'fin_fx', 'month, usd_vnd', 'month'),
      pageAll<FinData['wallets'][number]>(c, 'fin_wallets', 'id, currency'),
      pageAll<FinData['tx'][number]>(c, 'fin_wallet_tx', 'wallet_id, d, kind, amount'),
      pageAll<FinData['tops'][number]>(c, 'fin_ads_topups', 'at, direction, amount, fee, tax, currency, status'),
      pageAll<FinData['exps'][number]>(c, 'fin_expenses', 'd, grp, kind, amount, total, currency'),
    ])
    return { fx, wallets, tx, tops, exps }
  } catch {
    return null
  }
}

/** Số Ads-Hub của các đăng ký mình phụ trách, đọc từ Workspace (SQL 19). Trả chuỗi = lý do chưa có. */
interface Mine {
  at: string
  rows: RegDay[]
}
async function loadMine(): Promise<Mine | string> {
  const { data, error } = await wsClient!.rpc('okr_my_daily')
  if (error) {
    if (codeOf(error) === 'PGRST202') return 'Chưa có số Ads-Hub của bạn: chủ Workspace cần chạy 19_so_nhan_vien.sql'
    throw error
  }
  const d = data as { at: string | null; rows: RegDay[] } | null
  return d?.at ? { at: d.at, rows: d.rows } : 'Chưa có số Ads-Hub của bạn: chủ Workspace chưa bật khoá ghi cho Worker'
}

/** Đọc nhanh ngưỡng dùng chung (tỷ giá, maxtest, ROA, Click/Sale ở Research; Winner ≥ N đơn ở Ads-Hub).
 *  Chưa kết nối hoặc lỗi → trường tương ứng null (mô hình dùng số đang lưu ở OKR). */
export async function loadThresholds(): Promise<SharedThresholds> {
  let ws: Pick<WsData, 'settings' | 'types'> | null = null
  let ah: Pick<AhData, 'settings'> | null = null
  try {
    if (wsClient && (await srcEmail('ws'))) {
      const [s, t] = await Promise.all([
        wsClient.from('settings').select('max_test_usd, usd_vnd, roa_hoa, roa_lai, roa_lai_tot, updated_at').eq('id', 1).maybeSingle(),
        wsClient.from('project_types').select('code, name, tier_low_vnd, tier_high_vnd, clicks_low, clicks_mid, clicks_high, active').order('sort'),
      ])
      if (!s.error && !t.error) ws = { settings: (s.data as WsSettings | null) ?? null, types: (t.data ?? []) as WsType[] }
    }
  } catch {
    ws = null
  }
  try {
    if (ahClient && (await srcEmail('ah'))) {
      const d = new Date().toISOString().slice(0, 10)
      const { data, error } = await ahClient.rpc('okr_daily', { p_from: d, p_to: d })
      if (!error && data) ah = { settings: (data as AhData).settings }
    }
  } catch {
    ah = null
  }
  return sharedThresholds(ws, ah)
}

/** Đọc Ads-Hub qua hàm chỉ đọc okr_daily(từ, đến). */
export async function loadAh(from: string, to: string): Promise<SrcResult<AhData>> {
  const c = ahClient
  if (!c) return { data: null, error: 'Chưa cấu hình kết nối Ads-Hub (thiếu VITE_ADSHUB_URL / VITE_ADSHUB_KEY).', needSql: false }
  if (!(await srcEmail('ah'))) return { data: null, error: 'Chưa đăng nhập Ads-Hub.', needSql: false }
  const { data, error } = await c.rpc('okr_daily', { p_from: from, p_to: to })
  if (error) {
    if (codeOf(error) === 'PGRST202' || /okr_daily/.test(error.message)) return { data: null, error: null, needSql: true }
    if (codeOf(error) === '42501' || /cấp quyền/.test(error.message)) return { data: null, error: 'Email này chưa có trong danh sách người xem Ads-Hub (dash_users).', needSql: false }
    return { data: null, error: 'Ads-Hub: ' + error.message, needSql: false }
  }
  return { data: data as AhData, error: null, needSql: false }
}
