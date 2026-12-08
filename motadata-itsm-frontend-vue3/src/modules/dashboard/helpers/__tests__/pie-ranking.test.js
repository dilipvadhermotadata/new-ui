import { describe, it, expect } from 'vitest'
import { rankPieSeries } from '../pie-ranking'

const series = {
  name: 'Requests',
  data: Array.from({ length: 14 }, (_, index) => ({ name: `p${index}`, y: index + 1 })),
  qualifications: Array.from({ length: 14 }, (_, index) => `q${index}`),
}

describe('rankPieSeries', () => {
  it('keeps the largest slices, folds the rest into Other and moves qualifications along', () => {
    const ranked = rankPieSeries(series, { mode: 'top', count: 3 }, 'Other')
    expect(ranked.data.map((p) => p.name)).toEqual(['p13', 'p12', 'p11', 'Other (11)'])
    expect(ranked.data[3].y).toBe(66)
    expect(ranked.qualifications).toEqual(['q13', 'q12', 'q11'])
  })

  it('keeps the smallest slices in bottom mode', () => {
    const ranked = rankPieSeries(series, { mode: 'bottom', count: 2 }, 'Other')
    expect(ranked.data.map((p) => p.name)).toEqual(['p1', 'p0', 'Other (12)'])
  })

  it('leaves the series alone in all mode or when it is short', () => {
    expect(rankPieSeries(series, { mode: 'all', count: 3 }, 'Other')).toBe(series)
    const short = { data: series.data.slice(0, 5) }
    expect(rankPieSeries(short, { mode: 'top', count: 3 }, 'Other')).toBe(short)
  })
})
