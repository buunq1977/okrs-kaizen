/* KR/KA tự đếm → trang nguồn ở Workspace hoặc Ads-Hub (SPEC §9.1). Chỉ mở trang, không lọc sẵn: OKR đếm theo ngày vào bước,
   còn Research hiện trạng thái hiện tại, lọc sẵn thì hai con số dễ lệch. Logic thuần, có test. */
import type { AffMetric } from './types'

export interface SourcePage {
  app: 'workspace' | 'adshub'
  hash: string // phải khớp định tuyến: workspace/web/js/app.js · ads-hub/web/index.html (TAB_HASH)
  name: string
}
const RESEARCH: SourcePage = { app: 'workspace', hash: '#research', name: 'Research' }
const CAMP: SourcePage = { app: 'adshub', hash: '#chien-dich', name: 'Chiến dịch' }
const ADS: SourcePage = { app: 'adshub', hash: '', name: 'Ads-Hub' }

const PAGE: Record<AffMetric, SourcePage> = {
  search: RESEARCH,
  chon: RESEARCH,
  dang_ky: RESEARCH,
  duyet: RESEARCH,
  scale_ready: RESEARCH,
  test: CAMP,
  win: CAMP,
  // Lợi nhuận đã nhận tính từ Ads-Hub, không phải lợi nhuận KQKD
  profit: ADS,
  ads_spend: ADS,
  orders: ADS,
  comm_ok: ADS,
  roas: ADS,
  paypal_in: { app: 'workspace', hash: '#vi-paypal', name: 'Ví PayPal' },
  topup: { app: 'workspace', hash: '#nop-tien', name: 'Nộp tiền' },
  overhead: { app: 'workspace', hash: '#chi-phi', name: 'Chi phí chung' },
}
export function sourceLink(metric: AffMetric, base: Record<SourcePage['app'], string>): { url: string; name: string } {
  const p = PAGE[metric]
  return { url: base[p.app].replace(/\/+$/, '') + '/' + p.hash, name: p.name }
}
