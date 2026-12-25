-- 020: Khôi phục dữ liệu từ bản sao lưu (SPEC §16.1). Chạy sau 019. Chạy lại được. Chạy file này KHÔNG đổi dữ liệu.
--  restore_backup(p): THAY TOÀN BỘ dữ liệu của tài khoản đang đăng nhập bằng dữ liệu trong p = { tên bảng: [dòng, ...] }.
--  * Chạy trong 1 giao dịch: lỗi ở bất kỳ bước nào thì huỷ hết, dữ liệu cũ còn nguyên.
--  * security invoker: vẫn chịu RLS, không đọc hay ghi được dữ liệu của tài khoản khác.
--  * Cột mới mà file cũ chưa có thì lấy giá trị mặc định. Cột có trong file mà database chưa có thì dừng, để không mất dữ liệu.
--  Thêm bảng mới vào app: thêm vào v_tables, BACKUP_TABLES (src/lib/restore.ts) và backup-template/backup.mjs.

create or replace function public.restore_backup(p jsonb)
returns jsonb language plpgsql security invoker set search_path = public as $$
declare
  v_uid    uuid := auth.uid();
  -- Bảng cha đứng trước bảng con
  v_tables text[] := array['visions', 'goals', 'metrics', 'vision_items', 'periods', 'objectives', 'schedule_series', 'income_models',
                           'key_results', 'key_actions', 'kr_actuals', 'plan_changes', 'events', 'schedule_items', 'observations',
                           'next_actions', 'validations', 'settings', 'aff_config', 'aff_months', 'aff_projects', 'aff_entries', 'aff_tallies'];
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
