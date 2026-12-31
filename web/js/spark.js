// Мини-график в плитке.
export function sparkline(values, { color = 'var(--accent)', width = 100, height = 24 } = {}) {
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1
  const pad = 2, h = height - pad * 2
  const pts = values.map((v, i) => `${+(i * width / (values.length - 1)).toFixed(2)},${+(pad + h - ((v - min) / span) * h).toFixed(2)}`).join(' ')
  return `<svg class="dc-spark" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none"><polyline fill="none" stroke="${color}" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" points="${pts}"/></svg>`
}
