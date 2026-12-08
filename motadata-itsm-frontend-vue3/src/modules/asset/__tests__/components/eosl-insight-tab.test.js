import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// ── Mocks ──
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('./support-lifecycle-timeline.vue', () => ({
  default: {
    name: 'SupportLifecycleTimeline',
    props: [
      'releaseDate',
      'endOfActiveSupport',
      'endOfLife',
      'endOfExtendedSupport',
      'longTermSupportDate',
      'ltsSupport',
    ],
    template: '<div class="timeline" />',
  },
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((val) => (val ? `formatted-${val}` : null)),
}))

vi.mock('@/filters/duration', () => ({
  default: vi.fn((val) => `${val}ms`),
}))

import EoslInsightTab from '../../components/eosl-insight-tab.vue'

describe('EoslInsightTab', () => {
  const defaultEoslData = {
    eoslStatus: 'active',
    releaseDate: '2023-01-01',
    endOfActiveSupportDate: '2025-01-01',
    endOfLifeDate: '2026-01-01',
    endOfExtendedSupportDate: '2027-01-01',
    longTermSupportDate: '2028-01-01',
    ltsSupport: true,
    activeSupportDuration: 86400000,
    extendedSupportDuration: 172800000,
  }

  const defaultResource = { id: 1, name: 'Test Asset' }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(EoslInsightTab, {
      props: {
        resource: defaultResource,
        eoslData: defaultEoslData,
        ...overrides,
      },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoContentLoader', () => {
    const wrapper = wrap()
    const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(loader.exists()).toBe(true)
  })

  it('passes loading prop to FlotoContentLoader', () => {
    const wrapper = wrap({ loading: true })
    const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    // With shallowMount, the stub doesn't expose props but does set attributes
    expect(loader.attributes('loading')).toBeDefined()
  })

  it('renders SupportLifecycleTimeline component', () => {
    const wrapper = wrap()
    const timeline = wrapper.findComponent({ name: 'SupportLifecycleTimeline' })
    expect(timeline.exists()).toBe(true)
  })

  it('passes timeline props from eoslData', () => {
    const wrapper = wrap()
    const timeline = wrapper.findComponent({ name: 'SupportLifecycleTimeline' })
    expect(timeline.props('releaseDate')).toBe('2023-01-01')
    expect(timeline.props('endOfActiveSupport')).toBe('2025-01-01')
    expect(timeline.props('endOfLife')).toBe('2026-01-01')
    expect(timeline.props('endOfExtendedSupport')).toBe('2027-01-01')
    expect(timeline.props('longTermSupportDate')).toBe('2028-01-01')
    expect(timeline.props('ltsSupport')).toBe(true)
  })

  it('computes statusColor for active status', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.statusColor).toBe('var(--secondary-green)')
  })

  it('computes statusColor for discontinued status', () => {
    const wrapper = wrap({
      eoslData: { ...defaultEoslData, eoslStatus: 'discontinued' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.statusColor).toBe('var(--secondary-red)')
  })

  it('computes statusColor for end_of_life status', () => {
    const wrapper = wrap({
      eoslData: { ...defaultEoslData, eoslStatus: 'end_of_life' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.statusColor).toBe('var(--secondary-red)')
  })

  it('computes statusColor for end_of_active_support status', () => {
    const wrapper = wrap({
      eoslData: { ...defaultEoslData, eoslStatus: 'end_of_active_support' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.statusColor).toBe('var(--secondary-orange)')
  })

  it('computes statusColor for end_of_extended_support status', () => {
    const wrapper = wrap({
      eoslData: { ...defaultEoslData, eoslStatus: 'end_of_extended_support' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.statusColor).toBe('var(--secondary-orange)')
  })

  it('returns neutral color for unknown status', () => {
    const wrapper = wrap({
      eoslData: { ...defaultEoslData, eoslStatus: 'unknown_status' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.statusColor).toBe('var(--neutral-regular)')
  })

  it('computes lifecycleRows from eoslData', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.lifecycleRows).toHaveLength(5)
    expect(state.lifecycleRows[0].label).toBe('release_date')
    expect(state.lifecycleRows[0].value).toBe('2023-01-01')
    expect(state.lifecycleRows[2].suffix).toBe('(EOL)')
  })

  it('computes remainingSupportRows from eoslData', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.remainingSupportRows).toHaveLength(2)
    expect(state.remainingSupportRows[0].label).toBe('active_support')
    expect(state.remainingSupportRows[1].label).toBe('extended_support')
  })

  it('handles empty eoslData gracefully', () => {
    const wrapper = wrap({ eoslData: {} })
    expect(wrapper.exists()).toBe(true)
    const state = wrapper.vm.$.setupState
    expect(state.lifecycleRows[0].value).toBeUndefined()
  })

  it('displays not_available when eoslStatus is missing', () => {
    const wrapper = wrap({ eoslData: {} })
    expect(wrapper.text()).toContain('not_available')
  })

  it('displays support_lifecycle title', () => {
    const wrapper = wrap()
    expect(wrapper.text()).toContain('support_lifecycle')
  })

  it('displays support_remaining title', () => {
    const wrapper = wrap()
    expect(wrapper.text()).toContain('support_remaining')
  })
})
