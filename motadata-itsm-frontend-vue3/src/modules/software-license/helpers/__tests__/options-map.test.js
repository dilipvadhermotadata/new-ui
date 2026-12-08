import { describe, it, expect } from 'vitest'
import { getLicenseUtilization, getLicenseExpiry } from '../options-map'

describe('getLicenseUtilization', () => {
  it('is null when the license has no purchase count to measure against', () => {
    expect(getLicenseUtilization({})).toBeNull()
    expect(getLicenseUtilization({ purchaseCount: 0, allocationCount: 3 })).toBeNull()
    expect(getLicenseUtilization()).toBeNull()
  })

  it('rounds allocated over purchased to a percent', () => {
    expect(getLicenseUtilization({ purchaseCount: 40, allocationCount: 32 })).toMatchObject({
      percent: 80,
      state: 'healthy',
      tone: 'success',
    })
    expect(getLicenseUtilization({ purchaseCount: 3, allocationCount: 1 }).percent).toBe(33)
    expect(getLicenseUtilization({ purchaseCount: 5 }).percent).toBe(0)
  })

  it('flags more seats allocated than purchased even without compliance limits', () => {
    expect(getLicenseUtilization({ purchaseCount: 10, allocationCount: 12 })).toMatchObject({
      percent: 120,
      state: 'over_utilized',
      tone: 'error',
      color: 'var(--secondary-red)',
    })
  })

  it('applies the record own under / over limits only while compliance is on', () => {
    const limits = { underUtilizationLimit: 50, overUtilizationLimit: 90 }
    const at = (allocationCount, compliance = true) =>
      getLicenseUtilization({ purchaseCount: 100, allocationCount, compliance, ...limits }).state
    expect(at(30)).toBe('under_utilized')
    expect(at(70)).toBe('healthy')
    expect(at(95)).toBe('over_utilized')
    expect(at(30, false)).toBe('healthy')
    expect(at(95, false)).toBe('healthy')
  })
})

describe('getLicenseExpiry', () => {
  const DAY = 24 * 60 * 60 * 1000
  const at = (days) => ({ expiryDate: Date.now() + days * DAY })

  it('stays hidden with no expiry date or one more than 30 days out', () => {
    expect(getLicenseExpiry({})).toBeNull()
    expect(getLicenseExpiry(at(45))).toBeNull()
  })

  it('warns in amber inside the 30-day window', () => {
    expect(getLicenseExpiry(at(18))).toMatchObject({
      days: 18,
      state: 'due_soon',
      color: 'var(--secondary-orange)',
    })
  })

  it('flags today and the past in red', () => {
    expect(getLicenseExpiry({ expiryDate: Date.now() })).toMatchObject({ state: 'today' })
    expect(getLicenseExpiry(at(-3))).toMatchObject({
      state: 'expired',
      color: 'var(--secondary-red)',
    })
  })
})
