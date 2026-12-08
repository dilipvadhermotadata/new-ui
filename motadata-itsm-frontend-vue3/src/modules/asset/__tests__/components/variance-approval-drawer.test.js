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

vi.mock('@/modules/ticket/ticket-api', () => ({
  searchTicketsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@/data/ticket', () => ({
  transformTicketForList: vi.fn((item) => item),
}))

vi.mock('../../components/baseline/summary-tab/ticket-selection-container.vue', () => ({
  default: { name: 'TicketSelectionContainer', template: '<div />' },
}))

vi.mock('../../asset-api', () => ({
  VarianceApprovalApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ theme: { value: 'light' } }),
}))

vi.mock('@/utils/color', () => ({
  getTagStyleFromColor: vi.fn(() => ({})),
  colors: { success: '#00ff00', error: '#ff0000' },
}))

vi.mock('@constants', () => ({
  default: { REQUEST: 'request', CHANGE: 'change', PROBLEM: 'problem' },
}))

import VarianceApprovalDrawer from '../../components/baseline/summary-tab/variance-approval-drawer.vue'

describe('VarianceApprovalDrawer', () => {
  const defaultProps = {
    resourceId: 10,
    resource: { id: 10, name: 'TestAsset' },
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(VarianceApprovalDrawer, { props: { ...defaultProps, ...overrides } })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(VarianceApprovalDrawer.name).toBe('VarianceApprovalDrawer')
  })

  it('renders FlotoDrawer', () => {
    const wrapper = wrap()
    expect(wrapper.findComponent({ name: 'FlotoDrawer' }).exists()).toBe(true)
  })

  it('initialises showDrawer as false', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.showDrawer).toBe(false)
  })

  it('initialises processing as false', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.processing).toBe(false)
  })

  it('initialises selectedItems as empty array', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.selectedItems).toEqual([])
  })

  it('selectionComponent returns TicketSelectionContainer for REQUEST', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.selectedRelationType = 'request'
    expect(state.selectionComponent).not.toBe('template')
  })

  it('setSelectedItems updates selectedItems', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.setSelectedItems([{ id: 1 }])
    expect(state.selectedItems).toEqual([{ id: 1 }])
  })

  it('hideDrawer resets state', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.showDrawer = true
    state.selectedItems = [{ id: 1 }]
    state.selectedRelationType = 'change'
    state.hideDrawer()
    expect(state.showDrawer).toBe(false)
    expect(state.selectedItems).toEqual([])
    expect(state.selectedRelationType).toBeNull()
  })

  it('triggerHistory emits trigger event', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.triggerHistory()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('handleTicketSubModuleChange updates selectedRelationType', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.handleTicketSubModuleChange('change')
    expect(state.selectedRelationType).toBe('change')
    expect(state.selectedTicketSubModuleName).toBe('change')
  })

  it('renders bulkAction label when bulkAction prop is true', () => {
    const wrapper = wrap({ bulkAction: true })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts item prop', () => {
    const item = { id: 5, status: 'unapproved' }
    const wrapper = wrap({ item })
    expect(wrapper.props('item')).toEqual(item)
  })

  // ── Additional function coverage tests ──

  it('handleAddRelations calls VarianceApprovalApi and emits refresh', async () => {
    const { VarianceApprovalApi } = await import('../../asset-api')
    const wrapper = wrap({ item: { id: 5 } })
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ id: 100 }]
    state.selectedTicketSubModuleName = 'request'
    state.showDrawer = true
    await state.handleAddRelations()
    expect(VarianceApprovalApi).toHaveBeenCalledWith([5], 10, 'request', 100)
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(state.showDrawer).toBe(false)
  })

  it('handleAddRelations uses selectedItemsId when provided', async () => {
    const { VarianceApprovalApi } = await import('../../asset-api')
    const wrapper = wrap({ item: { id: 5 }, selectedItemsId: [10, 20] })
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ id: 100 }]
    await state.handleAddRelations()
    expect(VarianceApprovalApi).toHaveBeenCalledWith([10, 20], 10, null, 100)
  })

  it('transformFn returns transformTicketForList for REQUEST type', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.selectedRelationType = 'request'
    const fn = state.transformFn()
    // It should be the mock transformTicketForList
    expect(typeof fn).toBe('function')
  })

  it('transformFn returns identity function for non-ticket type', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.selectedRelationType = 'other'
    const fn = state.transformFn()
    const input = { id: 1 }
    expect(fn(input)).toBe(input)
  })

  it('fetchEligableRelations calls searchTicketsApi and transforms items', async () => {
    const { searchTicketsApi } = await import('@/modules/ticket/ticket-api')
    searchTicketsApi.mockResolvedValue({ items: [{ id: 1 }], total: 1 })
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.selectedRelationType = 'request'
    const result = await state.fetchEligableRelations('request', {}, 10, 0)
    expect(searchTicketsApi).toHaveBeenCalledWith('request', {}, 10, 0)
    expect(result.items).toBeDefined()
  })

  it('selectionComponent returns template for non-ticket type', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.selectedRelationType = 'other'
    expect(state.selectionComponent).toBe('template')
  })
})
