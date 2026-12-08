import { describe, it, expect, vi } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key }),
}))

import MPagination from '@ui/components/Pagination/Pagination.vue'

describe('MPagination default pageSizeOptions', () => {
  const defaultFactory = MPagination.props.pageSizeOptions.default
  const defaults = defaultFactory()

  it('exposes 10, 25, 50, 100 as the default options', () => {
    expect(defaults).toEqual(['10', '25', '50', '100'])
  })

  it('includes 100 — the new option required by LPS_001', () => {
    expect(defaults).toContain('100')
  })

  it('keeps the legacy options so existing user prefs still resolve', () => {
    expect(defaults).toContain('10')
    expect(defaults).toContain('25')
    expect(defaults).toContain('50')
  })
})
