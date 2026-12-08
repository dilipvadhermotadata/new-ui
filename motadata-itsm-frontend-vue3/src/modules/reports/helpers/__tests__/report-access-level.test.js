import { describe, it, expect, vi } from 'vitest'
import { getReportAccessLevelOptions } from '../report-access-level'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
  }),
}))

describe('report-access-level', () => {
  it('should return access level options with correct structure', () => {
    const options = getReportAccessLevelOptions()
    expect(options).toHaveLength(3)
  })

  it('should have public, private, and restricted options', () => {
    const options = getReportAccessLevelOptions()
    const keys = options.map((o) => o.key)
    expect(keys).toContain('public')
    expect(keys).toContain('private')
    expect(keys).toContain('restricted')
  })

  it('should have correct id and text for each option', () => {
    const options = getReportAccessLevelOptions()
    options.forEach((option) => {
      expect(option.id).toBe(option.key)
      expect(option.text).toBeDefined()
    })
  })
})
