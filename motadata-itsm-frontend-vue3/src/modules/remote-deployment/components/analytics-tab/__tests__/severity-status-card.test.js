import { describe, it, expect } from 'vitest'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import SeverityStatusCard from '../severity-status-card.vue'

const block = (total) => ({ statusdata: { successful: total, total }, successRate: '100.00' })

const mount = (severitySummary = {}) =>
  shallowMountWithPlugins(SeverityStatusCard, { props: { severitySummary } })

describe('analytics-tab/severity-status-card.vue', () => {
  it('lists only the severities the payload carries, in fixed severity order', () => {
    const w = mount({ low: block(1), critical: block(7), moderate: block(2) })
    expect(w.vm.$.setupState.severities.map((s) => s.key)).toEqual(['critical', 'moderate', 'low'])
  })

  it('sums the per-severity totals for the subtitle', () => {
    const w = mount({ low: block(1), critical: block(7) })
    expect(w.vm.$.setupState.total).toBe(8)
  })

  it('ignores blocks without statusdata', () => {
    const w = mount({ critical: { successRate: 0 }, important: block(3) })
    expect(w.vm.$.setupState.severities.map((s) => s.key)).toEqual(['important'])
  })
})
