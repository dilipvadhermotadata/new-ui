import { describe, it, expect } from 'vitest'
import { reportTypeOptions } from '../report-types'

describe('report-types', () => {
  it('returns 5 report type options', () => {
    expect(reportTypeOptions).toHaveLength(5)
  })

  it('contains all expected keys', () => {
    const keys = reportTypeOptions.map((o) => o.key)
    expect(keys).toEqual(['tabular', 'matrix', 'summary', 'plugin', 'query'])
  })

  it('each option has text and key', () => {
    reportTypeOptions.forEach((opt) => {
      expect(opt).toHaveProperty('text')
      expect(opt).toHaveProperty('key')
    })
  })
})
