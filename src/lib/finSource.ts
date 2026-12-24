/* Số tiền từ Workspace KQKD (chỉ đọc), quy ra USD theo tỷ giá tháng như báo cáo KQKD. Logic thuần, có test. */
import { vnDate } from './affSource'

export type FinMetric = 'paypal_in' | 'topup' | 'overhead'
export interface FinData {
  fx: { month: string; usd_vnd: number }[]
  wallets: { id: number; currency: string | null }[]
  tx: { wallet_id: number; d: string; kind: string; amount: number }[]
  tops: { at: string; direction: string; amount: number; fee: number | null; tax: number | null; currency: string; status: string | null }[]
  exps: { d: string; grp: string; kind: string; amount: number; total: number | null; currency: string }[]
}
/** Tỷ giá dự phòng khi Research chưa đặt, giống KQKD. */
const FX0 = 25726
/** Cùng luật với KQKD: chỉ dòng đã hoàn thành (trống = hoàn thành). */
const okStatus = (s: string | null) => !s || /hoàn thành|thành công|complete|success|done/i.test(s)

/** Chuỗi (ngày, USD). Thực nhận PayPal = tiền hoa hồng vào ví, trước phí PayPal; tiền nạp gồm phí + thuế, trừ tiền rút; chi phí chung trừ khoản Thu. */
export function finSeries(metric: FinMetric, f: FinData, usdVnd?: number | null): { date: string; value: number }[] {
  const fx = new Map(f.fx.map((x) => [String(x.month).slice(0, 7), Number(x.usd_vnd)]))
  const usd = (v: number, cur: string | null | undefined, d: string) => (cur === 'VND' ? v / (fx.get(d.slice(0, 7)) || Number(usdVnd) || FX0) : v)
  if (metric === 'paypal_in') {
    const cur = new Map(f.wallets.map((w) => [w.id, w.currency]))
    return f.tx.filter((x) => x.kind === 'Nhận hoa hồng').map((x) => ({ date: x.d, value: usd(Number(x.amount), cur.get(x.wallet_id), x.d) }))
  }
  if (metric === 'topup')
    return f.tops
      .filter((x) => okStatus(x.status))
      .map((x) => {
        const date = vnDate(x.at)
        return { date, value: (x.direction === 'Rút' ? -1 : 1) * usd(Number(x.amount) + Number(x.fee ?? 0) + Number(x.tax ?? 0), x.currency, date) }
      })
  return f.exps.filter((x) => x.grp !== 'rut').map((x) => ({ date: x.d, value: (x.kind === 'Thu' ? -1 : 1) * usd(Number(x.total ?? x.amount), x.currency, x.d) }))
}
