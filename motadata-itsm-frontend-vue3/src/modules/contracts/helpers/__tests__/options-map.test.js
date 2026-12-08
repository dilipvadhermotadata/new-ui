import { describe, it, expect } from 'vitest'
import { contractStatusColor } from '../options-map'

describe('contractStatusColor', () => {
  // Values mirror the legacy system-tags-row switch, so the port keeps the
  // colours users already know.
  it('maps every contract state to a semantic token, never a literal colour', () => {
    expect(contractStatusColor()).toEqual({
      not_started: 'var(--secondary-orange)',
      active: 'var(--secondary-green)',
      expired: 'var(--neutral-regular)',
      cancelled: 'var(--secondary-red)',
    })
  })

  it('hands back a fresh object, so a caller cannot mutate the shared map', () => {
    contractStatusColor().active = 'red'
    expect(contractStatusColor().active).toBe('var(--secondary-green)')
  })
})
