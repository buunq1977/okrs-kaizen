import { useEffect, useState } from 'react'
import { dropAffCache, loadAffData } from '../../lib/affData'
import { monthOf, v2Of } from '../../lib/affiliate'
import { METRIC_NAME, metricCount, type AffData } from '../../lib/affLink'
import { searchSum, type Tally } from '../../lib/affProjects'
import { useApp, useRows } from '../../lib/ctx'
import { addDays, fmtDM, mondayOf, monthEnd, today } from '../../lib/dates'
import { listAll } from '../../lib/db'
import SrcLink from '../SrcLink'
import { Sec } from '../ui'
import SearchTally from './SearchTally'
import { useAff } from './useAff'

/** Sổ dự án của nhân viên: số mình làm được + bộ đếm search. Không có tiền, không có danh sách của cả nhóm (SPEC §9.6). */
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
  const n = (m: 'search' | 'chon' | 'dang_ky' | 'duyet' | 'test', [a, b]: readonly [string, string]) => (m === 'search' ? searchSum(ts.rows, a, b) : data ? metricCount(m, data, a, b) : null)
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
            </tbody>
          </table>
        </div>
        {aff.cfg && <SearchTally ts={ts} labels={v2Of(aff.cfg).reject_labels} />}
        <p className="note">
          Dự án, đăng ký, link, lần test nhập ở Research; search đếm ở đây. <SrcLink metric="dang_ky" />
        </p>
      </Sec>
    </div>
  )
}
