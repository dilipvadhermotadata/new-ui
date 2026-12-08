import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, opts) => (opts ? `${k}_${JSON.stringify(opts)}` : k), tc: (k) => k }),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => `formatted-${v}`),
}))

vi.mock('@/filters/duration', () => ({
  default: vi.fn((v) => `duration-${v}`),
}))

const mockGetTransitionDataApi = vi.fn().mockResolvedValue({
  data: [
    { transitionFieldName: 'Open', totalDuration: 100 },
    { transitionFieldName: 'Closed', totalDuration: 200 },
  ],
  items: [
    {
      performerName: 'Admin',
      createdAt: '2025-01-01',
      oldTransitionFieldName: 'Open',
      newTransitionFieldName: 'In Progress',
      duration: 50,
    },
  ],
})

vi.mock('../api', () => ({
  getTransitionDataApi: (...args) => mockGetTransitionDataApi(...args),
}))

vi.mock('../transition-bar.vue', () => ({
  default: {
    name: 'TransitionBar',
    template: '<div class="stub-TransitionBar" />',
    props: ['stackData'],
  },
}))

import TransitionDetails from '../transition-details.vue'

describe('TransitionDetails', () => {
  const defaultProps = {
    moduleName: 'request',
    transitionType: 'status_changed',
    resourceId: 1,
    fieldName: 'Status',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (props = {}) => {
    return shallowMount(TransitionDetails, {
      props: { ...defaultProps, ...props },
      global: {
        stubs: {
          FlotoCrudContainer: {
            template:
              '<div class="stub-FlotoCrudContainer"><slot name="add-controls" /><slot name="form" /><slot name="rail" :item="{ newTransitionFieldName: \'Open\' }" :is-first-item="true" :is-last-item="false" /><slot name="performerName" :item="{ performerName: \'Admin\' }" /><slot name="createdAt" :item="{ createdAt: \'2025-01-01\' }" /><slot name="transition" :item="{ oldTransitionFieldName: \'Open\', newTransitionFieldName: \'Closed\' }" :is-last-item="true" /><slot name="header-duration" /><slot name="duration" :item="{ duration: 100 }" :is-last-item="true" /></div>',
            props: ['fetchFn', 'columns', 'showNoData', 'scrollable', 'asTable'],
          },
        },
      },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('computes tableColumns with 5 columns', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.tableColumns.length).toBe(5)
  })

  it('tableColumns includes correct keys', () => {
    const wrapper = mountComponent()
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toEqual(['rail', 'transition', 'performerName', 'createdAt', 'duration'])
  })

  it('orders items oldest first so the last row is the current status', async () => {
    mockGetTransitionDataApi.mockResolvedValueOnce({
      data: [],
      items: [
        { createdAt: '2025-03-01', newTransitionFieldName: 'Closed' },
        { createdAt: '2025-01-01', newTransitionFieldName: 'Open' },
      ],
    })
    const wrapper = mountComponent()
    const result = await wrapper.vm.fetchFn()
    expect(result.items.map((i) => i.newTransitionFieldName)).toEqual(['Open', 'Closed'])
  })

  it('rolls a colour once per fetch and shares it with the bar segment', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.fetchFn()
    const openColor = wrapper.vm.statusColor('Open')
    // Same value on a second read — a fresh random per render would break the rail/bar match
    expect(wrapper.vm.statusColor('Open')).toBe(openColor)
    expect(wrapper.vm.barStacks.find((s) => s.transitionFieldName === 'Open').color).toBe(openColor)
    expect(wrapper.vm.statusColor('Unknown')).toBe('var(--neutral-light)')
  })

  it.each(['status_changed', 'stage_changed', 'technician_changed', 'technician_group_changed'])(
    'sets raisedAt from the earliest item for %s',
    async (transitionType) => {
      const wrapper = mountComponent({ transitionType })
      await wrapper.vm.fetchFn()
      expect(wrapper.vm.raisedAt).toBe('2025-01-01')
    }
  )

  it('displays field transition header with field name', () => {
    const wrapper = mountComponent()
    const html = wrapper.html()
    expect(html).toContain('field_transition')
  })

  it('fetchFn calls getTransitionDataApi with correct params', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.fetchFn()
    expect(mockGetTransitionDataApi).toHaveBeenCalledWith('request', 1, 'status_changed')
  })

  it('fetchFn updates transitionBarData', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.fetchFn()
    expect(wrapper.vm.transitionBarData).toEqual([
      { transitionFieldName: 'Open', totalDuration: 100 },
      { transitionFieldName: 'Closed', totalDuration: 200 },
    ])
  })

  it('getTotalDuration sums all durations from transitionBarData', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.fetchFn()
    expect(wrapper.vm.getTotalDuration).toBe(300)
  })

  it('renders performer name in slot', () => {
    const wrapper = mountComponent()
    expect(wrapper.html()).toContain('Admin')
  })

  // Problem/Change/Release records predating this release have no transition rows (no backfill),
  // so the empty response is a normal path here, not an edge case.
  describe('empty transition history', () => {
    const emptyResponse = { data: undefined, items: [], total: undefined }

    it('resolves fetchFn without throwing', async () => {
      mockGetTransitionDataApi.mockResolvedValueOnce(emptyResponse)
      const wrapper = mountComponent()
      await expect(wrapper.vm.fetchFn()).resolves.toEqual(emptyResponse)
    })

    it('yields a falsy total duration instead of NaN', async () => {
      mockGetTransitionDataApi.mockResolvedValueOnce(emptyResponse)
      const wrapper = mountComponent()
      await wrapper.vm.fetchFn()
      expect(wrapper.vm.getTotalDuration).toBeUndefined()
      expect(Number.isNaN(wrapper.vm.getTotalDuration)).toBe(false)
    })

    it('still renders the column headings', async () => {
      mockGetTransitionDataApi.mockResolvedValueOnce(emptyResponse)
      const wrapper = mountComponent()
      await wrapper.vm.fetchFn()
      expect(wrapper.vm.tableColumns.map((c) => c.key)).toEqual([
        'rail',
        'transition',
        'performerName',
        'createdAt',
        'duration',
      ])
      expect(wrapper.html()).not.toContain('NaN')
    })
  })

  it('fetchFn requests the stage transition for a change record', async () => {
    const wrapper = mountComponent({ moduleName: 'change', transitionType: 'stage_changed' })
    await wrapper.vm.fetchFn()
    expect(mockGetTransitionDataApi).toHaveBeenCalledWith('change', 1, 'stage_changed')
  })
})
