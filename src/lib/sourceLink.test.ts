import { describe, expect, it } from 'vitest'
import { METRIC_NAME } from './affLink'
import { sourceLink } from './sourceLink'
import type { AffMetric } from './types'

const base = { workspace: 'https://ws.test', adshub: 'https://ah.test/' }
const url = (m: AffMetric) => sourceLink(m, base).url

describe('trang nguồn của KR/KA tự đếm', () => {
  it('mọi số tự đếm đều có trang, địa chỉ không thừa dấu /', () => {
    for (const m of Object.keys(METRIC_NAME) as AffMetric[]) expect(url(m)).toMatch(/^https:\/\/(ws|ah)\.test\/(#[a-z-]+)?$/)
  })
  it('đúng trang theo loại số', () => {
    expect(url('dang_ky')).toBe('https://ws.test/#research')
    expect(url('test')).toBe('https://ah.test/#chien-dich')
    expect(url('roas')).toBe('https://ah.test/')
    expect(url('paypal_in')).toBe('https://ws.test/#vi-paypal')
    expect(url('topup')).toBe('https://ws.test/#nop-tien')
    expect(url('overhead')).toBe('https://ws.test/#chi-phi')
  })
  it('lợi nhuận đã nhận mở Ads-Hub, không mở KQKD', () => {
    expect(url('profit')).toBe('https://ah.test/')
  })
})
