/** Vòng tiến độ: số % ở giữa. Không có số thì hiện "–". Màu chỉ để nhấn, chữ bên cạnh luôn nói rõ tình trạng. */
export function Ring({ pct, color = 'none', size = 64 }: { pct: number | null; color?: string; size?: number }) {
  const r = 42
  const len = 2 * Math.PI * r
  const p = Math.max(0, Math.min(100, pct ?? 0))
  return (
    <span className={'pring ' + color} style={{ width: size, height: size }} role="img" aria-label={pct === null ? 'Chưa có số' : `${pct}%`}>
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle cx="50" cy="50" r={r} />
        {p > 0 && <circle className="v" cx="50" cy="50" r={r} strokeDasharray={`${(p / 100) * len} ${len}`} transform="rotate(-90 50 50)" />}
      </svg>
      <b aria-hidden>{pct === null ? '–' : pct + '%'}</b>
    </span>
  )
}
