import { describe, it, expect, vi } from 'vitest'

vi.mock('@/utils/color', () => ({
  colors: {
    'secondary-yellow': '#ffc107',
    primary: '#099dd9',
    success: '#28a745',
    error: '#dc3545',
  },
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootPluaralTranslator: () => (k) => `tc:${k}`,
}))

import projectStatus from '../status'

describe('projectStatus()', () => {
  it('returns exactly 5 status definitions', () => {
    const statuses = projectStatus()
    expect(statuses).toHaveLength(5)
  })

  it('has correct ids in order', () => {
    const ids = projectStatus().map((s) => s.id)
    expect(ids).toEqual(['open', 'planning', 'implementation', 'cancelled', 'closed'])
  })

  it('each status has id, key, text, and color', () => {
    for (const s of projectStatus()) {
      expect(s).toEqual(
        expect.objectContaining({
          id: expect.any(String),
          key: expect.any(String),
          text: expect.any(String),
          color: expect.any(String),
        })
      )
    }
  })

  it('open uses secondary-yellow color', () => {
    const open = projectStatus().find((s) => s.id === 'open')
    expect(open.color).toBe('#ffc107')
  })

  it('cancelled uses error color', () => {
    const cancelled = projectStatus().find((s) => s.id === 'cancelled')
    expect(cancelled.color).toBe('#dc3545')
  })
})
