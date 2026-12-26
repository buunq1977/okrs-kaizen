/* Dựng dữ liệu Affiliate từ số đã đọc của Research + Ads-Hub. Logic thuần, dùng chung cho app và Worker okrs-push. */
import { adCharges, coeffsOf, v2Of, type AffConfig } from './affiliate'
import type { AffData } from './affLink'
import { measure, type AffEntry, type AffProject, type Measured, type Model, type Tally } from './affProjects'
import { approvalByModel, buildLedger, flagSum, ledgerItems, monthlyMoney, researchProjects, scaleRoas, sharedThresholds, winnerIds, winOrders, winRoas, type AhData, type WsData } from './affSource'
import { RESEARCH_FROM, withResearch } from './affResearch'
import type { FinData } from './finSource'

export interface AffRaw {
  projects: AffProject[]
  tallies: Tally[]
  entries: AffEntry[]
  cfg: AffConfig | undefined
  ws: WsData | null
  ah: AhData | null
  fin: FinData | null
  today: string
  missing: NonNullable<AffData['missing']>
  warn: string[]
}
/** Đo hệ số từ số đã tải, theo chuẩn winner dùng chung (số đơn ở Ads-Hub, ROAS Lãi tốt ở Research). */
export function measureData(d: AffData, model: Model, from: string, to: string): Measured {
  const th = d.ws ? sharedThresholds(d.ws, d.ah ?? null) : null
  const m = measure(d.projects, d.entries, d.tallies, model, from, to, {
    orders: winOrders(th),
    roas: winRoas(th),
    scaleRoas: scaleRoas(th),
    approval: d.appr?.[model]?.pct ?? null,
  })
  return d.missing?.reviews ? { ...m, research_per_test: null } : m // thiếu lượt research: không đo, kẻo ra số thấp giả
}
export function buildAffData({ projects, tallies: manual, entries, cfg, ws, ah, fin, today, missing: miss, warn }: AffRaw): AffData {
  // Research tự đếm từ RESEARCH_FROM. Bản không cấu hình Research (không ws, cũng không báo thiếu ws) vẫn dùng bộ đếm +1.
  const auto = !!ws || !!miss.ws
  const tallies = auto ? withResearch(manual, ws) : manual
  const missing = { ...miss, reviews: auto && today >= RESEARCH_FROM && !ws?.reviews }
  const v = v2Of(cfg ?? {})
  const costMult = adCharges(1, v.fee_pct, v.tax_pct).mult
  // dòng nối Research (ws_reg_id) chỉ giữ checklist / lý do, không phải dự án nhập tay → không đếm
  if (!ws) return { projects: projects.filter((p) => !p.ws_reg_id), tallies, entries, source: 'manual', costMult, missing, warn, at: Date.now() }
  const th = sharedThresholds(ws, ah)
  const ledger = buildLedger(ws, ah)
  const base: AffConfig = cfg ?? ({ phys: {}, saas: {}, test_cap_mult: 2, win_min_orders: 3 } as unknown as AffConfig)
  const co = coeffsOf({ coeffs: null }, base, { max_test_usd: th.max_test_usd })
  const appr = ah ? approvalByModel(ah, ws, today, { phys: co.phys.payout_days, tools_ai: co.tools.payout_days, saas: co.saas.payout_days }) : null
  const links = projects.filter((p) => p.ws_reg_id)
  const items = ledgerItems(ledger, links, th, { capMult: base.test_cap_mult ?? 2, testCost: co.phys.test_cost }, ah, appr, today)
  const wins = winnerIds(items)
  const r = researchProjects(ws, ah, ledger, (id) => wins.has(id), (id) => links.find((l) => l.ws_reg_id === id)?.ext_reason ?? '')
  return {
    projects: r.projects as unknown as AffProject[],
    entries: r.entries as unknown as AffEntry[],
    tallies,
    source: 'research',
    costMult,
    flags: flagSum(items),
    money: ah ? monthlyMoney(ah) : [],
    appr,
    ws,
    ah,
    fin,
    today,
    missing,
    warn,
    at: Date.now(),
  }
}
