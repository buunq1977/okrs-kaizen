import { rejectSum, type Tally } from '../../lib/affProjects'
import { RESEARCH_FROM, RESEARCH_GAP_DAYS, researchCount, researchHits, withResearch, wsHits } from '../../lib/affResearch'
import type { WsData } from '../../lib/affSource'
import { monthOf } from '../../lib/affiliate'
import type { useRows } from '../../lib/ctx'
import { monthEnd, today } from '../../lib/dates'
import { wsClient } from '../../lib/supabase'
import SrcLink from '../SrcLink'
import SearchTally from './SearchTally'

/** Từ RESEARCH_FROM: research tự đếm. Bản không cấu hình Research thì luôn dùng bộ đếm +1. */
const autoResearch = () => !!wsClient && today() >= RESEARCH_FROM

/** Research hôm nay, đếm từ lượt đánh giá ở Workspace. Trước ngày tự đếm còn hiện nút +1. ws: undefined = đang tải, null = không đọc được. */
export default function ResearchToday({ ws, ts, labels }: { ws: WsData | null | undefined; ts: ReturnType<typeof useRows<Tally>>; labels: string[] }) {
  const t0 = today()
  if (!autoResearch())
    return (
      <>
        <SearchTally ts={ts} labels={labels} />
        {wsClient && (
          <p className="note">
            Từ {RESEARCH_FROM.split('-').reverse().map(Number).join('/')} app tự đếm từ kết luận Đạt / Không đạt lưu ở Research, nút +1 tự ẩn.
            {ws?.reviews && ` Hôm nay Research đã ghi ${researchCount(researchHits(ws.reviews, ws.me), t0, t0).total} lượt.`}
          </p>
        )}
      </>
    )
  const hits = wsHits(ws)
  const d = researchCount(hits, t0, t0)
  const m = researchCount(hits, monthOf(t0), monthEnd(t0))
  const rej = Object.entries(rejectSum(withResearch([], ws ?? null), monthOf(t0), monthEnd(t0))).sort((x, y) => y[1] - x[1])
  return (
    <>
      <div className="tally">
        <span className="tally-l">Research hôm nay</span>
        {ws?.reviews ? (
          <span>
            <b>{d.total}</b> dự án{d.total > 0 && ` (${d.fresh} mới, ${d.again} đánh giá lại)`} · tháng này <b>{m.total}</b>
            {m.total > 0 && ` (${m.fresh} mới, ${m.again} đánh giá lại)`}
          </span>
        ) : (
          <span>{ws === undefined ? 'Đang tải…' : 'Chưa đọc được từ Research'}</span>
        )}
        <SrcLink metric="search" />
      </div>
      <p className="note">
        1 research = 1 dự án được chấm Đạt hoặc Không đạt ở Research. Cùng dự án trong vòng {RESEARCH_GAP_DAYS} ngày chỉ tính 1 lần. Dự án loại nhanh cũng cần nhập tên và lý do mới được tính.
        {rej.length > 0 && ` Tháng này loại nhiều nhất: ${rej.slice(0, 3).map(([k, v]) => `${k} (${v})`).join(' · ')}.`}
      </p>
    </>
  )
}
