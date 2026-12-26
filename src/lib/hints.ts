/** Câu gợi ý (chữ mờ) trong ô nhập, theo công việc hiện tại: Affiliate, học, gia đình, sức khoẻ. Chỉ là ví dụ, không lưu vào dữ liệu. */

/** Xét từ trên xuống, nhóm khớp đầu tiên thắng. So theo từ trọn vẹn, có dấu. */
const RESULT: { words: string[]; hint: string }[] = [
  { words: ['rước', 'đón', 'đưa'], hint: 'đúng giờ, về 17:20' },
  { words: ['thiền', 'tập thể dục', 'tập luyện', 'chạy bộ', 'đi bộ', 'yoga', 'gym'], hint: 'đủ 60 phút, tỉnh' },
  { words: ['học', 'đọc', 'khoá học', 'khóa học'], hint: 'xong 1 bài, nhớ 3 ý' },
  { words: ['chứng khoán', 'bảng giá'], hint: '15 phút, 1 ghi chú' },
  { words: ['app', 'nhập số liệu', 'số liệu'], hint: 'xong, còn 1 lỗi' },
  { words: ['đơn', 'hoa hồng', 'payout', 'paypal'], hint: '3 đơn mới, 2 duyệt' },
  { words: ['scale'], hint: 'tăng 20%, ROAS 1,8' },
  { words: ['camp', 'ads', 'rsa', 'test', 'maxtest', 'keyword', 'từ khoá'], hint: '2 camp, $12, 1 đơn' },
  { words: ['đăng ký', 'duyệt link', 'link'], hint: 'đăng ký 5, duyệt 3' },
  { words: ['search', 'research', 'dự án', 'phiên làm việc', 'affiliate'], hint: '6 research, 2 đạt' },
  { words: ['họp', 'gọi', 'hẹn', 'gặp', 'mentor'], hint: 'chốt 2 việc' },
]
export const RESULT_DEFAULT = 'xong 3/3 việc'

/** Gợi ý ô Kết quả của nhật ký, theo nội dung "Đã làm gì". */
export function resultHint(did: string): string {
  const t = ` ${did.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `
  return RESULT.find((r) => r.words.some((w) => t.includes(` ${w} `)))?.hint ?? RESULT_DEFAULT
}

/** Gợi ý KR số ở Tháng / Quý / Năm theo từng mảng. */
export const KR_HINT: Record<string, { title: string; unit: string; source: string; leading: string }> = {
  cv_tc: { title: 'Số camp đã test', unit: 'camp', source: 'Research, Ads-Hub', leading: 'lượt research' },
  mqh: { title: 'Số tối ăn cơm cùng gia đình', unit: 'tối', source: 'tự ghi', leading: 'tối về trước 18:30' },
  ttt: { title: 'Số buổi thiền đủ 1 giờ', unit: 'buổi', source: 'tự ghi', leading: 'buổi dậy trước 04:00' },
}
