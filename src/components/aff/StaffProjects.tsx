import { useEffect, useState } from 'react'
import { dropAffCache, loadAffData } from '../../lib/affData'
import { monthOf, v2Of } from '../../lib/affiliate'
import { AH_METRICS, fmtRoas, METRIC_NAME, metricCount, type AffData } from '../../lib/affLink'
import type { Tally } from '../../lib/affProjects'
import { researchSum } from '../../lib/affResearch'
import { useApp, useRows } from '../../lib/ctx'
import { addDays, fmtDM, mondayOf, monthEnd, today } from '../../lib/dates'
import { listAll } from '../../lib/db'
import { wsClient } from '../../lib/supabase'
import SrcLink from '../SrcLink'
import { Sec } from '../ui'
import ResearchToday from './ResearchToday'
import { useAff } from './useAff'

const RESULT = [...AH_METRICS, 'win'] as const
const usd = (n: number) => '$' + n.toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

/** Sổ dự án của nhân viên: việc và kết quả Ads-Hub phần mình phụ trách + research. Không có số của người khác, KQKD, lợi nhuận (SPEC §9.6). */
export default function StaffProjects() {
  const { sync } = useApp()
  const aff = useAff()
  const ts = useRows<Tally>('aff_tallies', 'all', () => listAll<Tally>('aff_tallies', 'date'))
  const [data, setData] = useState<AffData | null>(null)
  useEffect(() => dropAffCache, []) // rời màn: các trang OKR đọc lại bộ đếm vừa bấm
  useEffect(() => {
    let live = true
    loadAffData().then((d) => live && setData(d))
    return () => {
      live = false
    }
  }, [sync])
  const t0 = today()
  const wk = [mondayOf(t0), addDays(mondayOf(t0), 6)] as const
  const mo = [monthOf(t0), monthEnd(t0)] as const
  const n = (m: 'search' | 'chon' | 'dang_ky' | 'duyet' | 'test', [a, b]: readonly [string, string]) => (m === 'search' ? researchSum(ts.rows, data?.ws, a, b, t0, !!wsClient) : data ? metricCount(m, data, a, b) : null)
  const res = (m: (typeof RESULT)[number], [a, b]: readonly [string, string]) => {
    const v = data ? metricCount(m, data, a, b) : null
    if (v === null || (m === 'roas' && !metricCount('ads_spend', data!, a, b))) return '–'
    return m === 'roas' ? fmtRoas(v) : m === 'ads_spend' || m === 'comm_ok' ? usd(v) : v
  }
  return (
    <div className="stack">
      <h1>Sổ dự án</h1>
      <Sec title="Số của tôi" hint="chỉ đếm phần bạn phụ trách ở Workspace">
        <div className="tbl">
          <table className="ktable kgoal-t" style={{ minWidth: 0 }}>
            <thead>
              <tr>
                <th />
                <th>
                  Tuần {fmtDM(wk[0])}–{fmtDM(wk[1])}
                </th>
                <th>Tháng {t0.slice(5, 7)}</th>
              </tr>
            </thead>
            <tbody>
              {(['search', 'chon', 'dang_ky', 'duyet', 'test'] as const).map((m) => (
                <tr key={m}>
                  <td>{METRIC_NAME[m]}</td>
                  <td className="n">
                    <b>{n(m, wk) ?? '–'}</b>
                  </td>
                  <td className="n">
                    <b>{n(m, mo) ?? '–'}</b>
                  </td>
                </tr>
              ))}
              {RESULT.map((m) => (
                <tr key={m}>
                  <td>{METRIC_NAME[m].replace(/ \(.*\)$/, '')}</td>
                  <td className="n">
                    <b>{res(m, wk)}</b>
                  </td>
                  <td className="n">
                    <b>{res(m, mo)}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {aff.cfg && <ResearchToday ws={data ? (data.ws ?? null) : undefined} ts={ts} labels={v2Of(aff.cfg).reject_labels} />}
        <p className="note">
          {data?.mineAt
            ? `Chi phí, đơn, hoa hồng, ROAS tính cho đăng ký bạn phụ trách, số lúc ${new Date(data.mineAt).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })} (cập nhật 30 phút một lần, 6:00–22:00). ROAS đầu kỳ thường thấp vì đơn chưa duyệt.`
            : data && 'Chưa có số Ads-Hub của bạn: chủ Workspace chưa bật.'}
        </p>
        <p className="note">
          Dự án, đăng ký, link, lần test, kết luận Đạt / Không đạt nhập ở Research. <SrcLink metric="dang_ky" />
        </p>
      </Sec>
    </div>
  )
}
