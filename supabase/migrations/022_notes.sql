-- 022: Trang Ghi chú (SPEC §14, v0.23). Chạy sau 021. Chạy lại được. Không đổi dữ liệu đang có.
--  * notes: ghi chú nhanh. level 1 = thường, 2 = cần chú ý, 3 = gấp.
--    edited_at = lần sửa nội dung hoặc mức gần nhất. done_at = đã xử lý. sent_kind + sent_start = kỳ OKR đã nhận ghi chú này.
--  * restore_backup: như file 020, thêm bảng notes để khôi phục được cả ghi chú.

create table if not exists public.notes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users(id) on delete cascade,
  content     text not null check (btrim(content) <> ''),
  level       smallint not null default 1 check (level between 1 and 3),
  edited_at   timestamptz,
  done_at     timestamptz,
  sent_kind   text check (sent_kind in ('day', 'week', 'month', 'quarter')),
  sent_start  date,
  created_at  timestamptz not null default now()
);
create index if not exists notes_user_created on public.notes (user_id, created_at desc);
alter table public.notes enable row level security;
drop policy if exists notes_own on public.notes;
create policy notes_own on public.notes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.notes from anon;
grant select, insert, update, delete on public.notes to authenticated;

create or replace function public.restore_backup(p jsonb)
returns jsonb language plpgsql security invoker set search_path = public as $$
declare
  v_uid    uuid := auth.uid();
  -- Bảng cha đứng trước bảng con
  v_tables text[] := array['visions', 'goals', 'metrics', 'vision_items', 'periods', 'objectives', 'schedule_series', 'income_models',
                           'key_results', 'key_actions', 'kr_actuals', 'plan_changes', 'events', 'schedule_items', 'observations',
                           'next_actions', 'validations', 'settings', 'aff_config', 'aff_months', 'aff_projects', 'aff_entries', 'aff_tallies', 'notes'];
  v_rows   jsonb := '{}'::jsonb;
  v_counts jsonb := '{}'::jsonb;
  v_part   jsonb;
  v_t      text;
  v_i      int;
  v_n      int;
  v_cols   text;
  v_bad    text;
  v_late   text[];
  v_c      text;
begin
  if v_uid is null then raise exception 'restore: chưa đăng nhập'; end if;
  if p is null or jsonb_typeof(p) <> 'object' then raise exception 'restore: file không đúng định dạng'; end if;

  -- 1. Kiểm tra hết trước khi xoá
  foreach v_t in array v_tables loop
    if p ? v_t and jsonb_typeof(p -> v_t) <> 'array' then raise exception 'restore: bảng % không đúng định dạng', v_t; end if;
    -- Mọi dòng thuộc về tài khoản đang đăng nhập
    select coalesce(jsonb_agg(r || jsonb_build_object('user_id', v_uid)), '[]'::jsonb) into v_part
      from jsonb_array_elements(coalesce(p -> v_t, '[]'::jsonb)) r;
    v_rows := v_rows || jsonb_build_object(v_t, v_part);
    select string_agg(distinct k, ', ') into v_bad
      from jsonb_array_elements(v_rows -> v_t) r, jsonb_object_keys(r) k
     where not exists (select 1 from information_schema.columns c where c.table_schema = 'public' and c.table_name = v_t and c.column_name = k);
    if v_bad is not null then raise exception 'restore: bảng % chưa có cột % (chưa chạy file SQL mới nhất)', v_t, v_bad; end if;
  end loop;
  if jsonb_array_length(v_rows -> 'settings') <> 1 then raise exception 'restore: file phải có đúng 1 dòng cài đặt của tài khoản'; end if;

  perform pg_advisory_xact_lock(hashtext('restore_backup'), hashtext(v_uid::text));

  -- 2. Xoá dữ liệu cũ của tài khoản, bảng con trước
  for v_i in reverse array_length(v_tables, 1)..1 loop
    execute format('delete from public.%I where user_id = $1', v_tables[v_i]) using v_uid;
  end loop;

  -- 3. Nạp dòng. Liên kết tới bảng nạp sau (O → KR, lịch lặp → KR) tạm để trống
  for v_i in 1..array_length(v_tables, 1) loop
    v_t := v_tables[v_i];
    select coalesce(array_agg(a.attname::text), '{}') into v_late
      from pg_constraint f
      join pg_attribute a on a.attrelid = f.conrelid and a.attnum = f.conkey[1]
      join pg_class r on r.oid = f.confrelid
     where f.contype = 'f' and f.conrelid = format('public.%I', v_t)::regclass
       and r.relnamespace = 'public'::regnamespace and array_position(v_tables, r.relname::text) > v_i;
    select string_agg(distinct quote_ident(k), ', ') into v_cols
      from jsonb_array_elements(v_rows -> v_t) r, jsonb_object_keys(r) k where k <> all (v_late);
    v_n := 0;
    if v_cols is not null then
      execute format('insert into public.%I (%s) select %s from jsonb_populate_recordset(null::public.%I, $1)', v_t, v_cols, v_cols, v_t)
        using v_rows -> v_t;
      get diagnostics v_n = row_count;
    end if;
    v_counts := v_counts || jsonb_build_object(v_t, v_n);
  end loop;

  -- 4. Nối lại các liên kết đã để trống
  for v_i in 1..array_length(v_tables, 1) loop
    v_t := v_tables[v_i];
    for v_c in
      select a.attname
        from pg_constraint f
        join pg_attribute a on a.attrelid = f.conrelid and a.attnum = f.conkey[1]
        join pg_class r on r.oid = f.confrelid
       where f.contype = 'f' and f.conrelid = format('public.%I', v_t)::regclass
         and r.relnamespace = 'public'::regnamespace and array_position(v_tables, r.relname::text) > v_i
    loop
      execute format('update public.%I t set %I = s.%I from jsonb_populate_recordset(null::public.%I, $1) s
                      where t.id = s.id and t.user_id = $2 and s.%I is not null', v_t, v_c, v_c, v_t, v_c)
        using v_rows -> v_t, v_uid;
    end loop;
  end loop;

  return v_counts;
end $$;

revoke all on function public.restore_backup(jsonb) from public, anon;
grant execute on function public.restore_backup(jsonb) to authenticated;

notify pgrst, 'reload schema';

-- Kết quả phải là true, true.
select (select relrowsecurity from pg_class where oid = 'public.notes'::regclass) as ghi_chu_co_khoa_rieng,
       pg_get_functiondef('public.restore_backup(jsonb)'::regprocedure) like '%''notes''%' as khoi_phuc_co_ghi_chu;
