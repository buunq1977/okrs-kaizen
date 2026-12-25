# Sao lưu tự động hằng ngày

Repo `okrs-kaizen` là public, nên bản sao lưu **không** được lưu ở đây. Làm như sau:

1. Tạo repo **private** mới, ví dụ `okrs-kaizen-backup`. Copy 2 file trong thư mục này sang, giữ đúng đường dẫn:
   - `backup.mjs` → `backup.mjs`
   - `backup.yml` → `.github/workflows/backup.yml`
2. Supabase OKR → **SQL Editor**, chạy một lần để khoá sao lưu đọc được các bảng (chạy lại không sao):
   ```sql
   grant usage on schema public to service_role;
   grant select on all tables in schema public to service_role;
   ```
3. Supabase OKR → **Settings → API Keys → Secret keys**, tạo khoá mới tên `backup` (dạng `sb_secret_...`).
4. Trong repo private: **Settings → Secrets and variables → Actions**, thêm:
   - `SUPABASE_URL`: Project URL của Supabase OKR
   - `SUPABASE_SECRET_KEY`: khoá vừa tạo ở bước 3
5. Vào tab **Actions → Daily backup → Run workflow** để chạy thử. File `backups/YYYY-MM-DD.json` sẽ xuất hiện trong repo.

⚠️ Khoá `sb_secret_...` bỏ qua mọi RLS, đọc và ghi được toàn bộ dữ liệu. **Chỉ** đặt nó trong secret của repo private, không bao giờ đặt vào repo `okrs-kaizen`, chat hay gửi cho ai. Lộ thì xoá khoá đó trong Supabase và tạo khoá mới, app không bị ảnh hưởng.

Không dùng khoá cũ `service_role` (`eyJ...`): Supabase ngừng hỗ trợ từ đầu 2027.

Bản sao lưu giữ 60 ngày gần nhất, cũ hơn tự xoá. Không gồm các bảng thông báo và bản tin (SPEC §16) vì không phải dữ liệu kế hoạch.
Thêm bảng mới vào app thì thêm tên bảng vào `backup.mjs`, `BACKUP_TABLES` (`src/lib/restore.ts`) và hàm `restore_backup` (migration mới), rồi copy lại `backup.mjs` sang repo private.

**Khôi phục:** tải file trong `backups/` về máy, mở app → Cài đặt → Tài khoản & sao lưu → **Khôi phục từ file (JSON)** (SPEC §16.1).
