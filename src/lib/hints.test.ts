import { describe, expect, it } from 'vitest'
import { AREA_NAME } from './longCalc'
import { KR_HINT, RESULT_DEFAULT, resultHint } from './hints'

describe('Gợi ý ô nhập', () => {
  it('ô Kết quả theo việc đã làm', () => {
    expect(resultHint('Thiền 1 giờ')).toContain('60 phút')
    expect(resultHint('Học toán 8h45')).toContain('1 bài')
    expect(resultHint('Rước con học toán 10h15')).toContain('đúng giờ')
    expect(resultHint('Phiên làm việc ngày')).toContain('research')
    expect(resultHint('◆ Tắt camp chạm maxtest')).toContain('2 camp')
    expect(resultHint('Đăng ký 5 dự án')).toContain('duyệt 3')
    expect(resultHint('Hoàn tất test app Okrs-Kaizen')).toContain('lỗi')
  })
  it('chỉ khớp từ trọn vẹn; không khớp hoặc trống thì dùng gợi ý chung', () => {
    expect(resultHint('Tập trung dọn bàn')).toBe(RESULT_DEFAULT)
    expect(resultHint('Dọn bàn')).toBe(RESULT_DEFAULT)
    expect(resultHint('')).toBe(RESULT_DEFAULT)
  })
  it('mọi mảng đều có gợi ý KR', () => {
    for (const a of Object.keys(AREA_NAME)) expect(KR_HINT[a]).toBeTruthy()
  })
})
