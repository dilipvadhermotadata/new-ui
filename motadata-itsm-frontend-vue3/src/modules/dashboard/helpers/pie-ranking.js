// Past this many slices a pie stops being readable, so the ranking chip appears.
export const RANKING_THRESHOLD = 12
export const RANKING_COUNTS = [5, 10, 15, 20, 25, 50]
export const DEFAULT_RANKING = Object.freeze({ mode: 'top', count: 10 })

// Qualifications move with their slices because drill-down reads qualifications[point.index];
// "Other" gets none, so clicking it never drills down.
export function rankPieSeries(series, { mode, count }, otherLabel) {
  const data = series.data || []
  if (mode === 'all' || data.length <= RANKING_THRESHOLD) return series

  const ranked = data
    .map((point, index) => ({ point, qualification: (series.qualifications || [])[index] }))
    .sort((a, b) => (b.point.y || 0) - (a.point.y || 0))
  const size = Math.min(Math.max(count, 1), ranked.length)
  const kept = mode === 'bottom' ? ranked.slice(ranked.length - size) : ranked.slice(0, size)
  const restTotal = ranked
    .filter((entry) => !kept.includes(entry))
    .reduce((sum, entry) => sum + (entry.point.y || 0), 0)
  const restCount = ranked.length - kept.length

  return {
    ...series,
    data: [
      ...kept.map((entry) => entry.point),
      ...(restCount
        ? [{ name: `${otherLabel} (${restCount})`, y: restTotal, color: 'var(--neutral-light)' }]
        : []),
    ],
    qualifications: kept.map((entry) => entry.qualification),
  }
}
