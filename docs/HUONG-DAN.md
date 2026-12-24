# Hướng dẫn dùng OKRs Kaizen

App lập mục tiêu từ **Tầm nhìn → Năm → Quý → Tháng → Tuần → Ngày** và rà lại bằng **Kaizen** ở mọi cấp. Mỗi cấp có 2 tab: **OKR** (kế hoạch) và **Kaizen** (nhìn lại).

> Quy tắc đầy đủ: `SPEC.md`. Mô hình Affiliate chi tiết: `docs/MO-HINH-AFFILIATE.md`. Trang này cũng có trong app: **Thêm → Hướng dẫn**.

---

## 1. Bắt đầu

### 1.1 Đăng nhập và thanh trên cùng
- Đăng nhập bằng email + mật khẩu. Đổi mật khẩu ở **Cài đặt → Tài khoản & sao lưu**.
- Thanh trên: **Tổng quan · Hôm nay · Ngày mai · Tuần · Tháng · Quý · Năm**. Màn khác nằm trong menu **Thêm**.
- **← Workspace** về trang Workspace. **Đăng xuất** ở cạnh đó.
- **Thẻ OKR trên Workspace**: đầu trang Workspace hiện O hôm nay, % và KA còn lại, bấm vào mở trang Hôm nay. Lần đầu bấm **Kết nối OKR** và đăng nhập đúng tài khoản nhận bản tin tối. Số cập nhật mỗi 30 phút, từ 6:00 đến 22:00.
- Dòng **Cập nhật lúc…**: app tự đọc lại số từ Research / Ads-Hub khi mở, khi quay lại app và mỗi 5 phút. Muốn có ngay thì bấm **Làm mới**. Dòng này chuyển vàng khi mất kết nối nguồn.
- Mọi ô **lưu tự động** khi gõ xong và bấm ra ngoài. Tab Kaizen của Tuần/Tháng/Quý có thêm nút **Lưu** để chắc chắn.
- **Cài như app trên điện thoại + thông báo nhắc giờ:** xem mục 1.2.

### 1.2 Cài app trên điện thoại & thông báo đẩy
Ba app (OKRs Kaizen, Ads Hub, Workspace) đều cài được như app và có thông báo đẩy tới cả khi đã đóng app.

| App | Địa chỉ (mở bằng Chrome) | Biểu tượng | Thông báo |
|---|---|---|---|
| OKRs Kaizen | buunq1977.github.io/okrs-kaizen | OKRs nền xanh dương | Nhắc giờ — **Thêm → Cài đặt → Nhắc giờ** |
| Ads Hub | ads-hub.buunq.workers.dev | AH nền cam | Đơn mới · Approved · Paid · Trạng thái đăng ký Research |
| Workspace | workspace.buunq.workers.dev | WS nền xanh đậm | Như Ads Hub (chỉ cần bật ở 1 trong 2) |

**Cài:** Chrome → mở địa chỉ → **📲 Cài app** (hoặc **⋮ → Cài đặt ứng dụng**). Icon có logo Chrome ở góc là lối tắt, chưa phải app: xoá đi rồi cài lại. App tự cập nhật.

**Nhắc giờ OKRs** (máy chủ Cloudflare kiểm tra mỗi 5 phút, không cần PC; giờ Việt Nam; mỗi nhắc 1 lần/ngày; đã làm thì không nhắc):

| Nhắc | Lúc nào (mặc định) | Khi nào gửi |
|---|---|---|
| 🌙 Chốt Kaizen hôm nay | giờ chốt Kaizen − nhắc trước (20:30) | Kaizen hôm nay chưa Xác nhận |
| ⏰ Sắp hết giờ chốt Kaizen | giờ chốt − 15 phút (21:45) | Vẫn chưa Xác nhận |
| ☀️ Chốt OKR hôm nay | hạn chốt OKR − 30 phút (07:30) | OKR hôm nay chưa chốt / chưa lập |
| 📅 Rà tuần | Chủ nhật 20:00 | Kaizen tuần chưa có bài học / nguyên nhân |
| 🗓️ Rà tháng / quý | Ngày cuối tháng 20:00 | Kaizen số liệu chưa quyết định đủ KR, chưa ghi lý do bỏ |
| 🎯 KR đạt đích · 🔴 KR chuyển đỏ | Trong vòng 30 phút sau khi số đổi, 6:00–22:00 | Mỗi KR tối đa 1 lần/ngày cho mỗi loại |
| 🌆 Bản tin tối | 20:00 (đổi ở Cài đặt → Nhắc giờ) | Ngày nào cũng gửi: % O, KA còn lại, KR đổi trong ngày |

Bật: **Cài đặt → Nhắc giờ → 🔔 Bật thông báo nhắc giờ** → Cho phép → trong ~5 phút có thông báo thử. Bỏ tick từng loại hoặc **Tắt trên máy này** ở cùng chỗ. Bấm thông báo mở đúng màn hình (Hôm nay / Tuần / Tháng).

### 1.3 Thiết lập lần đầu (làm 1 lần)
1. **Thêm → Tầm nhìn**: chọn ngày bắt đầu Năm 1, ghi mục tiêu từng năm kèm **điều kiện kiểm tra**.
2. **Thêm → Kỳ khởi động** (nếu bắt đầu giữa năm): 3 O theo 3 mảng, KR số, 1–2 dự án trọng tâm.
3. **Thêm → Mô hình thu nhập → Kết nối nguồn số**: đăng nhập Research và Ads-Hub bằng cùng email.
4. **Mô hình thu nhập → Cấu hình mô hình**: kiểm tra O năm 3 mức, ngân sách, phí, cổng, hệ số → **Lưu mô hình Affiliate**.
5. **Mô hình thu nhập → Kế hoạch Affiliate**: bấm **Tạo kế hoạch**, rồi **Chốt kế hoạch tháng**.
6. **Cài đặt**: xem lại giờ chốt, giờ nhắc, ngày nghỉ. Tải file nhắc lịch `.ics` để điện thoại báo giờ.

---

## 2. Nhịp dùng

| Khi nào | Vào đâu | Làm gì |
|---|---|---|
| Sáng, trước 08:00 | Hôm nay → tab OKR | Rà lại và **Chốt** OKR hôm nay (tự khoá lúc 08:00) |
| Trong ngày | Hôm nay | Tick KA, Check lịch, đếm search ở Sổ dự án |
| Tối, trước 22:00 | Hôm nay → tab Kaizen | Viết Kaizen, bấm **Xác nhận**; rồi **Ngày mai** → lập OKR |
| Chủ nhật hoặc thứ Hai | Tuần | Kaizen tuần + OKR tuần mới |
| Cuối / đầu tháng (3 ngày đầu) | Tháng + Mô hình thu nhập | Kaizen số liệu, chốt kế hoạch Affiliate, OKR tháng |
| Cuối / đầu quý | Quý | Rà KR, dự án trọng tâm, sửa kế hoạch năm (nếu cần) |
| 1–5/1 | Năm + Tầm nhìn | Rà Tầm nhìn, OKR năm |
| Bất cứ lúc nào | Tổng quan · Cây liên kết · Lịch sử Kaizen | Xem cảnh báo, tình trạng, tìm bài học cũ |

Giờ nhắc mặc định 20:30 (trước giờ chốt Kaizen 90 phút). Muốn nhận nhắc cả khi tắt app thì bật thông báo đẩy (mục 1.2).

---

## 3. Ngày (Hôm nay / Ngày mai)

Trang có 3 tab ghi rõ ngày: **Kaizen hôm trước · OKR hôm nay · Kaizen hôm nay**. Kaizen hôm trước chưa xác nhận thì trang mở sẵn tab đó. Bấm tab khác để xem nhanh mà không rời tab đang làm.

### 3.1 OKR ngày (7 bước)
1. **1a. Lịch cố định & cam kết**: bảng giờ, mỗi ô nhiều mục (Việc / Lời hứa / Lịch hẹn). **★ Cố định** = không dời (tô vàng). **↻ Lặp lại** = hằng ngày / theo thứ / ngày trong tháng. Mục lặp lại có thể gắn KR tháng để mỗi lần Check tự cộng số.
2. **1b. Quan sát**: vấn đề, nỗi đau, tồn đọng, cơ hội theo 3 mảng; mỗi ý ghi "Nếu không làm thì sao?". Ý chưa đóng hôm qua tự mang sang.
3. **2. Phân tích**: tô đậm việc giải quyết được trong ngày.
4. **3. Nguyên nhân lõi**: Tham · Sân · Si cho từng việc tô đậm.
5. **Tiêu điểm (O)**: 1 câu + số đo, bấm **Kiểm tra tiêu điểm** (6 tiêu chí), chọn KR/KA tuần mà O phục vụ.
6. **KR và KA**: 3 KR (tối đa 4), mỗi KR có danh sách KA để tick. Khối **Affiliate hôm nay** → **Lấy chỉ tiêu từ mô hình Affiliate** tạo 1 KR với KA Search / Đăng ký / Lên camp test: hiện số đã làm / chỉ tiêu (VD 1 / 2 = 50%, tính luôn vào % KR), tự tick khi đếm đủ.
7. **Chốt**: đủ điều kiện thì nút Chốt bật; thiếu vẫn chốt được nếu ghi lý do.

Sau 08:00 OKR tự khoá; sửa phải ghi lý do.

**Chế độ Làm việc**: OKR hôm nay chốt xong thì trang tự gọn lại, chỉ còn tiêu điểm O, KR và KA để tick, lịch sắp tới. Muốn xem lại 7 bước hoặc mở khoá thì bấm **Xem kế hoạch đầy đủ**.

**Mở nguồn**: KA tự đếm có mũi tên **↗** cạnh con số, bấm vào mở trang tương ứng ở Research hoặc Ads-Hub (tab mới).

### 3.2 Kaizen ngày (4 bước)
1. **Đo lường**: % thực thi (tự tính) và O đạt thực tế (nhập số hoặc chọn Đạt / Một phần / Chưa đạt). Lệch ≥ 30 điểm → app gợi ý "KR chọn chưa trúng O". Khối Affiliate hiện số đầu vào so với chỉ tiêu, cờ dừng/thắng.
2. **Nhật ký**: dòng Giờ | Đã làm gì | Kết quả, tự điền sẵn từ lịch và KA đã tick.
3. **Nguyên nhân** → **Bài học** (mỗi bài học gắn 1 từ khoá đỏ).
4. **Hành động tiếp theo**: chọn KR mới hoặc KA trong KR ngày mai, bấm **Chuyển vào kỳ tới**. Khuyến nghị tối đa 3.

Bấm **Xác nhận** trước 22:00 (cần nhật ký hoặc đánh giá + ≥ 1 bài học). Sau 22:00 vẫn xác nhận được nhưng ghi "trễ hạn". Đỏ 2 ngày liền mà chưa viết bài học thì khoá thêm KR/KA mới.

---

## 4. Tuần

- **OKR tuần**: cùng các bước như Ngày; lưới lịch T2 → CN; O tuần ghi đóng góp vào KR tháng nào và chỉ tiêu tuần (gợi ý sẵn); **Kiểm chứng 3 chiều** (trên xuống, chéo, dưới lên). Dải trên cùng có % O tháng, % O năm và chart tuần.
- **Kaizen tuần**: tổng hợp từ các ngày (từ khoá đỏ lặp lại nhiều nhất, bài học trùng), thực tế đóng góp KR tháng (KR tự đếm thì app hiện số, không cần nhập), hành động chuyển sang tuần sau. Bấm **Lưu** khi xong.
- **Mức tập trung x/7**: số ngày O ngày phục vụ O tuần (chỉ để xem).

---

## 5. Tháng, Quý, Năm, Kỳ khởi động

- **OKR**: Quan sát → Phân tích → Nguyên nhân lõi → **3 O** (Công việc/Tài chính · Mối quan hệ · Thân–Tâm–Trí) → KR số dạng **Từ → Đến, Hạn, Nguồn đo**. KR Công việc/Tài chính của Tháng có chỉ số dẫn trước và kế hoạch cộng dồn theo tuần.
- Khối **Mô hình Affiliate gợi ý** trong O Công việc/Tài chính → **Tạo N KR tự đếm** (Lên camp test, Search, Đăng ký, Camp thắng, Dự án đủ điều kiện scale, Lợi nhuận đã nhận). KR này tự đếm, không nhập tay.
- **+ Số tự đếm khác** (cùng khối): chọn số, nhập đích, bấm **Thêm KR**. Kế hoạch đã chốt thì ghi thêm lý do. App hiện sẵn số của kỳ này để anh dễ đặt đích.
  - Từ Ads-Hub: Chi phí Ads · Số đơn · Hoa hồng đã duyệt · ROAS (tính trên cả kỳ; đầu kỳ thường thấp vì đơn chưa duyệt).
  - Từ Workspace KQKD: Thực nhận PayPal (tiền về ví, không phải lợi nhuận) · Tiền nạp Ads gồm phí, thuế · Chi phí chung. Hai số sau là **trần chi**: giữ dưới trần tới hết kỳ là đạt, vượt là vàng hoặc đỏ.
- KR tự đếm có nút **Mở … ↗** để xem trang nguồn (Research, Ads-Hub, Ví PayPal, Nộp tiền, Chi phí chung). Research hiện trạng thái hiện tại nên số dự án ở đó có thể khác số OKR đếm theo ngày.
- **KR nhập tay cộng lên cấp trên**: chọn KR cha ở ô "Phân kỳ của KR quý/năm" và để **cùng đơn vị**, thì ghi số ở KR tháng là KR quý, KR năm tự tăng. Tháng nào đã có số từ KR con thì số ghi thẳng ở KR cha trong tháng đó không tính. KR chi phí, trần chi và ROAS không cộng lên.
- **Sự kiện & mốc quan trọng**: tự hiện xuống lịch Tuần/Ngày. **Dự án trọng tâm** (Quý, Kỳ khởi động).
- **Kaizen số liệu** (5 bước): Số liệu → Chẩn đoán (4 nhóm nguyên nhân) → Quyết định (Giữ · Tăng nỗ lực · Cắt phạm vi · Đổi cách làm · Dừng) → Bài học có số → Điều chỉnh. Khối **Phễu Affiliate đang nghẽn ở đâu** chỉ khâu nghẽn; nút **Ghi thành bài học có số**.
- **Điều chỉnh kế hoạch** có luật: thêm/nâng tự do trong trần KR; hạ đích ≤ 1 lần/KR/quý và không hạ khi nguyên nhân là "làm chưa đủ"; dừng ≤ 1 lần/quý; sửa ngoài buổi rà chờ 48 giờ. **Kế hoạch năm chỉ sửa ở Quý.**
- **Đường xu hướng** trên thẻ KR: nét liền là thực tế, nét đứt là kế hoạch. Rê chuột hoặc chạm để xem số từng ngày. Hiện khi KR có số ở ít nhất 2 ngày.
- Màu Tình trạng: đỏ < 70, vàng 70–89, xanh ≥ 90 (thực tế cộng dồn ÷ kế hoạch cộng dồn).

---

## 6. Sổ dự án (Thêm → Sổ dự án)

Danh sách lấy từ **Research** (đăng ký đã lên camp) và số tiền từ **Ads-Hub**. Chuyển bước dự án (đăng ký, duyệt link, lên camp) làm ở **Research**, không làm ở đây.

1. **Mục tiêu tuần & tháng**: số đã làm / chỉ tiêu (search, chọn, đăng ký, duyệt, test, thắng). Đỏ = chưa đạt, xanh = đạt.
2. **Đếm search**: mỗi lượt search bấm +1 / +5 / +10, chọn mô hình. Loại dự án nào thì chạm nhãn **loại vì…** (Hoa hồng thấp, CPC cao…).
3. **Cần xử lý**: dự án có cờ **cân nhắc dừng / nên dừng / chờ dùng thử / ứng viên thắng / đủ điều kiện scale**. Bấm dòng để xem vì sao: luật dừng (CPC, click/sale, trần tiền test), ROAS thực nhận, checklist scale (tick tay 4 ô: QS, IS, Lost IS, cap).
4. Muốn chạy quá maxtest: ghi **lý do mở rộng** → trần thành ×2.
5. **Dự án nhập tay**: dữ liệu cũ trước khi dùng Research, chỉ để xem và nhập bổ sung.

---

## 7. Mô hình thu nhập (Thêm → Mô hình thu nhập)

### 7.1 Tab Kế hoạch Affiliate
- **Anh đang ở Cổng N**: cổng tính từ số thật. Cổng 0 = tìm winner, mục tiêu 60 test/tháng; Cổng 1 mở ngân sách scale; Cổng 2 mở Tools AI + SaaS; Cổng 3 gợi ý team/AI.
- **Dải O năm**: 3 mức tối thiểu / mục tiêu / vươn tới, kịch bản 100 / 200 / 300 test ra 1 thắng.
- Dưới dải O năm: đầu vào của dự báo (ngân sách, maxtest, lợi nhuận 1 thắng giả định) và **trần sức người** (làm tay 15 test/tuần thì được bao nhiêu).
- **Nguồn lực & cảnh báo**: tháng không kịp, vượt công suất, vốn cần (gồm phí 5%, thuế 8%, quỹ cầu nối, dự phòng), **vốn ngoài cần bù** từng tháng và tổng tới tháng mục tiêu, ngân sách test tháng sau = lớn hơn trong sàn nhịp và 50% lợi nhuận đã nhận.
- **Chỉ tiêu Năm → Ngày**: ô có 2 số là "tối thiểu / mục tiêu".
- **Bảng phân bổ theo tháng**: sửa % Vật lý / % Tools AI / % SaaS (luôn cộng 100%: sửa 1 cột, cột cao nhất còn lại tự bù), ngân sách test (không thấp hơn sàn = nhịp 60 test × maxtest), mùa vụ, lợi nhuận mục tiêu, vốn ngoài (dòng nhỏ "cần …" là số phải bù; đỏ khi nhập chưa đủ). Gõ số rồi bấm ra ngoài là lưu.
- **Chốt kế hoạch tháng**: làm trong 3 ngày đầu tháng. Quá hạn chưa chốt thì app tự chốt.

### 7.2 Tab Cấu hình mô hình
Mục tiêu (O năm 3 mức, tháng đạt), ngân sách, phí, vốn, cổng, nhãn loại, hệ số 3 mô hình. **Chỉ sửa trong 3 ngày đầu tháng.** Khối **Số đo được từ Sổ dự án** có nút **Dùng số đo** khi đủ mẫu. Bấm **Lưu mô hình Affiliate**.

### 7.3 Tab Kết nối nguồn số
Đăng nhập Research (dùng chung cho số tiền ở Workspace KQKD) và Ads-Hub, xem lần đọc cuối và ngưỡng dùng chung (tỷ giá, maxtest, ROAS, Click/Sale, số đơn Winner). Ngưỡng này sửa ở Research / Ads-Hub, không sửa ở đây.

---

## 8. Tổng quan, Cây liên kết, Lịch sử Kaizen

- **Từ lần xem trước** (ở Tổng quan, dưới phần Tiến độ; ở Hôm nay là 1 dòng, bấm để mở): cho biết KR nào vừa đổi số, đạt đích, chuyển đỏ hay về đúng tiến độ, % O đổi bao nhiêu, KA nào app vừa tự tick. Bấm một dòng để mở đúng KR / KA đó. Xem xong bấm **Đã xem**: lần sau chỉ báo những gì đổi từ lúc này, trên mọi máy.
- **Tổng quan**: vòng tiến độ từng kỳ (bấm để mở kỳ đó), bản tin, **Cần xử lý** (3 việc gấp nhất, còn lại bấm Xem thêm), **Tổng kết tuần** so với tuần trước, bảng từng KR, 14 ngày gần nhất.
- **Ngày Kaizen liền**: số ngày liên tiếp bấm Xác nhận Kaizen đúng hạn. Xác nhận trễ hoặc bỏ một ngày thì đếm lại từ đầu; ngày nghỉ trong Cài đặt không làm đứt.
- **Cây liên kết**: Tầm nhìn → Năm → … → KA, màu theo tình trạng.
- **Lịch sử Kaizen**: tìm theo từ khoá đỏ, nhóm nguyên nhân, quyết định; xem từ khoá lặp lại nhiều nhất.
- Mỗi kỳ có nút **Excel** và **PDF** để xuất.

---

## 9. Cài đặt (Thêm → Cài đặt)

Chỉ cấu hình trang và hệ thống: Trang Ngày (số KR, khung giờ, lịch) · Kỷ luật & khoá (giờ chốt, chuỗi đỏ, ngày nghỉ) · Nhắc giờ (tải `.ics`) · Màu % Ngày/Tuần · Tháng · Quý · Năm (tình trạng, số KR, luật kích hoạt, điều chỉnh) · Tài khoản & sao lưu (đổi mật khẩu, tải toàn bộ dữ liệu JSON). Sửa xong bấm **Lưu cài đặt**.

---

## 10. Gặp sự cố

| Thấy gì | Làm gì |
|---|---|
| Dòng cập nhật màu vàng, hoặc KR tự đếm hiện "–" | Mô hình thu nhập → Kết nối nguồn số → đăng nhập lại |
| Không sửa được hệ số hay bảng phân bổ | Đã qua 3 ngày đầu tháng; chờ buổi rà đầu tháng sau |
| OKR ngày bị khoá | Đã qua 08:00; sửa phải ghi lý do |
| Không thêm được KR/KA mới | Đỏ nhiều ngày liền chưa viết bài học: viết bài học ở Kaizen |
| Màn báo thiếu bảng / cột | Chạy file SQL còn thiếu trong Supabase (README), rồi bấm Thử lại |
| Tổng quan báo bản tin "Từ lần xem trước" chưa bật | Chạy `017_feed_state.sql` trong Supabase SQL Editor rồi mở lại app |
| Bấm Thêm KR báo chưa nhận loại số này | Chạy `018_aff_metrics_more.sql` trong Supabase SQL Editor rồi thử lại |
| Sợ mất dữ liệu | Cài đặt → Tài khoản & sao lưu → tải JSON định kỳ |
| "Không thể cài đặt ứng dụng này" | Chrome còn bản cũ: kéo trang xuống tải lại 1–2 lần. Vẫn vậy: Chrome → ⋮ → Cài đặt → Cài đặt trang web → xoá dữ liệu trang (phải đăng nhập lại) |
| Icon có logo Chrome ở góc | Mới là lối tắt, chưa cài: xoá lối tắt, tải lại trang, bấm 📲 Cài app |
| Bật thông báo rồi mà không có thông báo thử | Đợi ~5 phút (máy chủ kiểm tra 5 phút/lần, không cần PC). Vẫn không: xem hàng dưới |
| Không nhận báo KR / bản tin tối, nhắc giờ vẫn có | Kiểm tra đã tick loại đó. Bản tin ghi "chưa đọc được" nguồn nào thì khoá đọc của nguồn đó hỏng hoặc bị thu hồi |
| "Thông báo bị chặn" / không nhận nhắc | Chrome → ⋮ → Cài đặt trang web → Thông báo → Cho phép; Android → Cài đặt → Ứng dụng → OKRs (hoặc Chrome) → Thông báo → Bật; Pin → Không giới hạn |
| Không nhận nhắc dù chưa làm | Nhắc chỉ gửi trong 30 phút sau giờ hẹn, 1 lần/ngày. Kiểm tra giờ nhắc ở Cài đặt → Nhắc giờ và loại nhắc đang tick |
