# SPEC v0: OKR + Kaizen · Tầm nhìn → Năm → Quý → Tháng → Tuần → Ngày

> **Bản gốc v0, chốt ngày 19/11/2026.** Mô tả đúng app đang chạy tại https://buunq1977.github.io/okrs-kaizen/. Từ đây mọi thay đổi sửa thẳng vào file này và ghi vào §20 (v0.1, v0.2…).
> Mọi ngưỡng ở §15 là **cài đặt**, không hard-code. Ngôn ngữ giao diện: tiếng Việt.
> Ký hiệu: **[Mặc định]** = giá trị Claude đề xuất, Luca đã duyệt, đổi được.
> Tài liệu kèm theo: `docs/MO-HINH-AFFILIATE.md` (chi tiết §9) · `docs/HUONG-DAN.md` (hướng dẫn dùng, cũng là trang **Thêm → Hướng dẫn** trong app).

---

## 0. Phiên bản và cách cập nhật

- **v0 (19/11/2026)** gộp spec v3 ngày 04/11/2026 (các thay đổi C1–C21), mô hình thu nhập Affiliate Global (mô hình 2, 18–19/11) và màn hình đã xây. Các spec cũ (v0.1, v1, v2, v3) không dùng nữa; bản cũ còn trong lịch sử git của repo.
- Muốn đổi quy tắc: Luca duyệt trước, rồi sửa đúng mục trong file này, thêm 1 dòng ở §20 (phiên bản, ngày, mục sửa, lý do). Không tạo file spec mới.
- Code phải khớp spec. Thấy lệch thì sửa một trong hai và ghi lại ở §20.

---

## 1. Mục đích và nguyên tắc

Đi từ **tầm nhìn dài hạn** xuống **việc hôm nay**, và đo ngược từ hôm nay lên tầm nhìn.

- **Vòng ngắn (Ngày, Tuần):** OKR hoạt động + Kaizen nhật ký/nguyên nhân. Mục đích: kỷ luật hằng ngày.
- **Vòng dài (Tháng, Quý, Năm, Tầm nhìn):** OKR bằng số + Kaizen số liệu. Mục đích: kiểm soát tiến độ, chống trì hoãn.

Nguyên tắc:
1. **Từ trên xuống:** lập Tầm nhìn → Năm → Quý → Tháng → Tuần → Ngày. Cấp dưới chọn phục vụ cấp trên. Không cộng ngược cứng nhắc từ dưới lên.
2. **Ép đúng quy trình** bằng thứ tự bước và tiêu chí kiểm tra, không chỉ là sổ ghi chú.
3. **Gợi ý thay vì cấm** ở các liên kết giữa cấp. **Chặn** chỉ ở "Chốt kế hoạch" khi thiếu ô bắt buộc (cho bỏ qua kèm lý do).
4. **Ít nhập lại:** cái gì đã có thì mang sang, người dùng chỉ sửa.

---

## 2. Thuật ngữ

| Thuật ngữ | Nghĩa |
|---|---|
| **O / Tiêu điểm** | Mục tiêu chính của kỳ. Ngày, Tuần: 1 O. Tháng, Quý, Năm: 3 O theo 3 mảng. |
| **KR** | Ngày/Tuần: hạng mục để hoàn thành O (đo bằng tick KA). Tháng+: **con số** Từ → Đến, Hạn, Nguồn đo. |
| **KA** | Hành động cụ thể, bắt đầu bằng động từ, có ô tick. Luôn là cấp dưới của **một** KR. |
| **3 mảng** | Công việc/Tài chính (CV/TC) · Mối quan hệ (MQH) · Thân–Tâm–Trí (TTT). |
| **% thực thi** | % tính từ KA/KR đã tick. |
| **% O thực tế** | Mức đạt của chính O, đo trực tiếp ở bước Đo lường của Kaizen. |
| **Mức tập trung** | Số ngày trong tuần có O ngày phục vụ O tuần. Chỉ là thông tin. |
| **Chỉ số kết quả / dẫn trước** | Lagging (cái muốn đạt) / leading (việc làm hằng ngày dẫn tới kết quả). |
| **Nhịp độ chia ngược** | Từ đích tính ra việc phải làm mỗi tuần/ngày (§9, §8.5). |
| **Kế hoạch cộng dồn** | Số lẽ ra phải đạt tính đến hôm nay. |
| **Tình trạng (TT)** | Thực tế cộng dồn / kế hoạch cộng dồn đến hôm nay. |
| **Phiên bản kế hoạch** | Bản gốc và các bản điều chỉnh, luôn so với bản gốc. |
| **Mục cố định** | Lịch không dời được, tô vàng. |
| **Mục lặp lại** | Lịch tự xuất hiện theo chu kỳ (ngày / thứ trong tuần / ngày trong tháng). |

---

## 3. Chuỗi các cấp và liên kết

```
TẦM NHÌN (3–10 năm)   mục tiêu theo năm + điều kiện kiểm tra
  └─ NĂM      3 O (CV/TC, MQH, TTT) · KR số (CV/TC ≥ 3, MQH/TTT 1–2) · mỗi KR chia 4 mốc quý hoặc 12 mốc tháng
      └─ QUÝ  3 O · KR lấy từ mốc quý · 1–2 dự án trọng tâm · nơi DUY NHẤT sửa kế hoạch năm
          └─ THÁNG  3 O · KR số (KR CV/TC có 4 phần §8.4) · KA tuỳ chọn
              └─ TUẦN   1 O → 3 KR → KA · O tuần ghi "đóng góp vào KR tháng" + chỉ tiêu tuần
                  └─ NGÀY   1 O → 3 KR → KA · O ngày chọn phục vụ 1 KR hoặc 1 KA tuần
```

### 3.1 Kiểu liên kết

| Liên kết | Cách làm | Bắt buộc? |
|---|---|---|
| **Ngày → Tuần** | O ngày chọn **"phục vụ"** 1 KR hoặc 1 KA của tuần (chọn từ danh sách). Gắn vào KA thì KA tuần **tự tick** khi % O ngày đạt ngưỡng đạt (mặc định 80%), sửa tay được. | Khuyến nghị. Hiện **Mức tập trung x/7**, không cảnh báo đỏ. |
| **Tuần → Tháng** | O tuần ghi: **đóng góp vào KR tháng nào** + **chỉ tiêu tuần** (gợi ý sẵn từ kế hoạch cộng dồn/nhịp độ). Kaizen tuần ghi **thực tế tuần**, cộng vào KR tháng nếu bật liên kết. **KR tự đếm** (từ Research / Ads-Hub, hoặc từ lịch lặp lại) không cộng thêm số này, để không đếm trùng. Tuần cắt ngang 2 tháng: ghi vào ngày cuối của tháng chứa tuần đó. | Khuyến nghị. |
| **Lịch lặp lại → KR tháng** | Mục lặp lại (VD "Chạy bộ 5km") gắn 1 KR tháng (thường MQH/TTT). Mỗi lần Check ở Ngày cộng giá trị (mặc định +1) vào thực tế KR. | Tuỳ chọn. |
| **Tháng → Quý → Năm → Tầm nhìn** | KR tháng là phân kỳ của KR quý, KR quý là mốc của KR năm (`parent_kr_id`). % tính từ số thực tế, **không lấy trung bình từ cấp dưới**. KR cha **nhập tay** tự cộng số thực tế từ KR con đã gắn, nếu **cùng đơn vị**; tháng nào đã có số từ KR con thì không tính số ghi thẳng ở KR cha trong tháng đó. Có KR con chưa đọc được nguồn thì KR cha hiện "–". | Khi lập Tháng, KR CV/TC nên có cha là KR quý. |

- **Tuần thuộc tháng** theo ngày thứ Năm của tuần (chuẩn ISO). **[Mặc định]**
- Không có quy tắc 60%, không có cờ "KR liên quan O" ở Ngày.

---

## 4. Tiêu chí kiểm tra

### 4.1 Tiêu điểm O (mọi cấp): 6 tiêu chí + nút "Kiểm tra tiêu điểm"

| Ô | Câu hỏi | Kiểm tự động |
|---|---|---|
| S | Tất cả đều hiểu? | Không |
| M | Đo lường được? | Tick M bắt buộc có **số đo O** (ô riêng). Thiếu thì cảnh báo, không cho tick khi bấm "Kiểm tra". |
| A | Khả thi? | Ngày: nhắc nếu lịch cố định đã kín > 80% khung giờ. **[Mặc định]** |
| R | Quan trọng nhất? | Nhãn gợi ý: "Quan trọng nhất trong các việc làm được kỳ này để đạt O cấp trên". |
| T | Thời gian rõ ràng? | Ngày/Tuần: mặc định hết kỳ. Tháng+: lấy theo hạn KR. |
| KR→O | Các KR đạt thì O có đạt không? | Chỉ tick được khi đã có đủ số KR tối thiểu. |

Nút **"Kiểm tra tiêu điểm"** mở lần lượt 6 câu, mỗi câu có giải thích ngắn và 1 ví dụ đúng/sai. Tick xong thì đóng.

### 4.2 KR Ngày/Tuần
- 5 ô S-M-A-R-T cho từng KR. Tick M thì phải có số đo.
- Câu kiểm cuối khối: *"Hoàn thành các KA này thì KR có đạt không? Còn làm gì nữa để KR đạt trọn vẹn?"* kèm nút **+ Thêm KA**.
- Gợi ý (không chặn): KR bắt đầu bằng động từ hành động → nhắc viết lại thành kết quả.

### 4.3 KR Tháng/Quý/Năm (mẫu số)

```
Từ [hiện tại] → [đích] trước [ngày] · Nguồn đo: [nguồn]
```

Thiếu bất kỳ trường nào thì **không cho chốt**. 3 câu kiểm:
1. Có con số (bắt đầu và đích) không?
2. Có hạn và nguồn đo không?
3. Nếu tất cả KR của O đạt thì O có đạt không?

### 4.4 Tầm nhìn
Mỗi mục tiêu năm phải có **Điều kiện kiểm tra** (kiểm chứng được). Chưa điền thì hiện **"chưa hợp lệ"**. App không tự đặt con số.

### 4.5 Chốt kế hoạch

| Cấp | Điều kiện bật nút Chốt |
|---|---|
| Ngày, Tuần | O đủ 6 tiêu chí · ≥ 3 KR (tối đa 4) · mỗi KR đủ 5 SMART |
| Tháng, Quý, Năm | Đủ 3 O · O CV/TC ≥ 3 KR, O MQH và O TTT mỗi O ≥ 1 KR · mọi KR đủ Từ–Đến–Hạn–Nguồn · O năm có nhãn "thụ động" thì có ≥ 1 KR đội ngũ |

Chưa đủ vẫn chốt được nếu **ghi lý do**.

**Kỷ luật (cài đặt, mặc định bật):**
- Kế hoạch (OKR) ngày D tự khoá lúc 08:00 ngày D. Sửa sau giờ khoá phải ghi lý do.
- Kaizen ngày D chốt trước 22:00 ngày D bằng nút Xác nhận; xác nhận sau 22:00 vẫn được nhưng ghi "trễ hạn".
- Đỏ 2 ngày làm việc liền (% O ngày < ngưỡng đỏ hoặc không lập O) mà chưa viết Bài học → không thêm KR/KA mới cho đến khi viết.

---

## 5. OKR Ngày (7 bước)

Dạng wizard: bước sau mở khi bước trước có nội dung tối thiểu.

**Dải cấp trên** (hiện trước bước 5): % O tuần · % 3 O tháng (O CV/TC nổi bật, kèm Tình trạng) · % O năm.

| Bước | Tên | Nội dung |
|---|---|---|
| 1 | **1a. Lịch cố định & cam kết** | Bảng giờ 04:30–22:30, 2 cột (Sáng / Chiều–Tối). Mỗi ô giờ chứa **nhiều mục**: nội dung · loại (Việc / Lời hứa / Lịch hẹn) · với ai · Check. Thuộc tính **Cố định** (tô vàng). Thuộc tính **Lặp lại**: hằng ngày / các thứ trong tuần / ngày X hằng tháng; ngày bắt đầu và kết thúc; sửa 1 lần hay cả chuỗi. Gắn KR tháng (tuỳ chọn). Có thêm danh sách **"Lời hứa chưa có giờ"**. Sự kiện & mốc từ Tháng/Quý/Năm rơi vào ngày này tự hiện (nhãn nguồn). Cách dùng 2 thuộc tính: xem §5.1. |
| 2 | **1b. Quan sát** | 3 cột: CV/TC · MQH · TTT. Mỗi ý có ô **"Nếu không làm thì sao?"**, bỏ trống thì cảnh báo. **Mang sang:** ý chưa đóng của hôm qua/tuần này hiện sẵn, nhãn "từ hôm qua"; người dùng giữ, sửa hoặc đóng. |
| 3 | **2. Phân tích** | Nhóm theo 3 mảng. Tô đậm việc đủ nhân duyên giải quyết trong ngày. |
| 4 | **3. Nguyên nhân lõi** | Với từng việc tô đậm: Tham · Sân · Si + câu kiểm *"Giải quyết nguyên nhân này thì vấn đề có hết không?"*. Nhắc quy tắc dừng: tới nguyên nhân đổi được bằng 1 hành động cụ thể. |
| 5 | **Tiêu điểm O** | 1 câu · số đo O · 6 tiêu chí + nút Kiểm tra · chọn **phục vụ KR/KA tuần**. Hiện lại nguyên nhân ở bước 4 để O xử lý gốc, không xử lý triệu chứng. |
| 6 | **KR1–KR3** | Mặc định 3 KR, tối đa 4 (cài đặt). Mỗi KR: SMART, số đo. |
| 7 | **KA dưới từng KR** | Mỗi KR là một khối riêng có danh sách KA của nó, thụt lề rõ. Tick hoàn thành. |

### 5.1 Cố định và Lặp lại (2 công tắc độc lập)

| | Không lặp | Lặp lại |
|---|---|---|
| **Không cố định** | Việc thường, dời được | Thói quen dời giờ được (VD đọc sách 20 phút) |
| **Cố định (tô vàng)** | Lịch hẹn 1 lần không dời (VD hẹn khách 14:00 thứ Năm 13/11) | Lịch cứng hằng tuần (VD gọi Phonetem 09:30 T2–T6) |

- Lặp lại: hằng ngày / các thứ trong tuần / ngày X hằng tháng, có ngày kết thúc. Sửa: hỏi "chỉ lần này" hay "cả chuỗi".
- Gắn KR tháng: VD "Chạy bộ 5km 16:30, hằng ngày" gắn KR TTT "Chạy 20 buổi/tháng"; mỗi Check ở Ngày cộng +1 vào thực tế KR.

---

## 6. Kaizen Ngày (4 bước)

| Bước | Tên | Nội dung |
|---|---|---|
| 1 | **Đo lường** | **% thực thi** lấy tự động từ KR/KA. **O đạt thực tế:** nhập số đo O thực tế (nếu O có số), hoặc chọn Đạt / Một phần / Chưa đạt (= 100 / 50 / 0). Lệch ≥ 30 điểm giữa 2 số → gợi ý từ khoá "KR chọn chưa trúng O" ở bước 2b. **[Mặc định: 30 điểm]** Ô đánh giá ngắn. |
| 2a | **Nhật ký** | Bảng dòng **Giờ \| Đã làm gì \| Kết quả**, không chia buổi. Tự điền sẵn dòng từ lịch giờ và KA đã tick, người dùng ghi Kết quả và thêm dòng. Chỉ ghi sự thật, có giờ và số liệu. |
| 2b | **Nguyên nhân % tiêu điểm** | Nguyên nhân của cả thành công lẫn thất bại, tới tận cùng, dừng ở nguyên nhân đổi được bằng 1 hành động. Bôi đỏ từ khoá. |
| 3 | **Bài học** | Mỗi bài học gắn 1 từ khoá đỏ, có ô "Dấu hiệu nhận biết". |
| 4 | **Hành động tiếp theo** | SMART + tiêu chí 6 "Đưa được vào OKR kỳ tới". Nút **Chuyển thành KR/KA ngày mai** (bản nháp). Khuyến nghị tối đa 3/ngày. |

Cuối bản, chữ đỏ: *Bản Kaizen đã cụ thể chưa? Bạn hài lòng chưa? Chưa thì chỗ nào? Ai có thể giúp? Liên hệ tham vấn ngay.* Kèm ô ghi tên người.

**% dùng cho màu và chuỗi đỏ:** dùng % O thực tế nếu đã nhập, chưa nhập thì dùng % thực thi.

---

## 7. OKR Tuần + Kaizen Tuần

**OKR Tuần** dùng cùng 7 bước như Ngày, khác ở các điểm sau:
- **Dải cấp trên + chart** (trước bước 5):
  - % 3 O tháng và % O năm.
  - Chart cột: % các tuần trong tháng.
  - Chart đường: kế hoạch cộng dồn so với thực tế của KR CV/TC tháng.
- **1a:** lưới T2 → CN × Sáng/Chiều/Tối. Tự hiện mục cố định và mục lặp lại của các ngày.
- **O tuần:** 6 tiêu chí + **đóng góp vào KR tháng nào + chỉ tiêu tuần** (gợi ý sẵn).
- **3 KR → KA** riêng của tuần. KR/KA tuần là thứ O ngày chọn để phục vụ.
- **Kiểm chứng 3 chiều** (§12).
- **Mức tập trung x/7**: hiện như thông tin.

**Kaizen Tuần** dùng cùng 4 bước như Ngày, khác ở các điểm sau:
- Đo lường: % thực thi tuần (trung bình KR tuần) + O tuần thực tế + **thực tế đóng góp KR tháng** (số).
- Nhật ký: dòng **Ngày \| Đã làm gì \| Kết quả**, tự điền từ O và % từng ngày.
- Nguyên nhân: gợi ý sẵn **từ khoá đỏ lặp lại nhiều nhất** trong tuần và bài học trùng. Người dùng chỉnh lại, không nhập từ đầu.
- Hành động chuyển vào KR/KA tuần sau.
- Nếu luật kích hoạt (§11.3) đang bật cho KR tháng: bắt buộc chọn quyết định ngay trong Kaizen tuần.

**Chu kỳ:** Chủ nhật hoặc thứ Hai.

---

## 8. OKR Tháng, Quý, Năm, Tầm nhìn

### 8.1 Quy trình chung (Tháng, Quý, Năm)
1. **Quan sát** 3 mảng, mỗi ý có "Nếu không làm thì sao?". Mang sang từ kỳ trước.
2. **Phân tích**: tô đậm.
3. **Nguyên nhân lõi**: Tham–Sân–Si.
4. **3 O** theo 3 mảng, mỗi O có 6 tiêu chí.
5. **KR số** (§4.3): CV/TC ≥ 3, MQH và TTT mỗi O 1–2. KA tuỳ chọn.
6. **Kiểm chứng** (Tháng, Quý) bằng bảng số liệu.
7. **Sự kiện & mốc quan trọng** (tuỳ chọn): danh sách {ngày, giờ (nếu có), tên, với ai, loại: lịch hẹn / deadline / sự kiện / lời hứa, gắn O}. Tự hiện xuống lưới Tuần và bảng giờ Ngày khi đến tuần/ngày đó.

Không có lưới giờ, không có nhật ký. Kaizen dùng **Kaizen số liệu** (§11).

### 8.2 Tầm nhìn (rà 1 lần/năm)
- Bảng gồm: Năm thứ · Mục tiêu · **Điều kiện kiểm tra** (bắt buộc) · trạng thái hợp lệ.
- Người dùng chọn **ngày bắt đầu Năm 1**.
- **Kỳ khởi động:** nếu bắt đầu giữa năm (VD 04/11/2026), phần còn lại của năm là kỳ khởi động dùng cấu trúc Quý (3 O, KR số, dự án trọng tâm). Chu kỳ năm chuẩn bắt đầu từ cửa sổ 1–5/1 năm sau.
- **Đổi thời gian kỳ khởi động:** chọn ngày bắt đầu kỳ và ngày bắt đầu Năm 1, kỳ kết thúc ngay trước Năm 1. Đích KR giữ nguyên; hạn nằm ngoài kỳ mới dời về cuối kỳ, mốc kế hoạch chia lại khi số mốc đổi. Kế hoạch đã chốt thì phải ghi lý do, và kéo dài kỳ không tự lùi hạn KR.

| Năm | Mục tiêu (ví dụ người dùng nhập) | Điều kiện kiểm tra |
|---|---|---|
| 1 | Thu nhập bằng lương + hệ thống chạy ổn định | Hệ thống tạo ≥ [X]/tháng liên tục [3] tháng; tôi ≤ [Y] giờ/tuần |
| 2 | Thu nhập thụ động 200.000 USD/năm | Nghỉ 90 ngày, thu nhập giữ ≥ [Z]% |
| 3 | 500.000 USD/năm | Nhân bản bằng [đòn bẩy]: số người, thu nhập/người, tỷ lệ giữ chân |

### 8.3 Năm
- 3 O gắn mục tiêu Năm trong Tầm nhìn.
- Mỗi KR chia ngược thành **4 mốc quý** hoặc **12 mốc tháng** (số), theo cài đặt "Chia KR năm theo" (§15).
- Kế hoạch cộng dồn, Tình trạng và đường xu hướng của KR năm chạy theo các mốc này, nội suy giữa 2 mốc; đúng hạn là đủ đích. Chưa có mốc loại đang chọn thì dùng mốc loại kia; chưa có mốc nào thì là đường thẳng tới hạn. Đổi cài đặt không xoá mốc đã nhập.
- KR thu nhập phải kèm **Mô hình thu nhập** (§9).
- O có nhãn **"thụ động"** → bắt buộc ≥ 1 KR về **đội ngũ tự vận hành** (VD % thu nhập đến từ người mình không trực tiếp làm cùng).

### 8.4 Quý (cấp điều chỉnh)
- 3 O; KR lấy từ mốc quý của năm.
- Chọn **1–2 dự án trọng tâm**, còn lại là việc nền.
- **Nơi duy nhất được sửa kế hoạch năm.** Mỗi lần sửa tạo phiên bản mới, giữ bản gốc, kèm lý do bằng số liệu (§11.4).

### 8.5 Tháng (mắt xích chống trì hoãn)
KR của O CV/TC có đủ 4 phần:

| Phần | Nội dung |
|---|---|
| Chỉ số kết quả | Lagging, VD: 10 người hoạt động mới |
| Chỉ số dẫn trước | Leading, VD: 40 cuộc gọi/tuần, 8 hẹn/tuần |
| Nhịp độ chia ngược | Tự tính từ Mô hình thu nhập (§9) khi KR gắn mô hình; KR khác nhập tay |
| Kế hoạch cộng dồn | Mốc theo tuần, VD: T1 = 2, T2 = 5, T3 = 8, T4 = 10. Mặc định chia đều, sửa được |

KR của O MQH/TTT: dạng Từ–Đến–Hạn–Nguồn. Nguồn có thể là **"đếm từ lịch lặp lại X"**.

Kế hoạch tháng chỉ sửa trong Kaizen tháng. Muốn sửa kế hoạch năm thì làm ở Quý.

---

## 9. Mô hình thu nhập: Affiliate Global

Nguồn thu đang có mô hình trong app: **Affiliate Global** (Google Ads Search cho dự án Vật lý, Tools AI, SaaS). Chi tiết công thức, giả định, phụ lục kỹ thuật: `docs/MO-HINH-AFFILIATE.md`. Mục này ghi các quy tắc.

### 9.1 Nguồn số
- **Mỗi con số một nguồn.** Đầu vào (dự án đã chọn, đăng ký, duyệt link, từ chối, lên camp test) đọc từ app **Research**; kết quả (chi phí, click, đơn, hoa hồng chờ / đã duyệt / đã trả / bị huỷ) đọc từ app **Ads-Hub**. Tỷ giá, maxtest, ngưỡng ROAS, Click/Sale theo bậc CPC lấy từ Research; số đơn tối thiểu để là Winner lấy từ Ads-Hub.
- OKR chỉ đọc hai app đó, không ghi sang. Mất kết nối thì báo "chưa đọc được", không dùng số 0: hiện "–", hoặc dùng số đọc được gần nhất kèm cảnh báo; không bỏ tick KA.
- Khi app đang mở, số được đọc lại lúc mở app, lúc quay lại app và mỗi 5 phút **[Mặc định]**; có dòng "Cập nhật lúc…" và nút **Làm mới**.
- KR/KA tự đếm có nút **mở trang nguồn** (tab mới): Research (research, chọn, đăng ký, duyệt link, đủ điều kiện scale) · Ads-Hub Chiến dịch (camp test, camp thắng) · Ads-Hub Tổng quan (chi phí Ads, đơn, hoa hồng, ROAS, lợi nhuận đã nhận) · Workspace Ví PayPal, Nộp tiền, Chi phí chung. Không lọc sẵn: OKR đếm theo ngày vào bước, Research hiện trạng thái hiện tại.
- Tiền thật (thực nhận PayPal, tiền nạp gồm phí và thuế, chi phí chung) đọc từ **Workspace KQKD**, cùng đăng nhập với Research; chỉ lấy ngày, loại, số tiền, phí, thuế, loại tiền, trạng thái.
- **Số research tự đếm từ 1/1/2027** theo lịch sử đánh giá ở Research (`project_reviews`): 1 kết luận Đạt hoặc Không đạt = 1 research, tính cho người lưu, theo ngày giờ VN. Không tính: rà cũ hàng loạt, chủ duyệt, chủ trả lại. Cùng dự án phải cách lần đã tính ít nhất **30 ngày** mới tính thêm, kể cả người khác đánh giá. Chỗ nào có chi tiết thì ghi riêng lượt mới và lượt đánh giá lại. Dự án loại nhanh cũng phải nhập tên và lý do mới được tính. Mốc 1/1/2027 và 30 ngày là luật đếm cố định, không phải cài đặt.
- Ngày trước 1/1/2027 giữ số bộ đếm +1 cũ (nút tự ẩn từ 1/1/2027); không ngày nào cộng cả hai.
- OKR tự giữ: bộ đếm +1 cũ, O năm, phân bổ tháng, hệ số mô hình, phí, quỹ, cổng.

### 9.2 Mục tiêu và mô hình
- O năm có 3 mức lợi nhuận/tháng vào tháng mục tiêu: **tối thiểu / mục tiêu / vươn tới**. Mức tối thiểu là cam kết, dùng tính kế hoạch. Số tiền và tháng mục tiêu đặt ở **Mô hình thu nhập → Cấu hình mô hình**, là nguồn duy nhất; spec không ghi số cụ thể, đổi số không phải sửa spec.
- 3 mô hình riêng: **Vật lý, Tools AI, SaaS**. Tỷ trọng mỗi tháng **% Vật lý + % Tools AI + % SaaS = 100%**; sửa 1 cột thì cột cao nhất trong 2 cột còn lại tự bù.
- Tools AI và SaaS ghi lợi nhuận theo dòng tiền (có độ trễ), không ghi LTV ngay.
- Phí Invoice 5% trên tiền chi tiêu Ads, thuế 8% trên (chi tiêu + phí), áp cho mọi tiền nạp. Vốn cần gồm quỹ cầu nối 15% và dự phòng 10%.
- **Nhịp test 60/tháng là sàn ngân sách test**: ngân sách test mỗi tháng chưa chốt ≥ nhịp × maxtest (≈ $660 chi tiêu, ≈ $750 phải nạp với maxtest $11). Không còn mức $200.
- Ngân sách test tháng sau = lớn hơn trong hai số: sàn nhịp, hoặc 50% lợi nhuận đã nhận sau phí, thuế. Phần lợi nhuận chưa đủ để nạp thì **vốn ngoài bù**; app tính "vốn ngoài cần bù" từng tháng và báo khi chưa nhập đủ.
- Dự báo O năm ghi rõ đầu vào (ngân sách, maxtest, lợi nhuận 1 thắng giả định) và **trần sức người**: làm tay hết công suất (15 test/tuần ≈ 65 test/tháng) thì tháng mục tiêu được bao nhiêu, so với mức tối thiểu đang đặt.

### 9.3 Cổng bằng chứng
Cổng tính từ số thật, không nhập tay. **0** chưa có dự án đủ điều kiện scale (mục tiêu: 60 test/tháng) → **1** có ≥ 1 dự án đủ điều kiện scale (mở ngân sách scale) → **2** có 1 tháng lợi nhuận đã nhận sau phí ≥ $1.000 (mở Tools AI + SaaS) → **3** có 1 tháng ≥ $2.000 (gợi ý team/AI). Ở Cổng 0, chỉ tiêu test ở mọi nơi lấy theo nhịp khối lượng.

### 9.4 Quy tắc
- Kết quả mô hình đưa vào: chỉ tiêu KR Tháng/Quý/Năm (nút **Tạo KR tự đếm**), KR/KA Tuần/Ngày (nút **Lấy chỉ tiêu từ mô hình Affiliate**), Kaizen các cấp (đo lường + chẩn đoán phễu).
- Chỉ tiêu thắng chỉ đặt từ Tháng trở lên. Ngày/Tuần chỉ đo việc tự kiểm soát (research, đăng ký, lên camp test). Số dự án là số nguyên.
- Hệ số và cấu hình chỉ sửa trong N ngày đầu tháng (mặc định 3). Chốt tháng lưu bản chụp hệ số, ngưỡng và số thực tế; tháng đã chốt không tính lại.
- Số đo thật không tự ghi đè hệ số; app gợi ý "Dùng số đo" khi đủ mẫu, anh quyết. Lợi nhuận 1 thắng đo trên **winner đã scale** (từng có ≥ 30 đơn trong 30 ngày), đủ 3 camp mới ra số, chưa đủ thì giữ giả định: (hoa hồng đã duyệt + đơn chờ × % duyệt − chi phí Ads) **cả đời camp** ÷ số tháng chạy. Chưa trừ phí nạp và thuế, vì mô hình trừ riêng. Số test ra 1 thắng = số test trong kỳ ÷ số winner trong chính các test đó.
- **Chuẩn winner (một chuẩn cho cả app, giống Ads-Hub):** đủ số đơn tối thiểu (Ads-Hub, 5 đơn) và ROAS thực nhận dự kiến cả đời camp ≥ mức **Lãi tốt** của Research (mặc định 4,5). Dưới mức đó là hoà hoặc lãi nhẹ, không phải thắng. "Ứng viên thắng" = đạt chuẩn; "camp thắng" (KR, bảng theo người) = đạt chuẩn **và** ghi Lãi ở Research. Winner **đã scale** thì chỉ cần giữ ROAS ≥ mức **Lãi** (mặc định 3).
- **Ngân sách khi scale** theo ROAS đã duyệt, ngưỡng đọc từ Research: ≥ mức Lãi (3) được tăng, tối đa 30%/ngày; dưới mức đó giữ nguyên, không tăng; dưới mức Hoà (1,5) kể cả đơn chờ duyệt thì giảm hoặc dừng. Lý do: nạp 100$ ads tốn 113,4$ (phí, thuế), ROAS 1,5 chỉ lãi 37$, hoa hồng bị huỷ thêm 20% còn 7$. Điều kiện scale vì vậy cần ROAS đã duyệt ≥ mức Lãi.
- Lỗ đơn vị thì không cho chốt tháng. Vượt sức người (test/tuần > công suất) thì cảnh báo.
- Cờ Sổ dự án: **nên dừng** theo luật click của Research (trần ×2 maxtest khi có lý do mở rộng); **ứng viên thắng** và **đủ điều kiện scale** (checklist); % duyệt chỉ tính đơn đã quá hạn payout.
- Phễu tự cấu hình (spec v3 §9 cũ) đã bỏ khỏi app ngày 19/11/2026; bảng `income_models` giữ trong database. Khi có nguồn thu mới sẽ thêm mô hình riêng.

### 9.5 Số tự đếm chọn thêm cho KR
Chọn ở O Công việc/Tài chính của Tháng, Quý, Năm, Kỳ khởi động; đích tự nhập. Kế hoạch đã chốt thì phải ghi lý do như thêm KR thường (§11.5). Mọi số tiền là USD, tiền VND đổi theo tỷ giá tháng của KQKD.

| Số | Nguồn | Cách tính | Loại |
|---|---|---|---|
| Chi phí Ads | Ads-Hub | Chi tiêu Ads, chưa gồm phí, thuế | Cộng dồn |
| Số đơn | Ads-Hub | Chờ + đã duyệt + đã trả, theo ngày đặt | Cộng dồn |
| Hoa hồng đã duyệt | Ads-Hub | Đã duyệt + đã trả, theo ngày đặt | Cộng dồn |
| ROAS | Ads-Hub | Hoa hồng đã duyệt ÷ chi phí Ads từ đầu kỳ | Tỷ lệ |
| Thực nhận PayPal | KQKD | Hoa hồng về ví theo ngày về, trước phí PayPal | Cộng dồn |
| Tiền nạp Ads | KQKD | Nạp − rút, gồm phí và thuế, chỉ dòng hoàn thành | Trần chi |
| Chi phí chung | KQKD | Chi − thu, không gồm phí rút tiền | Trần chi |

- **Tỷ lệ**: so thẳng với đích ở mọi thời điểm. Chưa có chi phí thì hiện "–".
- **Trần chi** **[Mặc định]**: trong trần thì tình trạng 100%, vượt thì = trần ÷ đã chi. % KR = phần thời gian đã qua của kỳ × tình trạng, nên hết kỳ còn trong trần mới là 100%.
- Thực nhận PayPal **không phải lợi nhuận** và không trộn với "Lợi nhuận đã nhận" của mô hình (§9.2).
- Chi phí Ads, tiền nạp, chi phí chung và ROAS không cộng lên KR cha.

### 9.6 Đếm theo người (chủ và nhân viên)
Vai trò lấy từ Workspace (`ws_users.role`), theo email đang kết nối Research. Chưa chạy SQL 18 của Workspace thì ai cũng như chủ.

| | Chủ | Nhân viên |
|---|---|---|
| Đăng ký, duyệt link, lên camp test | Cả nhóm, gồm việc chưa gán | Chỉ đăng ký mình phụ trách |
| Chọn dự án | Cả nhóm | Chỉ dự án mình phụ trách |
| Research | Cả nhóm | Chỉ lượt mình lưu, kể cả dự án của người khác |
| Chi phí Ads, số đơn, hoa hồng đã duyệt, ROAS, camp thắng | Cả nhóm | Chỉ đăng ký mình phụ trách; camp thắng xét trên hoa hồng đã duyệt, vì không thấy tiền chờ duyệt |
| Tiền KQKD, lợi nhuận, cổng, kế hoạch Affiliate, chẩn đoán phễu | Có | Không |

- Đầu trang luôn ghi **Số cả nhóm** hoặc **Số của tôi**.
- **Số của chủ đã gồm số của nhân viên**: không cộng hai bên với nhau.
- Người phụ trách gán ở Workspace cho từng dự án, từng đăng ký; chỉ chủ đổi được. Đổi người thì cả ngày cũ của đăng ký đó chuyển sang người mới.
- Nhân viên tự nhập chỉ tiêu KR/KA tự đếm (không lấy từ mô hình của chủ).
- **Đăng xuất** OKR thì ngắt luôn Research và Ads-Hub ở trình duyệt đó.
- **Số Ads-Hub của nhân viên** đi qua Workspace, nhân viên không có tài khoản Ads-Hub. Worker `okrs-push` ghi số theo từng đăng ký mỗi 30 phút, 6:00–22:00; database chỉ trả đăng ký người đó đang phụ trách. Cách tính giống bảng Kết quả theo người của chủ. Quá 12 giờ không có số mới thì app báo; chưa có số thì hiện "–", không hiện 0.
- **Bảng Kết quả theo người** (Sổ dự án, chỉ chủ thấy; Tuần / Tháng / Quý hiện tại): chi phí Ads, số đơn, hoa hồng đã duyệt, ROAS, camp thắng của từng người phụ trách; từ 2027 thêm số research, tính cho người lưu kết luận. Cách tính giống KR tự đếm cùng tên; tổng các dòng = số cả nhóm.
  - Camp ghép với người qua link affiliate của đăng ký. Link nằm ở nhiều đăng ký thì tính cho đăng ký đầu tiên; các đăng ký đó khác người phụ trách thì bảng ghi rõ.
  - Dòng **Chưa gán**: đăng ký chưa có người phụ trách. Dòng **Chưa ghép được**: camp, đơn chưa nối với đăng ký nào; không tính ROAS.

---

## 10. Công thức tính

### 10.1 Ngày, Tuần (tick)

| Chỉ số | Công thức |
|---|---|
| % KA | Đã tick = 100. KA có chỉ tiêu tự đếm: số đếm / chỉ tiêu (1/2 = 50%), đủ thì tự tick. KA khác chưa tick = 0 |
| % KR | Trung bình % các KA. Chỉnh tay được, bắt buộc ghi lý do |
| % thực thi O | Trung bình % các KR (trọng số tuỳ chọn) |
| % O thực tế | Từ Kaizen bước 1 |
| % tuần | Trung bình % các KR tuần. KA tuần có thể tự tick từ O ngày (§3.1) |

### 10.2 Tháng, Quý, Năm (số)

| Chỉ số | Công thức |
|---|---|
| % KR số | (thực tế − bắt đầu) / (đích − bắt đầu), chặn trong khoảng 0–100 |
| Kế hoạch cộng dồn đến hôm nay | Mốc tuần đã qua + nội suy tuyến tính trong tuần hiện tại **[Mặc định]**. KR năm: mốc tháng hoặc mốc quý (§8.3) |
| Tình trạng | thực tế cộng dồn / kế hoạch cộng dồn đến hôm nay |
| KR tỷ lệ (ROAS) và KR trần chi | Cách tính riêng, §9.5 |
| % O | Trung bình % KR của O (trọng số tuỳ chọn) |

- Không lấy trung bình từ % Ngày/Tuần.
- Thực tế được nhập tay, hoặc cộng tự động từ thực tế tuần / Check của lịch lặp lại nếu bật liên kết.
- Thẻ KR số có **đường xu hướng**: thực tế cộng dồn so với kế hoạch cộng dồn, vẽ từ các lần ghi có ngày (không lưu số riêng mỗi ngày). Hiện khi KR có số ở ít nhất 2 ngày.
- **Luôn hiện bảng từng KR**, để trung bình không che mất KR đang 0%.

### 10.3 Màu

| Đo cái gì | Đỏ | Vàng | Xanh |
|---|---|---|---|
| % hoàn thành Ngày/Tuần | < 50 | 50–79 | ≥ 80 (ngưỡng đạt) |
| Tình trạng Tháng/Quý/Năm | < 70 | 70–89 | ≥ 90 |

---

## 11. Kaizen số liệu (Tháng, Quý, Năm)

### 11.1 Năm bước
1. **Số liệu:** bảng từng KR gồm kế hoạch cộng dồn · thực tế · chênh lệch · màu. Lấy tự động.
2. **Chẩn đoán:** mỗi KR vàng/đỏ chọn 1 trong 4 nhóm nguyên nhân (§11.2), kèm số liệu chứng minh.
3. **Quyết định:** mỗi KR chọn đúng 1: Giữ · Tăng nỗ lực · Cắt phạm vi · Đổi cách làm · Dừng.
4. **Bài học:** tối đa 3 câu, mỗi câu kèm 1 con số.
5. **Điều chỉnh:** Tháng sửa kế hoạch tháng. Quý sửa kế hoạch năm (tạo phiên bản). Năm rà Tầm nhìn.

### 11.2 Bốn nhóm nguyên nhân
| Nhóm | Nghĩa | Dấu hiệu bằng số |
|---|---|---|
| (a) Đầu vào thiếu | Làm chưa đủ | Chỉ số dẫn trước < nhịp độ |
| (b) Chuyển đổi thấp | Làm đủ mà ít kết quả | Dẫn trước đạt, tỷ lệ chuyển đổi < hệ số mô hình |
| (c) Giữ chân kém | Có vào nhưng rời đi | Giữ chân thực tế < hệ số |
| (d) Bên ngoài | Ngoài tầm kiểm soát | Sự kiện cụ thể + ngày |

### 11.3 Luật kích hoạt (mặc định bật)
- KR tháng trễ > 20% hai tuần liên tiếp → bắt buộc chọn quyết định ngay trong Kaizen tuần đó.
- KR quý trễ > 30% → mở chẩn đoán đầy đủ.
- Mỗi lần kích hoạt ghi vào nhật ký kích hoạt, hiện ở Dashboard.

### 11.4 Chống hạ mục tiêu để trốn việc
- Chỉ được **hạ** KR khi nguyên nhân thuộc nhóm (b), (c) hoặc (d), kèm số liệu.
- Nhóm (a) không được hạ, chỉ được chọn "Tăng nỗ lực".
- Mọi lần hạ ghi vào lịch sử phiên bản. Dashboard hiện "đã hạ X lần".

### 11.5 Luật điều chỉnh kế hoạch (mọi cấp có KR số; Ngày/Tuần dùng khoá kế hoạch §4.5)

| Loại thay đổi | Khi nào | Điều kiện | Giới hạn mặc định |
|---|---|---|---|
| **Thêm KR / O** | Bất cứ lúc nào | Không vượt trần số KR (§15). Đủ trần thì phải Tạm dừng hoặc Dừng 1 KR khác | Theo trần |
| **Nâng đích · Đổi cách làm** | Bất cứ lúc nào | Ghi lý do | Không giới hạn |
| **Hạ đích · Cắt phạm vi** | Chỉ ở buổi rà (Tháng/Quý) | Nguyên nhân nhóm (b)/(c)/(d) + số liệu. Nhóm (a) chỉ được chọn "Tăng nỗ lực" | 1 lần / KR / quý |
| **Dừng KR / O** | Chỉ ở buổi rà | Lý do + chọn KR thay thế hoặc ghi "không thay" | 1 lần / quý |
| **Sửa ngoài buổi rà** | Bất cứ lúc nào | Thành **"đề xuất điều chỉnh"**, áp dụng sau 48 giờ. Nhóm (d) (sự kiện bên ngoài) áp dụng ngay | — |
| **Vượt giới hạn** | — | Vẫn sửa được nhưng bắt buộc ghi tên mentor đã duyệt (kiểm chứng dưới lên) | Dashboard hiện "vượt giới hạn x lần" |

- Mọi thay đổi tạo **phiên bản mới**, luôn so với bản gốc (Dashboard và trang kỳ hiện "bản gốc → hiện tại").
- Kế hoạch năm chỉ sửa ở Quý (hoặc kỳ khởi động); kế hoạch tháng sửa ở Kaizen tháng hoặc qua đề xuất điều chỉnh.

---

## 12. Kiểm chứng 3 chiều (Tuần, Tháng, Quý)

| Khối | Đối tượng |
|---|---|
| Trên xuống | Người chịu ảnh hưởng bởi mục tiêu |
| Chéo | Phòng ban / người khác bị ảnh hưởng |
| Dưới lên | Sếp, Thầy, Mentor (xin duyệt hướng đi) |

- Mỗi dòng: tên · đã hỏi ý kiến (tick) · 5 ô SMART · ghi chú.
- Tháng/Quý: kiểm chứng bằng bảng số liệu (đính kèm bản xuất).
- Ngày: không có kiểm chứng.

---

## 13. Nhịp rà và nhắc giờ

| Kỳ | Khi nào | Thời lượng | Nội dung |
|---|---|---|---|
| Ngày | Tối: trước giờ chốt Kaizen 60–90 phút (mặc định 20:30, chốt 22:00). Sáng: chốt OKR trước 08:00 | ≤ 30 phút | Kaizen hôm nay (Xác nhận) + OKR ngày mai; sáng rà lại và chốt OKR |
| Tuần | Chủ nhật hoặc thứ Hai | 30 phút | Kaizen tuần + OKR tuần mới, đối chiếu cộng dồn tháng |
| Tháng | Ngày cuối tháng hoặc ngày đầu tháng | 60 phút | Kaizen số liệu + OKR tháng |
| Quý | Ngày cuối của tháng cuối quý hoặc ngày đầu của tháng đầu quý | 2–3 giờ | Rà KR, chỉnh hướng, dự án trọng tâm |
| Năm | 1–5/1 | Nửa ngày | Rà Tầm nhìn, OKR năm |

- Buổi rà Tháng/Quý là lịch cố định. Bỏ qua phải ghi lý do.
- Lập kỳ ngoài cửa sổ rà vẫn được, app ghi "lập muộn x ngày".
- Lần đầu dùng: kỳ khởi động 11–12/2026 (§8.2).
- Lập OKR ngày mai khi chưa có Kaizen hôm nay → cảnh báo nhẹ.
- Nhắc giờ bằng banner trong app + file lịch .ics cho từng kỳ + **thông báo đẩy** (v0.2): Worker Cloudflare `okrs-push` chạy mỗi 5 phút (trễ tối đa ~5 phút), gửi tới máy đã bật ở **Cài đặt → Nhắc giờ**, kể cả khi app đang tắt. Mỗi nhắc 1 lần/ngày; chỉ gửi trong 30 phút sau giờ hẹn; giờ Việt Nam.
  - 🌙 Chốt Kaizen hôm nay: lúc giờ nhắc (giờ chốt Kaizen − nhắc trước), nếu Kaizen hôm nay chưa Xác nhận.
  - ⏰ Sắp hết giờ chốt Kaizen: giờ chốt − [Mặc định] 15 phút, nếu vẫn chưa Xác nhận.
  - ☀️ Chốt OKR hôm nay: hạn chốt OKR sáng − [Mặc định] 30 phút, nếu OKR hôm nay chưa chốt (hoặc chưa lập).
  - 📅 Rà tuần: Chủ nhật [Mặc định] 20:00, nếu Kaizen tuần chưa có bài học / nguyên nhân.
  - 🗓️ Rà tháng (+ quý nếu là tháng cuối quý): ngày cuối tháng [Mặc định] 20:00, nếu Kaizen số liệu tháng chưa quyết định đủ KR và chưa ghi lý do bỏ.
  - Worker gọi hàm `push_due` bằng khoá riêng (chỉ lưu mã băm trong DB), không dùng service_role. Bấm thông báo mở đúng màn hình.

### 13.1 Thông báo theo số
Worker đọc lại số mỗi 30 phút từ 6:00 đến 22:00 **[Mặc định]**, kể cả khi app đang tắt, và tính KR bằng đúng code của app.
- **🎯 KR đạt đích / 🔴 KR chuyển đỏ**: KR Tháng, Quý, Năm, Kỳ khởi động. Nhiều KR cùng lúc gộp 1 thông báo; mỗi KR tối đa 1 lần/ngày cho mỗi loại. KR mới lập lấy số hiện tại làm mốc. KR trần chi (§9.5) không báo "đạt" vì hết kỳ mới biết, chỉ báo đỏ khi vượt.
- **🌆 Bản tin tối** (mặc định 20:00): % O hôm nay, KA còn lại, KR đổi số trong ngày.
- Nguồn nào chưa đọc được thì KR dùng nguồn đó không báo, giữ mốc cũ; Worker thử lại sau 5 phút, tối đa 3 lần mỗi lượt; bản tin tối ghi rõ nguồn thiếu.
- **Thẻ OKR trên Workspace:** Worker lưu kèm tên O hôm nay, %, KA còn lại và nguồn thiếu vào `push_state`; Workspace đăng nhập tài khoản OKR và chỉ đọc lại, không tự tính, nên trễ tối đa một lượt đọc và luôn ghi giờ.
- **Quyền:** Worker đọc Research, KQKD, Ads-Hub bằng khoá riêng không ghi được. Ngoại lệ duy nhất: khoá ghi `WS_SAVE_KEY` chỉ ghi được bảng `okr_reg_daily` ở Workspace (số theo đăng ký cho nhân viên, §9.6), không đọc được gì. Khoá Worker gắn với đúng 1 tài khoản OKR, tài khoản khác không nhận được các số này.

---

## 14. Màn hình

Thanh trên cùng: **Tổng quan · Sổ dự án · Hôm nay · Tuần · Tháng · Quý · Năm** và menu **Thêm** (Ghi chú · Tầm nhìn · Kỳ khởi động · Mô hình thu nhập · Cây liên kết · Lịch sử Kaizen · Hướng dẫn · Cài đặt). Góc phải có **← Workspace** (về trang Workspace) và **Đăng xuất**.

1. **Tổng quan**, thứ tự từ trên xuống:
   - **Tiến độ:** vòng % của Hôm nay, Tuần, Tháng, Kỳ khởi động (nếu đang chạy), Quý, Năm. Vòng kỳ dài = trung bình % các O, màu theo Tình trạng; Hôm nay và Tuần để màu trung tính tới khi đạt.
   - **Chuỗi ngày Kaizen:** số ngày liền Xác nhận Kaizen **đúng hạn**. Xác nhận trễ hoặc bỏ thì về 0; ngày nghỉ (§15) không làm đứt; hôm nay còn hạn thì chưa tính đứt. Xem lại 120 ngày. Chỉ là số đếm: không có điểm thưởng, không nới luật kỷ luật nào.
   - **Bản tin** "Từ lần xem trước".
   - **Cần xử lý:** hiện 3 việc, đỏ trước; còn lại bấm Xem thêm (luật kích hoạt, buổi rà bị bỏ, mức tập trung…).
   - **Tổng kết tuần:** tuần này so với tuần trước (% ngày trung bình, ngày đạt, KA xong, Kaizen đúng hạn, bài học). % và ngày đạt không tính hôm nay. Kèm số lần hạ mục tiêu.
   - Bảng từng KR · 14 ngày gần nhất.
2. **Hôm nay** (§5, §6): 3 tab ghi ngày (Kaizen hôm trước · OKR · Kaizen).
   **Lập OKR ngày mai:** không có tab riêng trên thanh; mở bằng nút **Lập OKR ngày mai** ở đầu trang Hôm nay (luôn hiện) hoặc mũi tên **›**. Trang lập kế hoạch và luật khoá không đổi.
   **Chế độ Làm việc:** OKR hôm nay đã chốt và có KR thì tab OKR chỉ hiện O + vòng %, KR và KA để tick, lịch đang và sắp tới (mục đã qua giờ chưa tick gom lại, bấm để mở). Nút **Xem kế hoạch đầy đủ** mở lại 7 bước, dải cấp trên và nút mở khoá. Luật khoá không đổi.
   **Bản tin "Từ lần xem trước"** nằm ở Tổng quan (mở sẵn, dưới Tiến độ) và đầu trang Hôm nay (1 dòng, bấm để mở): so số hiện tại của O, KR (Tháng, Quý, Năm, Kỳ khởi động) và KA (Ngày, Tuần) với lần bấm **Đã xem** gần nhất.
   - Báo: KR đổi số (trước → sau / đích, kèm nguồn), KR đạt đích, KR chuyển đỏ hoặc về xanh, % O đổi, KA tự tick. KA tick tay không báo.
   - Gom theo O; O có KR đạt đích hoặc đổi màu lên trước; hiện 3 O, còn lại bấm Xem thêm. Bấm một dòng thì mở đúng màn hình và cuộn tới KR / KA đó.
   - O, KR mới lập lấy số hiện tại làm mốc. Mất kết nối nguồn thì không báo và giữ mốc cũ. KA tự tick xem lại tối đa 7 ngày.
   **Ghi chú** (trong menu Thêm)**:** dành cả trang cho ghi nhanh việc phát sinh.
   - Ô nhập đầu trang, mở là gõ được; Enter lưu, Shift + Enter xuống dòng (điện thoại: Enter xuống dòng, lưu bằng nút). Sửa thẳng trên ghi chú, tự lưu.
   - 3 mức, mỗi mức một màu nền và màu chữ: Thường (xanh dương), Cần chú ý (vàng), Gấp (đỏ). Gấp lên đầu, cùng mức thì mới nhất trước.
   - Giờ nhập và giờ sửa gần nhất tự ghi, ẩn; rê chuột hoặc chạm vào ghi chú mới hiện cùng các nút.
   - **Đưa vào OKR:** chọn ngày mai / tuần sau / tháng sau / quý sau và 1 trong 3 mảng. Ghi chú vào bước **Quan sát** của kỳ đó, không thành KR/KA thẳng, để vẫn qua phân tích và nguyên nhân. Kỳ đã chốt thì không nhận.
   - Đã đưa vào OKR hoặc bấm **Xong** thì xuống mục **Đã xử lý** (thu gọn), mở lại được. Xoá hẳn phải xác nhận.
   - **Sổ ghi chú dùng chung** (chỉ máy tính): nút **📝 Sổ ghi chú** ở app OKR (mọi trang trừ trang Ghi chú), Workspace (Camp quick check daily, Research dự án, Doanh thu – chi phí theo brand, Tra cứu đơn) và Ads Hub (Tổng quan, Tài khoản Ads, Chiến dịch) mở cửa sổ nổi, không khoá app bên dưới; kéo, đổi cỡ, thu nhỏ được. Ghi thẳng vào bảng `notes` bằng tài khoản OKR của người đang dùng, mỗi người chỉ thấy ghi chú của mình. Đưa vào OKR chỉ làm ở trang Ghi chú vì có luật khoá kỳ.
3. **Tuần** (§7) · **Tháng** · **Quý** · **Năm** · **Kỳ khởi động** (§8): mỗi cấp 2 tab OKR | Kaizen; Tuần/Tháng/Quý có nút **Lưu** ở tab Kaizen.
4. **Tầm nhìn** (§8.2).
5. **Sổ dự án** (nhân viên: chỉ số của mình, §9.6)**:** mục tiêu tuần & tháng, research hôm nay và tháng này (mới / đánh giá lại, lý do loại nhiều nhất), danh sách **Cần xử lý** (dự án Research + số Ads-Hub, cờ dừng/thắng), bảng **Kết quả theo người** (§9.6), dự án nhập tay cũ.
6. **Mô hình thu nhập** (nhân viên: chỉ có **Kết nối nguồn số**)**:** 3 tab **Kế hoạch Affiliate** (cổng, nguồn lực & cảnh báo, chỉ tiêu Năm → Ngày, bảng phân bổ, hệ số đang dùng) · **Cấu hình mô hình** (mục tiêu, ngân sách, phí, vốn, cổng, hệ số 3 mô hình, số đo) · **Kết nối nguồn số** (đăng nhập Research + Ads-Hub, ngưỡng dùng chung).
7. **Cây liên kết:** Tầm nhìn → … → KA, màu theo tình trạng.
8. **Lịch sử Kaizen:** lọc theo cấp, xếp hạng từ khoá đỏ lặp lại, tìm theo từ khoá, nhóm nguyên nhân, quyết định; mỗi kỳ 1 dòng, bấm để mở chi tiết.
9. **Hướng dẫn:** nội dung `docs/HUONG-DAN.md`, việc hằng ngày lên đầu. Mỗi mục `##` gập/mở được, mục 1 mở sẵn; ô tìm nhận chữ không dấu, chỉ hiện dòng khớp; trên điện thoại bảng thành thẻ.
10. **Cài đặt:** chỉ cấu hình trang và hệ thống (§15), chia 2 cột.

Mỗi cấp có **2 tab OKR | Kaizen**, chuyển bằng 1 chạm, không chia đôi màn hình.
- Tab Kaizen Ngày/Tuần có phần đầu **tóm tắt OKR chỉ đọc**: dải tiêu điểm + % hoàn thành, 3 ô số (thực thi, O thực tế, KA xong), thanh % từng KR; danh sách KA thu gọn, bấm để mở.
- **Ô số có chỉ tiêu** (khối Affiliate): đủ thì xanh; chưa đủ thì màu trung tính khi kỳ còn chạy, hết kỳ mới đỏ.
- **Kaizen Tuần:** biểu đồ cột % 7 ngày, bấm cột để mở ngày. Các KR bị luật kích hoạt (§11.3) gom vào 1 khối, mỗi KR 1 dòng.
- **Kaizen số liệu:** bước Số liệu lên đầu, đếm KR đỏ / vàng / xanh / đã quyết định; mỗi KR 1 thanh thực tế có vạch mốc kế hoạch đến nay. Khối Affiliate hiện sẵn khâu nghẽn; tỷ lệ phễu (ô số so với chuẩn) và ROI theo trường lọc (thanh lãi / lỗ, xếp cao xuống thấp, nhóm ít mẫu tách riêng) mở sẵn trên máy tính, thu gọn trên điện thoại.
- Máy tính chia 2 cột, điện thoại 1 cột và không kéo ngang. Bản in / PDF tự mở các phần thu gọn.
- Tab mở sẵn: trước giờ nhắc (giờ chốt − 60–90 phút) → OKR; sau giờ nhắc → Kaizen; lập kế hoạch kỳ tới → OKR. Tháng/Quý/Năm: trong cửa sổ rà → Kaizen, ngoài cửa sổ → OKR.

Thẻ nền trắng có tiêu đề xanh, ô cần nhập tô nổi, mục cố định vàng đậm, dải **TIÊU ĐIỂM + % HOÀN THÀNH**, câu hỏi gợi ý dạng placeholder/tooltip. Responsive cho điện thoại, lưu tự động, xuất PDF/Excel từng kỳ.

---

## 15. Cài đặt

| Cài đặt | Mặc định |
|---|---|
| Số KR Ngày/Tuần (tối thiểu / tối đa) | 3 / 4 |
| Số KR Tháng+ (CV/TC tối thiểu; MQH, TTT tối thiểu / tối đa) | 3; 1 / 2 |
| Ngưỡng màu % Ngày/Tuần (đỏ / đạt) | 50 / 80 |
| Ngưỡng màu Tình trạng Tháng+ (đỏ / xanh) | 70 / 90 |
| KA tuần tự tick khi O ngày đạt | Bật, theo ngưỡng đạt |
| Lệch % thực thi và % O thực tế để gợi ý | 30 điểm |
| Luật kích hoạt | trễ > 20% × 2 tuần; KR quý trễ > 30% |
| Trọng số KR/KA | Tắt |
| Chia KR năm theo | 12 tháng (hoặc 4 quý) |
| Bản tin tối | 20:00, bước 30 phút |
| Tự khoá kế hoạch ngày | Bật, 08:00 chính ngày đó |
| Hạn chốt Kaizen ngày | 22:00 |
| Khoá thêm việc khi đỏ liền | Bật, 2 ngày |
| Ngày nghỉ trong tuần | Không |
| Nhắc trước giờ chốt | 90 phút (cho chọn 60–90) |
| Thông báo đẩy: nhắc lần 2 trước giờ chốt Kaizen · nhắc chốt OKR trước hạn sáng | 15 phút · 30 phút |
| Thông báo đẩy: giờ nhắc rà tuần (Chủ nhật) · rà tháng/quý (ngày cuối tháng) | 20:00 · 20:00 |
| Khung giờ Ngày, độ dài ô | 04:30–22:30, 30 phút |
| Tối đa hành động Kaizen/ngày (khuyến nghị) | 3 |
| Tỷ giá | Đọc từ Research (một tỷ giá cho cả 3 app) |
| Trần số KR đang mở (Tháng/Quý/Năm, mỗi cấp) | 7 |
| Hạ đích tối đa | 1 lần / KR / quý |
| Dừng KR/O tối đa | 1 lần / quý |
| Thời gian chờ đề xuất điều chỉnh | 48 giờ |
| Tab mở sẵn | Theo giờ nhắc |

---

## 16. Dữ liệu

Supabase của OKR, chạy lần lượt `supabase/migrations/001`–`022` (danh sách trong README). Mọi bảng bật RLS (`user_id = auth.uid()`) và cấp quyền `authenticated`.

| Nhóm | Bảng |
|---|---|
| Kỳ và mục tiêu | `periods` (ngày, tuần, tháng, quý, năm, kỳ khởi động), `objectives`, `key_results`, `key_actions`, `kr_actuals`, `vision_items` |
| Lịch | `schedule_items`, `schedule_series` |
| Kaizen và điều chỉnh | Kaizen mọi cấp nằm trong `periods.kaizen` (jsonb: đo lường, nhật ký, nguyên nhân, bài học, chẩn đoán, quyết định); `plan_changes` (phiên bản, đề xuất điều chỉnh), `observations`, `events` |
| Affiliate | `aff_config`, `aff_months`, `aff_projects`, `aff_entries`, `aff_tallies` (chi tiết: `docs/MO-HINH-AFFILIATE.md` §12) |
| Ghi chú | `notes` (nội dung, mức 1–3, giờ nhập, giờ sửa, giờ xử lý, kỳ OKR đã nhận). Nằm trong bản xuất, sao lưu và khôi phục |
| Cài đặt | `settings` (các mục §15) |
| Thông báo và bản tin | `push_subs`, `push_sent`, `push_keys` (§13); `push_state` (số ở lần Worker đọc trước, §13.1); `feed_state` (số ở lần xem trước của bản tin, §14). Không nằm trong bản xuất / sao lưu vì không phải dữ liệu kế hoạch |
| Giữ, không dùng | `income_models` (phễu tự cấu hình đã bỏ), các bảng của bản đầu (`visions`, `goals`, `metrics`, `krs`, `actions`, `next_actions`, `validations`) |

Nguồn ngoài, chỉ đọc: Supabase **Research** (`settings`, `project_types`, `projects`, `registrations` + ngày đăng ký/duyệt/từ chối từ `workspace/supabase/09_reg_dates.sql`, `test_runs`, lịch sử đánh giá `project_reviews`; tiền KQKD: `fin_fx`, `fin_wallets`, `fin_wallet_tx`, `fin_ads_topups`, `fin_expenses`) và Supabase **Ads-Hub** (`qa_meta`, `qa_campaigns`, `okr_daily` từ `ads-hub/supabase/12_okr_read.sql`). Đăng nhập cùng một email ở **Mô hình thu nhập → Kết nối nguồn số**.

Thêm bảng hay cột mới: file migration mới `NNN_*.sql`, chạy thử trên Postgres cục bộ, Luca tự chạy trong SQL Editor, rồi mới push.

### 16.1 Khôi phục từ bản sao lưu

Cài đặt → Tài khoản & sao lưu → **Khôi phục từ file (JSON)**. Nhận file sao lưu hằng đêm và file tải từ app.

- **Thay toàn bộ** dữ liệu của tài khoản đang đăng nhập, không khôi phục lẻ. Gồm cả kỳ đã khoá và cài đặt: đây là ngoại lệ duy nhất của luật khoá (§4.5) và luật điều chỉnh (§11.5).
- Trước khi thay: hiện ngày sao lưu, bảng so sánh số dòng, phải gõ `KHÔI PHỤC`; app tự tải bản hiện tại về máy.
- Thay trong một giao dịch (`restore_backup`, migration 020, bản mới nhất ở 022): lỗi thì huỷ hết, dữ liệu cũ còn nguyên. Không đụng dữ liệu tài khoản khác.
- File có tài khoản đang đăng nhập thì luôn lấy đúng tài khoản đó. Không có (project Supabase mới) thì chọn tài khoản trong file.
- File cũ thiếu cột thì lấy giá trị mặc định; thiếu bảng thì bảng đó thành trống.
- Không gồm nhóm Thông báo và bản tin.

---

## 17. Kỹ thuật

- React + Vite + TypeScript, Supabase (email + mật khẩu, RLS), GitHub Pages (push `main` là deploy).
- Logic tính tách riêng ở `src/lib/*.ts`, **có unit test** (`npm test`) cho: % tick và % số · % O thực tế và độ lệch · kế hoạch cộng dồn và Tình trạng · luật kích hoạt · chống hạ mục tiêu · sinh lịch lặp lại · tự tick KA tuần · chặn Chốt · chuỗi đỏ · mô hình Affiliate (mô phỏng, phí/thuế, cổng, chỉ tiêu, tỷ trọng) · Sổ dự án (luật dừng, cờ thắng, % duyệt).
- Chart: SVG tự vẽ.
- Trước khi push: `npx tsc -b`, `npm test`, `npm run build`, `npx eslint src`.

### Trạng thái xây (19/11/2026)
Đã xây xong toàn bộ thứ tự xây của spec v3: logic + test → Ngày → Tuần → Tầm nhìn, Năm, Quý, Mô hình thu nhập → Tháng → Kaizen số liệu, phiên bản, luật kích hoạt → Tổng quan, Cây liên kết, Lịch sử Kaizen, xuất PDF/Excel. Sau đó: Affiliate Global mô hình 2 nối Research + Ads-Hub (GĐ1–GĐ7, 18–19/11), giao diện mới, trang Hướng dẫn.

Việc mới làm theo nhịp: Luca nêu yêu cầu → Claude phản biện, đề xuất → Luca duyệt → làm, kiểm tra, báo → Luca duyệt mới push. Mỗi thay đổi quy tắc ghi vào §20.

---

## 18. Dữ liệu mẫu
- Ngày 02/12/2024 (giữ nguyên spec v2 §18.1). O 73% = KR 100 / 70 (chỉnh tay, có lý do) / 50.
- Mô hình thu nhập: số mặc định ở `docs/MO-HINH-AFFILIATE.md` §10.
- KR tháng mẫu: "Số người hoạt động mới: 0 → 10 trước 31/12, nguồn: bảng theo dõi. Dẫn trước 40 gọi/tuần, 8 hẹn/tuần. Cộng dồn T1 = 2, T2 = 5, T3 = 8, T4 = 10."

---

## 19. Giả định đã chốt (đổi được trong Cài đặt hoặc khi rà spec)

| # | Câu hỏi | Giả định |
|---|---|---|
| Q1 | Gắn O ngày vào KR/KA tuần có cần ghi lý do không? | Không bắt buộc (đã bỏ quy tắc 60%) |
| Q2 | KA tuần tự tick khi O ngày đạt bao nhiêu? | Theo ngưỡng đạt 80% |
| Q3 | O ngày "thực tế" đo bằng số hay 3 mức? | Có số đo O thì nhập số; không có thì chọn 3 mức |
| Q4 | Lệch bao nhiêu thì gợi ý "KR chọn chưa trúng O"? | 30 điểm |
| Q5 | Lặp lại "ngày 31 hằng tháng" khi tháng chỉ có 30 ngày? | Rơi vào ngày cuối tháng |
| Q6 | Kế hoạch cộng dồn trong tuần | Nội suy tuyến tính |
| Q7 | Tuần cắt ngang 2 tháng thuộc tháng nào? | Theo ngày thứ Năm của tuần |
| Q8 | Dữ liệu ở màn Mục tiêu ưu tiên hiện tại | Xuất JSON rồi chuyển tay sang Tầm nhìn/Năm |
| Q9 | Trần số KR đang mở mỗi cấp Tháng+ | 7 (3 CV/TC + 2 + 2) |
| Q10 | Đề xuất điều chỉnh có huỷ được trong 48 giờ không? | Có, huỷ không tính vào giới hạn |

---

## 20. Nhật ký thay đổi spec

| Phiên bản | Ngày | Mục | Thay đổi |
|---|---|---|---|
| v0 | 19/11/2026 | Toàn bộ | Bản gốc. Gộp spec v3 (04/11) + C21 (10/11, giờ chốt Ngày) + mô hình Affiliate Global 2 (§9 viết lại, bỏ phễu tự cấu hình) + màn hình đã xây (§14) + dữ liệu thật (§16). Xoá spec v0.1, v1, v2 khỏi repo (còn trong lịch sử git). |
| v0.1 | 19/11/2026 | §9.2 | Bỏ mức ngân sách $200 của mô hình cũ. Sàn ngân sách test = nhịp 60 test × maxtest; ngân sách tháng sau = max(sàn, 50% lợi nhuận đã nhận); vốn ngoài bù phần thiếu, app tính vốn cần bù theo tháng. Dự báo hiện đầu vào và trần sức người. Giữ mức tối thiểu $16.000. Lý do: dự báo đang chạy trên $200 (≈ 18 test) lệch với Cổng 0 = 60 test. |
| v0.2 | 24/11/2026 | §13, §15 | Thêm thông báo đẩy nhắc giờ (Kaizen ngày ×2, chốt OKR sáng, rà tuần, rà tháng/quý) qua Worker Cloudflare `okrs-push` mỗi 5 phút; app cài được như PWA. Bỏ câu "web app tĩnh không gửi được thông báo khi đang tắt". Migration 016. |
| v0.3 | 24/12/2026 | §3.1, §9.1, §10.1 | KR tự đếm không cộng thêm thực tế tuần nhập tay (sửa lỗi đếm trùng); tuần cắt ngang 2 tháng ghi vào ngày cuối tháng; KR nhập tay cộng lên KR cha Tháng → Quý → Năm khi cùng đơn vị; KA có chỉ tiêu tính % theo phần đã làm; app tự đọc lại số mỗi 5 phút, mất kết nối hiện "–" thay cho 0. Không có migration. |
| v0.4 | 24/12/2026 | §10.2, §14, §16 | Thêm bản tin "Từ lần xem trước" ở Tổng quan và Hôm nay; đường xu hướng thực tế / kế hoạch trên thẻ KR số. Migration 017 (`feed_state`). |
| v0.5 | 24/12/2026 | §14 | Hôm nay có chế độ Làm việc sau khi chốt OKR; Tổng quan xếp lại (vòng tiến độ, bản tin, tối đa 3 việc cần xử lý, tổng kết tuần); chuỗi ngày Kaizen đúng hạn. Sửa chữ khó đọc ở nền tối. Không có migration. |
| v0.6 | 24/12/2026 | §3.1, §9.1, §9.5, §10.2, §16 | Thêm 7 số tự đếm cho KR kỳ dài: chi phí Ads, số đơn, hoa hồng đã duyệt, ROAS (Ads-Hub); thực nhận PayPal, tiền nạp gồm phí và thuế, chi phí chung (Workspace KQKD). ROAS tính trên cả kỳ; tiền nạp và chi phí chung là trần chi. Migration 018. |
| v0.7 | 24/12/2026 | §3.1, §13.1, §15, §16 | Thêm thông báo theo số: KR đạt đích, KR chuyển đỏ, bản tin tối 20:00; Worker đọc số mỗi 30 phút. KR con chưa đọc được nguồn thì KR cha hiện "–" thay cho số thiếu. Migration 019, SQL đọc riêng ở Workspace và Ads-Hub. |
| v0.8 | 24/12/2026 | §9.1 | Nút mở trang nguồn (Workspace, Ads-Hub) ở KR/KA tự đếm. Không có migration. |
| v0.9 | 24/12/2026 | §13.1 | Thẻ OKR hôm nay trên Workspace, đọc số Worker đã tính. Không có migration. |
| v0.10 | 24/12/2026 | §14 | Trang Kaizen các cấp và Lịch sử: số nổi bật, bố cục gọn cho máy tính và điện thoại; số có chỉ tiêu chỉ đỏ khi hết kỳ. Các bước, công thức và luật giữ nguyên. Không có migration. |
| v0.11 | 24/12/2026 | §14 | Tỷ lệ phễu và ROI trong Kaizen số liệu đổi từ bảng sang ô số so với chuẩn và thanh lãi / lỗ. Cách tính giữ nguyên. Không có migration. |
| v0.12 | 24/12/2026 | §14 | Trang Hướng dẫn: viết lại theo bản mới, mục gập/mở, ô tìm, bảng thành thẻ trên điện thoại. Không đổi luật. Không có migration. |
| v0.13 | 24/12/2026 | §8.2 | Đổi được ngày bắt đầu Kỳ khởi động và Năm 1 ngay trên trang Kỳ khởi động. Không có migration. |
| v0.14 | 24/12/2026 | §11.5 | Sửa lỗi: KR thêm sau khi chốt điền được ô Từ, Đến, Hạn còn trống; có số rồi thì khoá như cũ. Không có migration. |
| v0.15 | 24/12/2026 | §14 | Màu sáng / tối theo cài đặt của điện thoại: mọi chữ đạt độ tương phản tối thiểu 4,5; ô lịch trên điện thoại cho tên việc nằm trọn một dòng. Không đổi luật. Không có migration. |
| v0.16 | 25/12/2026 | §16, §16.1 | Khôi phục dữ liệu từ bản sao lưu: thay toàn bộ dữ liệu của tài khoản, có so sánh, xác nhận và tự tải bản hiện tại trước. Ngoại lệ duy nhất của luật khoá. Migration 020. |
| v0.17 | 25/12/2026 | §9.6, §14 | Số tự đếm theo người: chủ đếm cả nhóm, nhân viên đếm phần mình phụ trách và không thấy số tiền. Đăng xuất OKR ngắt luôn nguồn số. Không có migration ở OKR; cần `18_phan_quyen.sql` ở Workspace. |
| v0.18 | 25/12/2026 | §9.6, §14 | Sổ dự án của chủ có bảng Kết quả theo người: chi phí Ads, đơn, hoa hồng đã duyệt, ROAS, camp thắng theo Tuần / Tháng / Quý. Không có migration. |
| v0.19 | 25/12/2026 | §9.6, §13.1 | Nhân viên thấy chi phí Ads, số đơn, hoa hồng đã duyệt, ROAS, camp thắng phần mình phụ trách và đặt được KR từ các số này. Worker có thêm khoá ghi 1 bảng ở Workspace. Không có migration ở OKR; cần `19_so_nhan_vien.sql` ở Workspace. |
| v0.20 | 25/12/2026 | §3, §8.3, §10, §15 | Cài đặt "Chia KR năm theo" có tác dụng: KR năm nhập 12 mốc tháng hoặc 4 mốc quý, kế hoạch và Tình trạng tính theo mốc (trước đây luôn là đường thẳng tới hạn). Migration 021 cho bản tin tối. |
| v0.21 | 25/12/2026 | §9.4, §9.6 | Sửa cách đo lợi nhuận 1 thắng: tính cả đời camp thay vì chỉ từ ngày có đơn cuối, gồm đơn chờ × % duyệt, chỉ winner đã scale và đủ 3 camp. Chuẩn winner nâng từ ROAS hoà (1,5) lên Lãi tốt (4,5) và từ 3 lên 5 đơn; ngưỡng scale từ ROAS 1,5 lên 3; áp cho cờ Ứng viên thắng, KR Camp thắng, bảng theo người. Số test ra 1 thắng chỉ đếm winner trong các test của kỳ. Tiền test của winner chỉ tính tới trước ngày đủ số đơn. Không có migration ở OKR; cần `44_winner_5_don.sql` ở Ads-Hub. |
| v0.22 | 25/12/2026 | §9.2 | Bỏ số tiền cụ thể của 3 mức mục tiêu năm khỏi spec; nguồn duy nhất là Cấu hình mô hình. Lý do: Luca điều chỉnh mục tiêu theo số đo thật, ghi số ở hai nơi thì lệch nhau. Không đổi cách tính, không có migration. |
| v0.23 | 26/12/2026 | §14, §16 | Thêm tab Ghi chú (3 mức màu, tự ghi giờ, đưa vào bước Quan sát của kỳ tới). Bỏ tab Ngày mai trên thanh, thay bằng nút Lập OKR ngày mai luôn hiện ở Hôm nay; luật lập và khoá OKR ngày không đổi. Migration 022 (`notes`, cập nhật `restore_backup`). |
| v0.24 | 26/12/2026 | §9.1, §9.4, §9.6, §14, §16 | Research tự đếm từ kết luận đánh giá ở Research từ 1/1/2027, thay bộ đếm +1 và "Loại vì…". Lý do: khâu tốn thời gian nhất, đếm tay dễ thiếu và không biết ai làm. Đổi tên Search thành Research. Không có migration ở OKR; cần `21_okr_research.sql` ở Workspace cho thông báo. |
| v0.25 | 26/12/2026 | §14 | Sổ ghi chú dùng chung ở Workspace và Ads Hub, chung bảng `notes`. Lý do: việc phát sinh thường nảy ra khi đang làm ở hai app đó. Không có migration. |
| v0.26 | 26/12/2026 | §14 | Thêm nút và cửa sổ Sổ ghi chú vào chính app OKR, để ghi mà không rời trang đang làm. Không có migration. |
| v0.27 | 26/12/2026 | §14 | Ghi chú chuyển vào menu Thêm vì đã có Sổ ghi chú nổi; Sổ dự án ra thanh trên cùng, sau Tổng quan. Không có migration. |
