import { useEffect, useMemo, useState } from 'react'
import { useApp } from '../lib/ctx'
import { errMsg, listAll, listIn } from '../lib/db'
import { fmtDMY } from '../lib/dates'
import { keywordStats } from '../lib/okr'
import { byKind, lessonsOf } from '../lib/kzView'
import { StatTile } from '../components/KzNum'
import type { KR, Period, PeriodKind } from '../lib/types'

const KIND = { day: 'Ngày', week: 'Tuần', month: 'Tháng', quarter: 'Quý', year: 'Năm', kickoff: 'Khởi động' } as Record<string, string>
const GROUP = { a: '(a) Đầu vào thiếu', b: '(b) Chuyển đổi thấp', c: '(c) Giữ chân kém', d: '(d) Bên ngoài' } as Record<string, string>
const DEC = { keep: 'Giữ', increase: 'Tăng nỗ lực', cut: 'Cắt phạm vi', change: 'Đổi cách làm', stop: 'Dừng' } as Record<string, string>

const KINDS: PeriodKind[] = ['day', 'week', 'month', 'quarter', 'year', 'kickoff']
const PAGE = 30

/** Lịch sử Kaizen (§14.8): tìm theo từ khoá đỏ, nhóm nguyên nhân, quyết định. */
export default function History() {
  const { toast, go } = useApp()
  const [all, setPeriods] = useState<Period[]>([])
  const [krs, setKrs] = useState<KR[]>([])
  const [q, setQ] = useState('')
  const [kind, setKind] = useState<PeriodKind | 'all'>('all')
  const [max, setMax] = useState(PAGE)

  useEffect(() => {
    listAll<Period>('periods', 'start_date')
      .then(async (ps) => {
        const withK = ps.filter((p) => p.kaizen && Object.keys(p.kaizen).length).reverse()
        setPeriods(withK)
        setKrs(await listIn<KR>('key_results', 'period_id', withK.filter((p) => p.kaizen.diagnoses || p.kaizen.decisions).map((p) => p.id)))
      })
      .catch((e) => toast(errMsg(e)))
  }, [toast])

  const periods = useMemo(() => byKind(all, kind), [all, kind])
  const stats = useMemo(() => keywordStats(periods.map((p) => p.kaizen)), [periods])
  const groups = useMemo(() => {
    const c: Record<string, number> = {}
    for (const p of periods) for (const d of Object.values(p.kaizen.diagnoses ?? {})) c[d.group] = (c[d.group] ?? 0) + 1
    return c
  }, [periods])
  const needle = q.trim().toLowerCase()
  const shown = periods.filter((p) => {
    if (!needle) return true
    const k = p.kaizen
    const hay = [k.causes, k.assessment, ...(k.keywords ?? []), ...(k.lessons ?? []).map((l) => l.text + ' ' + l.keyword), ...(k.num_lessons ?? []).map((l) => l.text), ...Object.values(k.diagnoses ?? {}).map((d) => GROUP[d.group] + ' ' + d.evidence), ...Object.values(k.decisions ?? {}).map((d) => DEC[d.decision] + ' ' + d.reason)]
      .join(' ')
      .toLowerCase()
    return hay.includes(needle)
  })

  const top = stats[0]?.count ?? 1
  const lessonCount = periods.reduce((n, p) => n + lessonsOf(p.kaizen).length, 0)

  return (
    <div className="stack">
      <h1>Lịch sử Kaizen</h1>
      <div className="hk-f" role="group" aria-label="Lọc theo cấp">
        {(['all', ...KINDS.filter((k) => all.some((p) => p.kind === k))] as const).map((k) => (
          <button
            key={k}
            className="chip"
            aria-pressed={kind === k}
            onClick={() => {
              setKind(k)
              setMax(PAGE)
            }}
          >
            {k === 'all' ? 'Tất cả' : KIND[k]} {byKind(all, k).length}
          </button>
        ))}
      </div>
      <div className="hk-top">
        <div className="stiles">
          <StatTile label="Bản Kaizen" value={periods.length} />
          <StatTile label="Bài học" value={lessonCount} />
          <StatTile label="Từ khoá đỏ" value={stats.length} />
        </div>
        <section className="sec">
          <h3>Nguyên nhân lặp lại nhiều nhất</h3>
          <div className="hk-rank">
            {stats.slice(0, 6).map((x) => (
              <button key={x.keyword} onClick={() => setQ(x.keyword)} title="Bấm để lọc theo từ khoá này">
                <span>{x.keyword}</span>
                <span className="stile-bar">
                  <i style={{ width: (x.count / top) * 100 + '%' }} />
                </span>
                <b>×{x.count}</b>
              </button>
            ))}
            {!stats.length && <span className="note">Chưa có từ khoá đỏ.</span>}
          </div>
          {Object.keys(groups).length > 0 && (
            <p className="note">
              Kaizen số liệu:{' '}
              {Object.entries(groups)
                .map(([g, n]) => `${GROUP[g]} ×${n}`)
                .join(' · ')}
            </p>
          )}
        </section>
      </div>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm từ khoá, bài học, quyết định…" aria-label="Tìm" />
      <section className="sec">
        {!shown.length && <p className="note">Không có bản Kaizen nào khớp.</p>}
        {shown.slice(0, max).map((p) => {
          const k = p.kaizen
          const ls = lessonsOf(k)
          const decs = Object.entries(k.decisions ?? {})
          return (
            <details key={p.id} className="hk-row">
              <summary>
                <b>
                  {KIND[p.kind]} {fmtDMY(p.start_date)}
                </b>
                <span className="hk-l">{ls[0] ?? k.causes?.trim() ?? k.assessment?.trim() ?? (decs.length ? `${decs.length} quyết định` : 'Chưa có bài học')}</span>
                <span className="kws">
                  {(k.keywords ?? []).slice(0, 2).map((w) => (
                    <span key={w} className="kw kwb">
                      {w}
                    </span>
                  ))}
                  {(k.keywords?.length ?? 0) > 2 && <span className="note">+{k.keywords!.length - 2}</span>}
                </span>
              </summary>
              <div className="hk-d">
                {k.assessment?.trim() && <p>Đánh giá: {k.assessment}</p>}
                {k.causes?.trim() && <p>Nguyên nhân: {k.causes}</p>}
                {(k.keywords?.length ?? 0) > 2 && <p>Từ khoá: {k.keywords!.join(', ')}</p>}
                {ls.map((l, i) => (
                  <p key={i}>
                    Bài học: <b>{l}</b>
                  </p>
                ))}
                {Object.entries(k.diagnoses ?? {}).map(([id, d]) => (
                  <p key={id}>
                    Chẩn đoán {krs.find((x) => x.id === id)?.title ?? ''}: {GROUP[d.group]} · {d.evidence}
                  </p>
                ))}
                {decs.map(([id, d]) => (
                  <p key={'d' + id}>
                    Quyết định {krs.find((x) => x.id === id)?.title ?? ''}: <b>{DEC[d.decision]}</b> {d.reason}
                  </p>
                ))}
                <button className="linkbtn" style={{ justifySelf: 'start' }} onClick={() => go(p.kind === 'day' ? 'day' : p.kind, p.start_date)}>
                  Mở {KIND[p.kind].toLowerCase()} này
                </button>
              </div>
            </details>
          )
        })}
        {shown.length > max && (
          <button className="btn" onClick={() => setMax((n) => n + PAGE)}>
            Xem thêm {Math.min(PAGE, shown.length - max)} / còn {shown.length - max}
          </button>
        )}
      </section>
    </div>
  )
}
