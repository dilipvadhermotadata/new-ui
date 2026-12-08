import { describe, it, expect } from 'vitest'
import { reportAvailableModules } from '../report-available-modules'

describe('report-available-modules', () => {
  it('is a non-empty array', () => {
    expect(Array.isArray(reportAvailableModules)).toBe(true)
    expect(reportAvailableModules.length).toBeGreaterThan(10)
  })

  it('contains string constants', () => {
    reportAvailableModules.forEach((mod) => {
      expect(typeof mod).toBe('string')
    })
  })
})
