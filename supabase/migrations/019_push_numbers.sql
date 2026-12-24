-- 019: Thông báo theo số (SPEC §13.1). Chạy sau 016 và 018. Chạy lại được.
--  * push_keys.user_id : khoá của Worker chỉ đọc được dữ liệu của ĐÚNG 1 tài khoản. App là web công khai, còn Worker đọc
--                        được tiền ở KQKD / Ads-Hub, nên không tài khoản nào khác được nhận các số này.
--  * push_state        : số ở lần đọc trước (để biết KR vừa đạt / vừa đỏ) và số đầu ngày (cho bản tin tối).
--  * push_num_read     : Worker đọc O, KR, KA hôm nay và số thực tế. push_num_save: ghi lại push_state.
--  Nhắc giờ (push_due) giữ nguyên.

alter table public.push_keys add column if not exists user_id uuid references auth.users(id) on delete cascade;

alter table public.settings add column if not exists push_digest_time time not null default '20:00';
alter table public.settings drop constraint if exists settings_push_digest_check;
alter table public.settings add constraint settings_push_digest_check
  check (push_digest_time between '06:00' and '22:00' and extract(minute from push_digest_time) in (0, 30) and extract(second from push_digest_time) = 0);

alter table public.push_subs alter column prefs
  set default '{"kaizen": true, "kaizen_final": true, "okr": true, "week": true, "month": true, "kr_hit": true, "kr_red": true, "digest": true}'::jsonb;

create table if not exists public.push_state (
  user_id    uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  state      jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.push_state enable row level security;
drop policy if exists push_state_own on public.push_state;
create policy push_state_own on public.push_state for select to authenticated using (user_id = auth.uid());
revoke all on public.push_state from anon, authenticated;
grant select on public.push_state to authenticated;   -- chỉ Worker ghi, qua push_num_save

create or replace function public._push_key_user(p_key text)
returns uuid language sql stable security definer set search_path = public as $$
  select user_id from public.push_keys where key_hash = encode(sha256(convert_to(coalesce(p_key, ''), 'UTF8')), 'hex')
$$;
revoke all on function public._push_key_user(text) from public, anon, authenticated;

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
                  'cumulative_plan', cumulative_plan, 'series_id', series_id, 'status', status, 'aff_metric', aff_metric, 'aff_model', aff_model) order by sort) from public.key_results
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

create or replace function public.push_num_save(p_key text, p_state jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare u uuid;
begin
  if not public._push_key_ok(p_key) then raise exception 'khoá không hợp lệ' using errcode = '28000'; end if;
  u := public._push_key_user(p_key);
  if u is null then raise exception 'khoá chưa gắn tài khoản (xem cuối file 019)' using errcode = '28000'; end if;
  insert into public.push_state (user_id, state) values (u, p_state)
  on conflict (user_id) do update set state = excluded.state, updated_at = now();
end $$;
revoke all on function public.push_num_save(text, jsonb) from public, authenticated;
grant execute on function public.push_num_save(text, jsonb) to anon;

-- Gắn khoá Worker với tài khoản: tự làm khi database chỉ có đúng 1 tài khoản.
update public.push_keys set user_id = (select id from auth.users limit 1)
where user_id is null and (select count(*) from auth.users) = 1;

-- Kết quả phải là "đã gắn". Nếu là "CHƯA gắn": có nhiều tài khoản, chạy thêm dòng dưới với email đăng nhập OKR của anh:
--   update public.push_keys set user_id = (select id from auth.users where email = 'EMAIL_CUA_ANH');
select coalesce(label, 'khoá Worker') as khoa, case when user_id is null then 'CHƯA gắn tài khoản' else 'đã gắn tài khoản' end as trang_thai from public.push_keys;
