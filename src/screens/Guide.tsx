import { Fragment, useMemo, useState } from 'react'
import guide from '../../docs/HUONG-DAN.md?raw'
import { parseMd, searchSections, splitSections, type Block, type Inline } from '../lib/md'

/** Trang Hướng dẫn: vẽ thẳng docs/HUONG-DAN.md (một nguồn cho repo và app). Sửa hướng dẫn thì sửa file .md. */
export default function Guide() {
  const { intro, sections } = useMemo(() => splitSections(parseMd(guide)), [])
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string[]>(() => sections.slice(0, 1).map((s) => s.id))
  const searching = q.trim() !== ''
  const shown = useMemo(() => searchSections(sections, q), [sections, q])
  const allOpen = open.length === sections.length
  const toggle = (id: string) => setOpen((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]))
  return (
    <div className="stack guide">
      <header className="guide-intro">
        {intro.map((b, i) => (
          <BlockView key={i} b={b} />
        ))}
      </header>
      <div className="guide-find">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm: chốt kaizen, thông báo, ROI…" aria-label="Tìm trong hướng dẫn" />
        {!searching && (
          <button className="btn" onClick={() => setOpen(allOpen ? [] : sections.map((s) => s.id))}>
            {allOpen ? 'Thu gọn hết' : 'Mở hết'}
          </button>
        )}
      </div>
      {searching && !shown.length && <p className="note">Không thấy mục nào khớp. Thử từ ngắn hơn, không cần gõ dấu.</p>}
      {shown.map((s) => {
        const on = searching || open.includes(s.id)
        return (
          <section key={s.id} className="guide-s">
            <h2>
              <button aria-expanded={on} aria-controls={'g-' + s.id} disabled={searching} onClick={() => toggle(s.id)}>
                <span>{s.title}</span>
                <i aria-hidden>{on ? '−' : '+'}</i>
              </button>
            </h2>
            {on && (
              <div className="guide-body" id={'g-' + s.id}>
                {s.blocks.map((b, i) => (
                  <BlockView key={i} b={b} />
                ))}
              </div>
            )}
          </section>
        )
      })}
    </div>
  )
}

function BlockView({ b }: { b: Block }) {
  switch (b.t) {
    case 'h': {
      const H = (`h${Math.min(4, b.level)}` as 'h1' | 'h2' | 'h3' | 'h4')
      return (
        <H>
          <Text v={b.text} />
        </H>
      )
    }
    case 'p':
      return (
        <p>
          <Text v={b.text} />
        </p>
      )
    case 'quote':
      return (
        <p className="note guide-quote">
          <Text v={b.text} />
        </p>
      )
    case 'ul':
    case 'ol': {
      const L = b.t
      return (
        <L>
          {b.items.map((it, i) => (
            <li key={i}>
              <Text v={it} />
            </li>
          ))}
        </L>
      )
    }
    case 'table':
      return (
        <div className="guide-tw">
          <table className="ktable">
            <thead>
              <tr>
                {b.head.map((c, i) => (
                  <th key={i}>
                    <Text v={c} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (
                    <td key={j} data-h={b.head[j]?.map((x) => x.v).join('')}>
                      <Text v={c} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    case 'hr':
      return null
  }
}

function Text({ v }: { v: Inline[] }) {
  return (
    <>
      {v.map((x, i) => (
        <Fragment key={i}>
          {x.t === 'b' ? (
            <b>{x.v}</b>
          ) : x.t === 'code' ? (
            <code>{x.v}</code>
          ) : x.t === 'a' ? (
            <a href={x.href} target="_blank" rel="noreferrer">
              {x.v}
            </a>
          ) : (
            x.v
          )}
        </Fragment>
      ))}
    </>
  )
}
