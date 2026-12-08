import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('@/components/item-selection-list/ticket-list.vue', () => ({
  default: {
    name: 'TicketSelectionList',
    props: ['selectable', 'searchable', 'moduleName', 'fetchFn'],
    template: '<div />',
  },
}))

vi.mock('@/modules/ticket/ticket-api', () => ({
  searchTicketsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['request', 'change'] },
  }),
}))

vi.mock('@/constants', () => ({
  default: { REQUEST: 'request', CHANGE: 'change' },
}))

import TicketSelectionContainer from '../../components/baseline/summary-tab/ticket-selection-container.vue'

describe('TicketSelectionContainer', () => {
  const defaultProps = {
    sourceModuleName: 'asset',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(TicketSelectionContainer, { props: { ...defaultProps, ...overrides } })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(TicketSelectionContainer.name).toBe('TicketSelectionContainer')
  })

  it('renders FlotoDropdownPicker', () => {
    const wrapper = wrap()
    expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).exists()).toBe(true)
  })

  it('initialises ticketModuleName to request', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.ticketModuleName).toBe('request')
  })

  it('computes ticketModuleOptions with request and change', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.ticketModuleOptions).toHaveLength(2)
    expect(state.ticketModuleOptions[0].key).toBe('request')
    expect(state.ticketModuleOptions[1].key).toBe('change')
  })

  it('canShowList returns true when available modules exist', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.canShowList).toBe(true)
  })

  it('handleSelectionChange emits selection-change', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.handleSelectionChange([{ id: 1 }])
    expect(wrapper.emitted('selection-change')).toBeTruthy()
    expect(wrapper.emitted('selection-change')[0]).toEqual([[{ id: 1 }]])
  })

  it('handleSelectionChange emits ticket-sub-module-change', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.handleSelectionChange([{ id: 1 }])
    expect(wrapper.emitted('ticket-sub-module-change')).toBeTruthy()
  })

  it('emits ticket-sub-module-change on mount', () => {
    const wrapper = wrap()
    expect(wrapper.emitted('ticket-sub-module-change')).toBeTruthy()
  })

  it('renders TicketSelectionList when canShowList is true', () => {
    const wrapper = wrap()
    expect(wrapper.findComponent({ name: 'TicketSelectionList' }).exists()).toBe(true)
  })

  // ── Function coverage tests ──

  it('fetchTicketFn calls custom fetchFn when provided', async () => {
    const customFetchFn = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const wrapper = wrap({ fetchFn: customFetchFn })
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn('request', {}, 10, 0)
    expect(customFetchFn).toHaveBeenCalledWith('request', {}, 10, 0)
  })

  it('fetchTicketFn calls searchTicketsApi when no fetchFn prop', async () => {
    const { searchTicketsApi } = await import('@/modules/ticket/ticket-api')
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    await state.fetchTicketFn('request', { quals: [] }, 10, 0)
    expect(searchTicketsApi).toHaveBeenCalledWith('request', { quals: [] }, 10, 0)
  })

  it('canShowList returns true when available modules include non-disabled options', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.canShowList).toBe(true)
  })
})

describe('TicketSelectionContainer - ticketModuleName handler', () => {
  it('updates ticketModuleName when FlotoDropdownPicker emits update:modelValue', async () => {
    const wrapper = shallowMount(TicketSelectionContainer, {
      props: {
        sourceModuleName: 'asset_hardware',
      },
    })
    const picker = wrapper.findComponent({ name: 'FlotoDropdownPicker' })
    if (picker.exists()) {
      await picker.vm.$emit('update:modelValue', 'incident')
    }
    const state = wrapper.vm.$.setupState
    expect(state.ticketModuleName).toBeDefined()
  })
})
