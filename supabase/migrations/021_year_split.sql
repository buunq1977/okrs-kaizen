-- 021: Worker đọc thêm mốc quý của KR năm (SPEC §8.3), để bản tin tối tính kế hoạch năm giống app. Chạy sau 019. Chạy lại được.
-- Chỉ thay hàm push_num_read: thêm cột milestones vào danh sách KR. Không đổi dữ liệu, không đổi quyền.

-- Trả về null khi tài khoản chưa bật thông báo trên máy nào.
create or replace function public.push_num_read(p_key text, p_day date)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  u uuid; subs jsonb; ps uuid[]; ks uuid[]; ss uuid[]; ws uuid[];
begin
  if not public._push_key_ok(p_key) then raise exception 'khoá không hợp lệ' using errcode = '28000'; end if;
  u := public._push_key_user(p_key);
  if u is null then raise exception 'khoá chưa gắn tài khoản (xem cuối file 019)' using errcode = '28000'; end if;

  select jsonb_agg(jsonb_build_object('endpoint', endpoint, 'p256dh', p256dh, 'auth', auth_key, 'prefs', prefs)) into subs
  from public.push_subs where user_id = u;
  if subs is null then return null; end if;

  -- Kỳ đang chạy
  select coalesce(array_agg(id), '{}') into ps from public.periods
  where user_id = u and ((kind = 'day' and start_date = p_day)
     or (kind = 'month' and start_date = date_trunc('month', p_day)::date)
     or (kind = 'quarter' and start_date = date_trunc('quarter', p_day)::date)
     or (kind = 'year' and start_date = date_trunc('year', p_day)::date)
     or (kind = 'kickoff' and start_date <= p_day));
  -- KR của các kỳ đó + KR con 2 cấp (Năm ← Quý ← Tháng)
  with recursive t(id, lv) as (
    select k.id, 0 from public.key_results k where k.user_id = u and k.period_id = any (ps)
    union
    select k.id, t.lv + 1 from public.key_results k join t on k.parent_kr_id = t.id where k.user_id = u and t.lv < 2
  ) select coalesce(array_agg(distinct id), '{}') into ks from t;
  select coalesce(array_agg(distinct series_id), '{}') into ss from public.key_results where id = any (ks) and series_id is not null;
  select coalesce(array_agg(distinct period_id), '{}') into ws from public.objectives
  where user_id = u and contributes_kr_id = any (ks) and weekly_actual is not null;

  return jsonb_build_object(
    'subs', subs,
    'state', (select state from public.push_state where user_id = u),
    'rows', jsonb_build_object(
      'settings', (select to_jsonb(s) - 'user_id' from public.settings s where user_id = u),
      'periods', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'start_date', start_date, 'end_date', end_date)) from public.periods
                  where id = any (ps) or id = any (ws) or id in (select period_id from public.key_results where id = any (ks))), '[]'),
      'objectives', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'period_id', period_id, 'area', area, 'title', title, 'sort', sort, 'o_target', o_target,
                  'o_actual', o_actual, 'o_result', o_result, 'contributes_kr_id', contributes_kr_id, 'weekly_actual', weekly_actual) order by sort) from public.objectives
                  where user_id = u and (period_id = any (ps) or (contributes_kr_id = any (ks) and weekly_actual is not null))), '[]'),
      'krs', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'period_id', period_id, 'objective_id', objective_id, 'title', title, 'kind', kind, 'weight', weight,
                  'pct_override', pct_override, 'parent_kr_id', parent_kr_id, 'baseline', baseline, 'target', target, 'unit', unit, 'deadline', deadline,
                  'cumulative_plan', cumulative_plan, 'milestones', milestones, 'series_id', series_id, 'status', status, 'aff_metric', aff_metric, 'aff_model', aff_model) order by sort) from public.key_results
                  where id = any (ks)), '[]'),
      'kas', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'kr_id', a.kr_id, 'title', a.title, 'done', a.done, 'auto_ticked', a.auto_ticked, 'weight', a.weight,
                  'aff_metric', a.aff_metric, 'aff_target', a.aff_target) order by a.sort)
                  from public.key_actions a join public.key_results k on k.id = a.kr_id join public.periods p on p.id = k.period_id
                  where p.id = any (ps) and p.kind = 'day'), '[]'),
      'actuals', coalesce((select jsonb_agg(jsonb_build_object('kr_id', kr_id, 'date', date, 'value', value, 'note', '')) from public.kr_actuals where kr_id = any (ks)), '[]'),
      'series', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'increment', increment)) from public.schedule_series where id = any (ss)), '[]'),
      'items', coalesce((select jsonb_agg(jsonb_build_object('series_id', series_id, 'date', date, 'done', done, 'skipped', skipped)) from public.schedule_items
                  where series_id = any (ss) and done), '[]'),
      'cfg', (select to_jsonb(c) - 'user_id' from public.aff_config c where user_id = u),
      'projects', coalesce((select jsonb_agg(to_jsonb(x) - 'user_id' - 'note' - 'link') from public.aff_projects x where user_id = u), '[]'),
      'tallies', coalesce((select jsonb_agg(to_jsonb(x) - 'user_id') from public.aff_tallies x where user_id = u), '[]'),
      'entries', coalesce((select jsonb_agg(to_jsonb(x) - 'user_id' - 'note') from public.aff_entries x where user_id = u), '[]')));
end $$;
revoke all on function public.push_num_read(text, date) from public, authenticated;
grant execute on function public.push_num_read(text, date) to anon;
-- Vai trò anon mặc định chỉ được chạy ~3 giây (PostgREST áp cài đặt này cho lần gọi).
alter function public.push_num_read(text, date) set statement_timeout = '15s';

-- Kết quả phải là true.
select pg_get_functiondef('public.push_num_read(text, date)'::regprocedure) like '%''milestones'', milestones%' as da_them_moc_quy;
