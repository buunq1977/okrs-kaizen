import { useMemo, useState } from 'react'
import { RESEARCH_FROM } from '../../lib/affResearch'
import { peopleReport, type PersonRow } from '../../lib/affPeople'
import { fmtDM, monthEnd, monthStart, mondayOf, addDays, today } from '../../lib/dates'
import { winnerIds } from '../../lib/affSource'
import { quarterEnd, quarterOf, quarterStart } from '../../lib/numeric'
import { Sec } from '../ui'
import type { Ledger } from './useAff'

const usd = (n: number) => '$' + n.toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const x2 = (n: number | null) => (n === null ? '–' : (Math.round(n * 100) / 100).toLocaleString('vi-VN'))
const who = (email: string) => email || 'Chưa gán'
type Span = 'week' | 'month' | 'quarter'

/** Kết quả Ads-Hub theo người phụ trách. Chỉ hiện ở Sổ dự án của chủ (SPEC §9.6). */
export default function AffPeople({ led }: { led: Ledger }) {
  const [span, setSpan] = useState<Span>('month')
  const t0 = today()
  const spans: Record<Span, { label: string; from: string; to: string }> = {
    week: { label: 'Tuần', from: mondayOf(t0), to: addDays(mondayOf(t0), 6) },
    month: { label: `Tháng ${t0.slice(5, 7)}`, from: monthStart(t0), to: monthEnd(t0) },
    quarter: { label: `Quý ${quarterOf(t0)}`, from: quarterStart(t0), to: quarterEnd(t0) },
  }
  const { from, to } = spans[span]
  const ws = led.ws?.data ?? null
  const ah = led.ah?.data ?? null
  const rep = useMemo(() => {
    if (!ws || !ah) return null
    const wins = winnerIds(led.items)
    return peopleReport(ws, ah, from, to, (id) => wins.has(id))
  }, [ws, ah, from, to, led.items])
  if (!led.ws || !ws) return null // chưa đọc được Research: khối Cần xử lý đã báo
  const showR = to >= RESEARCH_FROM // trước ngày tự đếm chưa có số theo người
  const cells = (r: Omit<PersonRow, 'kind' | 'email'>) => (
    <>
      {showR && <td className="n">{r.research ?? '–'}</td>}
      <td className="n">{usd(r.cost)}</td>
      <td className="n">{r.orders}</td>
      <td className="n">{usd(r.comm)}</td>
      <td className="n">{x2(r.roas)}</td>
      <td className="n">{r.wins}</td>
    </>
  )
  return (
    <Sec title="Kết quả theo người" hint={`${fmtDM(from)}–${fmtDM(to)} · chỉ chủ thấy`}>
      {!rep ? (
        <p className="note">Cần đọc được Ads-Hub mới chia được số theo người.</p>
      ) : (
        <>
          <div className="tabs" role="tablist" aria-label="Kỳ">
            {(Object.keys(spans) as Span[]).map((k) => (
              <button key={k} role="tab" aria-selected={span === k} onClick={() => setSpan(k)}>
                {spans[k].label}
              </button>
            ))}
          </div>
          <div className="tbl">
            <table className="ktable ppl-t">
              <thead>
                <tr>
                  <th>Người phụ trách</th>
                  {showR && <th>Research</th>}
                  <th>Chi phí Ads</th>
                  <th>Đơn</th>
                  <th>HH đã duyệt</th>
                  <th>ROAS</th>
                  <th>Camp thắng</th>
                </tr>
              </thead>
              <tbody>
                {rep.rows.map((r) => (
                  <tr key={r.kind + r.email}>
                    <td>
                      {r.kind === 'person' ? r.email : <i>{r.kind === 'none' ? 'Chưa gán' : 'Chưa ghép được'}</i>}
                      {r.kind === 'unmatched' && <small className="sub">camp, đơn chưa nối với đăng ký nào ở Research</small>}
                    </td>
                    {cells(r)}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>Cả nhóm</td>
                  {cells(rep.total)}
                </tr>
              </tfoot>
            </table>
          </div>
          {rep.shared.length > 0 && (
            <p className="flag">
              Link dùng chung cho nhiều người, số đang tính hết cho người đầu tiên:{' '}
              {rep.shared.map((s) => `${s.name} (tính cho ${who(s.owner)}, trùng với ${s.others.map(who).join(', ')})`).join(' · ')}
            </p>
          )}
          {rep.noRate > 0 && <p className="flag">{rep.noRate} dòng chi phí chưa có tỷ giá ở Ads-Hub, chưa cộng vào bảng.</p>}
          <p className="note">
            {showR && 'Research tính cho người lưu kết luận, không theo người phụ trách. '}
            Đơn = chờ + đã duyệt + đã trả. ROAS = hoa hồng đã duyệt ÷ chi phí Ads, đầu kỳ thường thấp vì đơn chưa duyệt. Camp thắng = đăng ký ghi Lãi, đủ số đơn và ROAS từ mức Lãi tốt (gồm đơn chờ × % duyệt), tính vào kỳ có đơn gần nhất. Đổi người phụ trách ở Workspace thì số cũ cũng chuyển theo.
          </p>
        </>
      )}
    </Sec>
  )
}
