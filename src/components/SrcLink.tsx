import { ADSHUB_DASH_URL, WORKSPACE_URL } from '../lib/config'
import { sourceLink } from '../lib/sourceLink'
import { useStaff } from '../lib/srcRole'
import type { AffMetric } from '../lib/types'

/** Mở trang nguồn của số tự đếm ở tab mới. `short`: chỉ mũi tên, dùng trong dòng KA. */
export default function SrcLink({ metric, short }: { metric: AffMetric; short?: boolean }) {
  // Nhân viên không vào Ads-Hub: số nào của họ cũng xem ở Research
  const { url, name } = sourceLink(useStaff() ? 'dang_ky' : metric, { workspace: WORKSPACE_URL, adshub: ADSHUB_DASH_URL })
  return (
    <a className={'srclink' + (short ? ' srclink-s' : '')} href={url} target="_blank" rel="noreferrer" title={`Mở ${name} (tab mới)`} aria-label={`Mở ${name}, tab mới`}>
      {short ? '↗' : `Mở ${name} ↗`}
    </a>
  )
}
