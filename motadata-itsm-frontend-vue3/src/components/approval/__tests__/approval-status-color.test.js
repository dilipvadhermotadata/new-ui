import { describe, it, expect } from 'vitest'
import { colors } from '@/utils/color'
import { approvalStatusColor } from '../approval-status-color'

describe('approvalStatusColor', () => {
  it.each([
    ['pending', 'orange'],
    ['referred_back', 'orange'],
    ['rejected', 'error'],
    ['approved', 'success'],
    ['pre_approved', 'success'],
  ])('maps %s to colors.%s', (status, colorKey) => {
    expect(approvalStatusColor(status)).toBe(colors[colorKey])
  })

  it.each([['unknown'], [undefined], [null], ['']])(
    'falls back to neutral-light for %s',
    (status) => {
      expect(approvalStatusColor(status)).toBe(colors['neutral-light'])
    }
  )
})
