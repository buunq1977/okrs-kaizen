-- 017: Bản tin "Từ lần xem trước" (SPEC §14, v0.4). Chạy sau 016. Chạy lại được.
--  * feed_state : 1 dòng / người. `seen` = số của từng O, KR, KA ở lần bấm "Đã xem" gần nhất.
--    App so số hiện tại với `seen` để biết cái gì vừa đổi, nên không lưu nhật ký riêng và máy nào cũng thấy giống nhau.
--  Chưa chạy file này thì app vẫn dùng bình thường, chỉ thiếu bản tin.

create table if not exists public.feed_state (
  user_id     uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  seen        jsonb not null default '{}'::jsonb,
  seen_at     timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.feed_state enable row level security;
drop policy if exists feed_state_own on public.feed_state;
create policy feed_state_own on public.feed_state for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.feed_state to authenticated;

notify pgrst, 'reload schema';
