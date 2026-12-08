import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({
    t: (key) => key,
    tc: (key) => key,
  })),
}))

import { getDashboardAccessLevelOptions } from '../dashboard-access-level'

describe('getDashboardAccessLevelOptions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns an array of options', () => {
    const options = getDashboardAccessLevelOptions()
    expect(Array.isArray(options)).toBe(true)
    expect(options.length).toBe(3)
  })

  it('includes public option', () => {
    const options = getDashboardAccessLevelOptions()
    expect(options.find((o) => o.key === 'public')).toBeTruthy()
  })

  it('includes private option', () => {
    const options = getDashboardAccessLevelOptions()
    expect(options.find((o) => o.key === 'private')).toBeTruthy()
  })

  it('includes restricted option', () => {
    const options = getDashboardAccessLevelOptions()
    expect(options.find((o) => o.key === 'restricted')).toBeTruthy()
  })

  it('each option has id, key and text fields', () => {
    const options = getDashboardAccessLevelOptions()
    options.forEach((option) => {
      expect(option).toHaveProperty('id')
      expect(option).toHaveProperty('key')
      expect(option).toHaveProperty('text')
    })
  })

  it('id and key match for each option', () => {
    const options = getDashboardAccessLevelOptions()
    options.forEach((option) => {
      expect(option.id).toBe(option.key)
    })
  })
})
