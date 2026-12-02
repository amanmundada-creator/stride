import { useId, useState } from 'react'

export interface Column { key: string; label: string; value: number; tooltip: string }

/**
 * Single-series column chart. One hue (the validated chart token), 4px rounded
 * tops on a shared baseline, 2px gaps, recessive grid. Hover, focus or tap a
 * column to read its value; a visually hidden table carries the same data.
 */
export function ColumnChart({ data, max, ticks, title, summary, tableHeaders, showEveryLabel = true, height = 150 }: {
  data: Column[]
  max: number
  ticks: { value: number; label: string }[]
  title: string
  summary: string
  tableHeaders: [string, string]
  showEveryLabel?: boolean
  height?: number
}) {
  const id = useId()
  const [active, setActive] = useState<number | null>(null)
  const W = 320
  const left = 30
  const top = 8
  const bottom = 22
  const plotH = height - top - bottom
  const n = Math.max(1, data.length)
  const slot = (W - left) / n
  const gap = Math.max(2, Math.min(10, slot * 0.28))
  const barW = slot - gap
  const y = (v: number) => top + plotH - (Math.max(0, v) / max) * plotH
  const r = Math.min(4, barW / 2)

  const labelIdx = new Set(showEveryLabel ? data.map((_, i) => i) : [0, Math.floor((n - 1) / 2), n - 1])

  return (
    <figure className="m-0">
      <figcaption className="sr-only">{title}</figcaption>
      <p className="tnum min-h-5 text-sm text-muted" aria-live="polite">{active != null ? data[active]!.tooltip : summary}</p>
      <svg viewBox={`0 0 ${W} ${height}`} className="mt-2 block w-full overflow-visible" aria-hidden onMouseLeave={() => setActive(null)}>
        {ticks.map((t) => (
          <g key={t.value}>
            <line x1={left} x2={W} y1={y(t.value)} y2={y(t.value)} stroke="var(--line)" strokeWidth={1} strokeDasharray={t.value === 0 ? undefined : '2 3'} />
            <text x={left - 6} y={y(t.value)} dy="0.32em" textAnchor="end" fontSize="10" fill="var(--muted)">{t.label}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const x = left + i * slot + gap / 2
          const yTop = y(d.value)
          const h = top + plotH - yTop
          const path = h <= 0 ? '' : h < r
            ? `M${x},${top + plotH}h${barW}v${-h}h${-barW}Z`
            : `M${x},${top + plotH}V${yTop + r}q0,${-r} ${r},${-r}h${barW - 2 * r}q${r},0 ${r},${r}V${top + plotH}Z`
          const dim = active != null && active !== i
          return (
            <g key={d.key} onMouseEnter={() => setActive(i)} onClick={() => setActive(active === i ? null : i)}>
              <rect x={left + i * slot} y={top} width={slot} height={plotH} fill="transparent" />
              {path && <path d={path} fill="var(--chart)" opacity={dim ? 0.45 : 1} style={{ transition: 'opacity 150ms' }} />}
              {labelIdx.has(i) && (
                <text x={x + barW / 2} y={height - 6} textAnchor="middle" fontSize="10" fill="var(--muted)">{d.label}</text>
              )}
            </g>
          )
        })}
      </svg>
      <table className="sr-only" aria-labelledby={`${id}-t`}>
        <caption id={`${id}-t`}>{title}</caption>
        <thead><tr><th scope="col">{tableHeaders[0]}</th><th scope="col">{tableHeaders[1]}</th></tr></thead>
        <tbody>{data.map((d) => <tr key={d.key}><th scope="row">{d.label}</th><td>{d.tooltip}</td></tr>)}</tbody>
      </table>
    </figure>
  )
}
