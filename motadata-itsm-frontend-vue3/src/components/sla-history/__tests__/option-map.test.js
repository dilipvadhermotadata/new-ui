import { describe, it, expect, vi } from 'vitest'

vi.mock('@/utils/get-module-translator', () => ({
  getRootPluaralTranslator: () => (k) => k,
}))

import {
  slaTypeOptions,
  slaTargateTypeOptions,
  slaTargateStatusOptions,
  slaOperationalHourTypeOptions,
} from '../option-map'

describe('sla-history/option-map', () => {
  it('slaTypeOptions returns 3 options', () => {
    const opts = slaTypeOptions()
    expect(opts).toHaveLength(3)
    expect(opts[0].key).toBe('sla')
    expect(opts[1].key).toBe('ola')
    expect(opts[2].key).toBe('uc')
  })

  it('slaTargateTypeOptions returns 2 options', () => {
    const opts = slaTargateTypeOptions()
    expect(opts).toHaveLength(2)
    expect(opts[0].key).toBe('first_response')
    expect(opts[1].key).toBe('resolution')
  })

  it('slaTargateStatusOptions returns 5 options', () => {
    const opts = slaTargateStatusOptions()
    expect(opts).toHaveLength(5)
    const keys = opts.map((o) => o.key)
    expect(keys).toContain('running')
    expect(keys).toContain('achieved')
    expect(keys).toContain('breached')
  })

  it('slaOperationalHourTypeOptions returns 2 options', () => {
    const opts = slaOperationalHourTypeOptions()
    expect(opts).toHaveLength(2)
    expect(opts[0].key).toBe('calendar_hours')
    expect(opts[1].key).toBe('business_hours')
  })
})
