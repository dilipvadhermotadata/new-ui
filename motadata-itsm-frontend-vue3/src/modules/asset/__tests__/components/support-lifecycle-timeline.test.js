import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => (v ? String(v) : '---')),
}))

import SupportLifecycleTimeline from '../../components/support-lifecycle-timeline.vue'

// Reference dates for testing
const REL = new Date('2020-01-01').getTime()
const EOAS = new Date('2023-01-01').getTime()
const EOES = new Date('2025-01-01').getTime()
const EOL = new Date('2027-01-01').getTime()

describe('SupportLifecycleTimeline', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(SupportLifecycleTimeline, {
      props: { ...overrides },
    })

  it('renders without errors with no props', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders timeline-container div', () => {
    const wrapper = wrap()
    expect(wrapper.find('.timeline-container').exists()).toBe(true)
  })

  it('renders with releaseDate and endOfLife', () => {
    const wrapper = wrap({ releaseDate: REL, endOfLife: EOL })
    expect(wrapper.exists()).toBe(true)
  })

  it('hasMilestones is false when no dates provided', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.hasMilestones).toBe(false)
  })

  it('hasMilestones is true when dates provided', () => {
    const wrapper = wrap({ releaseDate: REL, endOfLifeDate: EOL })
    const state = wrapper.vm.$.setupState
    expect(state.hasMilestones).toBe(true)
  })

  it('hasSegments is false with only one milestone', () => {
    const wrapper = wrap({ releaseDate: REL })
    const state = wrapper.vm.$.setupState
    expect(state.hasSegments).toBe(false)
  })

  it('hasSegments is true with at least two milestones', () => {
    const wrapper = wrap({ releaseDate: REL, endOfLifeDate: EOL })
    const state = wrapper.vm.$.setupState
    expect(state.hasSegments).toBe(true)
  })

  it('milestones computed has correct count', () => {
    const wrapper = wrap({
      releaseDate: REL,
      endOfActiveSupportDate: EOAS,
      endOfExtendedSupportDate: EOES,
      endOfLifeDate: EOL,
    })
    const state = wrapper.vm.$.setupState
    expect(state.milestones.length).toBeGreaterThanOrEqual(2)
  })

  it('calculatePosition returns 0 for start date', () => {
    const wrapper = wrap({ releaseDate: REL, endOfLifeDate: EOL })
    const state = wrapper.vm.$.setupState
    const pos = state.calculatePosition(state.startDate)
    expect(pos).toBe(0)
  })

  it('calculatePosition returns 100 for end date', () => {
    const wrapper = wrap({ releaseDate: REL, endOfLifeDate: EOL })
    const state = wrapper.vm.$.setupState
    const pos = state.calculatePosition(state.endDate)
    expect(pos).toBe(100)
  })

  it('calculatePosition returns value between 0 and 100 for intermediate date', () => {
    const wrapper = wrap({ releaseDate: REL, endOfLifeDate: EOL })
    const state = wrapper.vm.$.setupState
    const midDate = new Date('2024-01-01')
    const pos = state.calculatePosition(midDate)
    expect(pos).toBeGreaterThan(0)
    expect(pos).toBeLessThan(100)
  })

  it('displays missing data note when only one milestone', () => {
    const wrapper = wrap({ releaseDate: REL })
    expect(wrapper.html()).toContain('further_lifecycle_data_not_available')
  })

  it('toDate handles null input', () => {
    // null dates should not produce milestones
    const wrapper = wrap({ releaseDate: null })
    const state = wrapper.vm.$.setupState
    expect(state.hasMilestones).toBe(false)
  })

  it('toDate handles zero input', () => {
    const wrapper = wrap({ releaseDate: 0 })
    const state = wrapper.vm.$.setupState
    expect(state.hasMilestones).toBe(false)
  })

  it('toDate handles number timestamp (seconds)', () => {
    const secondsTimestamp = Math.floor(REL / 1000) // Unix seconds
    const wrapper = wrap({ releaseDate: secondsTimestamp, endOfLifeDate: EOL })
    const state = wrapper.vm.$.setupState
    expect(state.hasMilestones).toBe(true)
  })

  it('segments have correct structure', () => {
    const wrapper = wrap({ releaseDate: REL, endOfLifeDate: EOL })
    const state = wrapper.vm.$.setupState
    expect(state.segments.length).toBeGreaterThan(0)
    expect(state.segments[0]).toHaveProperty('start')
    expect(state.segments[0]).toHaveProperty('end')
    expect(state.segments[0]).toHaveProperty('color')
  })

  it('getMilestoneLabelPosition returns correct value for start alignment', () => {
    const wrapper = wrap({ releaseDate: REL, endOfLifeDate: EOL })
    const state = wrapper.vm.$.setupState
    // First milestone at position 0 → alignment 'start'
    const pos = state.getMilestoneLabelPosition(0)
    expect(pos).toBe('0')
  })

  it('getMilestoneLabelTransform returns correct transform', () => {
    const wrapper = wrap({ releaseDate: REL, endOfLifeDate: EOL })
    const state = wrapper.vm.$.setupState
    const transform = state.getMilestoneLabelTransform(0)
    expect(typeof transform).toBe('string')
  })
})
