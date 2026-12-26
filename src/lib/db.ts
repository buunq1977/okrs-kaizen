import type { AffConfig } from './affiliate'
import { readAll } from './readAll'
import { BACKUP_TABLES, type Dump } from './restore'
import { supabase } from './supabase'
import type { Goal, Metric, Note, Objective, Period, PeriodKind, ScheduleSeries, Settings, Vision } from './types'

export type Table =
  | 'visions' | 'goals' | 'metrics'
  | 'periods' | 'objectives' | 'schedule_series' | 'key_results' | 'key_actions' | 'schedule_items' | 'observations' | 'next_actions' | 'validations'
  | 'kr_actuals' | 'plan_changes' | 'vision_items' | 'events'
  | 'aff_months' | 'aff_projects' | 'aff_entries' | 'aff_tallies' | 'push_subs' | 'push_sent'
  | 'notes' | 'settings'

function sb() {
  if (!supabase) throw new Error('Chưa cấu hình Supabase')
  return supabase
}
function must<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(viDbError(r.error.message))
  return r.data as T
}
export function viDbError(msg: string) {
  if (/function public\.restore_backup/.test(msg)) return 'Supabase chưa có hàm khôi phục: chạy 022_notes.sql trong SQL Editor rồi thử lại.'
  if (/^restore: /.test(msg)) return msg.replace(/^restore: /, 'Không khôi phục được: ')
  if (/goals_target_differs/.test(msg)) return 'Mục tiêu phải khác điểm xuất phát.'
  if (/goals_drop_needs_reason/.test(msg)) return 'Bỏ mục tiêu phải ghi lý do.'
  if (/change_lower_rule/.test(msg)) return 'Nhóm (a) "làm chưa đủ" không được hạ mục tiêu.'
  if (/aff_metric_check/.test(msg)) return 'Supabase chưa nhận loại số tự đếm này: chạy 018_aff_metrics_more.sql trong SQL Editor rồi thử lại.'
  if (/link_reason/.test(msg)) return 'Đánh dấu "liên quan" phải ghi lý do.'
  if (/override_reason/.test(msg)) return 'Chỉnh % tay phải ghi lý do.'
  if (/settings_thresholds/.test(msg)) return 'Ngưỡng đỏ phải nhỏ hơn ngưỡng đạt.'
  if (/settings_kr_range/.test(msg)) return 'Số KR tối đa phải ≥ số KR tối thiểu.'
  if (/Đã đủ 5 mục tiêu/.test(msg)) return msg
  if (/null value in column/.test(msg)) return 'Còn thiếu ô bắt buộc.'
  if (/permission denied/.test(msg)) return msg + ' (chạy lại các file SQL trong supabase/migrations)'
  if (/relation .* does not exist|schema cache/.test(msg)) return msg + ' (chưa chạy file SQL mới nhất trong supabase/migrations)'
  return msg
}
export const errMsg = (e: unknown) => (e instanceof Error ? e.message : String(e))

export async function insert<T>(table: Table, row: Record<string, unknown>): Promise<T> {
  return must(await sb().from(table).insert(row).select().single())
}
export async function update(table: Table, id: string, patch: Record<string, unknown>) {
  must(await sb().from(table).update(patch).eq('id', id))
}
export async function remove(table: Table, id: string) {
  must(await sb().from(table).delete().eq('id', id))
}
export async function listBy<T>(table: Table, col: string, val: string, order = 'sort'): Promise<T[]> {
  return must(await sb().from(table).select('*').eq(col, val).order(order).order('created_at'))
}
export async function listIn<T>(table: Table, col: string, vals: string[], order = 'sort'): Promise<T[]> {
  if (!vals.length) return []
  return must(await sb().from(table).select('*').in(col, vals).order(order).order('created_at'))
}

/* ---------- periods ---------- */
export async function getPeriod(uid: string, kind: PeriodKind, start: string): Promise<Period> {
  const found = must(await sb().from('periods').select('*').eq('kind', kind).eq('start_date', start).maybeSingle())
  if (found) return found as Period
  return must(
    await sb().from('periods').upsert({ user_id: uid, kind, start_date: start }, { onConflict: 'user_id,kind,start_date' }).select().single(),
  )
}
/** Chỉ đọc, không tạo kỳ mới. */
export async function findPeriods(kind: PeriodKind, from: string, to: string): Promise<Period[]> {
  return must(await sb().from('periods').select('*').eq('kind', kind).gte('start_date', from).lte('start_date', to).order('start_date'))
}

/* ---------- tiêu điểm O ---------- */
/** O duy nhất của kỳ Ngày/Tuần: lấy hoặc tạo. */
export async function getMainObjective(uid: string, periodId: string): Promise<Objective> {
  const found = must(await sb().from('objectives').select('*').eq('period_id', periodId).is('area', null).maybeSingle())
  if (found) return found as Objective
  return must(await sb().from('objectives').insert({ user_id: uid, period_id: periodId }).select().single())
}
/** O của các kỳ (chỉ đọc). */
export async function objectivesOf(periodIds: string[]): Promise<Objective[]> {
  if (!periodIds.length) return []
  return must(await sb().from('objectives').select('*').in('period_id', periodIds).order('sort'))
}

/* ---------- lịch lặp lại ---------- */
export async function seriesActiveOn(date: string): Promise<ScheduleSeries[]> {
  return must(await sb().from('schedule_series').select('*').lte('start_date', date).or(`end_date.is.null,end_date.gte.${date}`).order('time_from'))
}

/** Sự kiện & mốc quan trọng trong khoảng ngày (C7). */
export async function eventsBetween(from: string, to: string): Promise<import('./types').EventItem[]> {
  return must(await sb().from('events').select('*').gte('date', from).lte('date', to).order('date'))
}
export async function listAll<T>(table: Table, order = 'created_at'): Promise<T[]> {
  return must(await sb().from(table).select('*').order(order))
}
/** Kỳ dài (tháng/quý/năm/khởi động) chứa ngày `date`. */
export async function periodsCovering(date: string): Promise<Period[]> {
  return must(await sb().from('periods').select('*').in('kind', ['month', 'quarter', 'year', 'kickoff']).lte('start_date', date))
}

/** Chuỗi lặp có hiệu lực trong khoảng [from, to]. */
export async function seriesBetween(from: string, to: string): Promise<ScheduleSeries[]> {
  return must(await sb().from('schedule_series').select('*').lte('start_date', to).or(`end_date.is.null,end_date.gte.${from}`).order('time_from'))
}

/* ---------- tầng mục tiêu ưu tiên (bỏ ở giai đoạn Tầm nhìn, C12) ---------- */
export async function listVisions(): Promise<Vision[]> {
  return must(await sb().from('visions').select('*').order('target_year'))
}
export async function listGoals(): Promise<Goal[]> {
  return must(await sb().from('goals').select('*').order('created_at'))
}
export async function listMetrics(): Promise<Metric[]> {
  return must(await sb().from('metrics').select('*').order('created_at'))
}

/* ---------- settings ---------- */
export async function getSettings(uid: string): Promise<Settings> {
  const found = must(await sb().from('settings').select('*').maybeSingle())
  const out = (found ?? must(await sb().from('settings').upsert({ user_id: uid }, { onConflict: 'user_id' }).select().single())) as Settings
  if (out.okr_lock_time === undefined) throw new Error('Cài đặt thiếu cột okr_lock_time: chạy file supabase/migrations/012_okr_lock_morning.sql trong SQL Editor.')
  return out
}
export async function saveSettings(s: Settings): Promise<Settings> {
  const { user_id, ...rest } = s
  return must(await sb().from('settings').update({ ...rest, updated_at: new Date().toISOString() }).eq('user_id', user_id).select().single())
}

/* ---------- ghi chú ---------- */
/** Mới nhất trước, để quá giới hạn 1.000 dòng thì chỉ thiếu ghi chú cũ. */
export async function listNotes(): Promise<Note[]> {
  const r = await sb().from('notes').select('*').order('created_at', { ascending: false }).limit(1000)
  if (r.error && /schema cache|does not exist/i.test(r.error.message)) throw new Error('Supabase chưa có bảng ghi chú: chạy 022_notes.sql trong SQL Editor rồi tải lại trang.')
  return must(r) as Note[]
}

/* ---------- bản tin "Từ lần xem trước" ---------- */
export interface FeedRow {
  seen: unknown
  seen_at: string
}
/** 'missing' = chưa chạy file SQL 017: app vẫn chạy, chỉ thiếu bản tin. */
export async function getFeed(): Promise<FeedRow | null | 'missing'> {
  const r = await sb().from('feed_state').select('seen, seen_at').maybeSingle()
  if (r.error && /schema cache|does not exist/i.test(r.error.message)) return 'missing'
  return must(r) as FeedRow | null
}
/** Không đưa `seen_at` = chỉ bổ sung mốc cho KR mới, giữ giờ xem cũ. */
export async function saveFeed(uid: string, seen: unknown, seen_at?: string) {
  must(await sb().from('feed_state').upsert({ user_id: uid, seen, ...(seen_at ? { seen_at } : {}), updated_at: new Date().toISOString() }, { onConflict: 'user_id' }))
}

/* ---------- mô hình Affiliate ---------- */
export async function getAffConfig(uid: string): Promise<AffConfig> {
  const found = must(await sb().from('aff_config').select('*').maybeSingle())
  if (found) return found as AffConfig
  return must(await sb().from('aff_config').upsert({ user_id: uid }, { onConflict: 'user_id' }).select().single())
}
export async function saveAffConfig(c: AffConfig): Promise<AffConfig> {
  const { user_id, ...rest } = c
  return must(await sb().from('aff_config').update({ ...rest, updated_at: new Date().toISOString() }).eq('user_id', user_id).select().single())
}
export async function insertMany<T>(table: Table, rows: Record<string, unknown>[]): Promise<T[]> {
  if (!rows.length) return []
  return must(await sb().from(table).insert(rows).select())
}

/* ---------- xuất toàn bộ ---------- */
export async function exportAll() {
  const out: Record<string, unknown> = { exported_at: new Date().toISOString(), version: 5 }
  for (const t of BACKUP_TABLES) {
    const pk = t === 'settings' || t === 'aff_config' ? 'user_id' : 'id'
    out[t] = await readAll(async (from, to) => must(await sb().from(t).select('*').order(pk).range(from, to)) as unknown[])
  }
  return out
}

/** Thay toàn bộ dữ liệu của tài khoản đang đăng nhập (SPEC §16.1). Lỗi thì database tự huỷ, dữ liệu cũ còn nguyên. */
export async function restoreBackup(dump: Dump) {
  must(await sb().rpc('restore_backup', { p: dump }))
}
