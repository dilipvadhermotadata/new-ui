import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    SLA_POLICY: 'sla_policy',
  },
}))
vi.mock('@data/sla', () => ({
  transformSlaForList: vi.fn((item) => ({ ...item, transformed: true })),
}))
vi.mock('@components/relation/relation-api', () => ({
  getRelationsApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  deleteRelationApi: vi.fn(() => Promise.resolve()),
  getEligableRelationApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  bulkAddRelationApi: vi.fn(() => Promise.resolve()),
}))
vi.mock('../sla-list.vue', () => ({
  default: { template: '<div />', name: 'SLASelectionList' },
}))

import { shallowMount } from '@vue/test-utils'
import SlaRelationSelection from '../sla-relation-selection.vue'

function mount(props = {}) {
  return shallowMount(SlaRelationSelection, {
    props: {
      resourceId: 1,
      ...props,
    },
  })
}

describe('SlaRelationSelection', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without error', () => {
    expect(mount().exists()).toBe(true)
  })

  it('isAddDrawerOpen starts as false', () => {
    const wrapper = mount()
    expect(wrapper.vm.isAddDrawerOpen).toBe(false)
  })

  it('selectedItems starts as empty array', () => {
    const wrapper = mount()
    expect(wrapper.vm.selectedItems).toEqual([])
  })

  it('processing starts as false', () => {
    const wrapper = mount()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('renderCount starts at 1', () => {
    const wrapper = mount()
    expect(wrapper.vm.renderCount).toBe(1)
  })

  it('handleDrawerShow sets isAddDrawerOpen to true and clears selectedItems', () => {
    const wrapper = mount()
    wrapper.vm.selectedItems = [1, 2]
    wrapper.vm.handleDrawerShow()
    expect(wrapper.vm.isAddDrawerOpen).toBe(true)
    expect(wrapper.vm.selectedItems).toEqual([])
  })

  it('handleDrawerHide sets isAddDrawerOpen to false and increments renderCount', () => {
    const wrapper = mount()
    wrapper.vm.isAddDrawerOpen = true
    wrapper.vm.handleDrawerHide()
    expect(wrapper.vm.isAddDrawerOpen).toBe(false)
    expect(wrapper.vm.renderCount).toBe(2)
  })

  it('selectionChange maps items to ids', () => {
    const wrapper = mount()
    wrapper.vm.selectionChange([{ id: 10 }, { id: 20 }])
    expect(wrapper.vm.selectedItems).toEqual([10, 20])
  })

  it('fetchEligableRelations calls getEligableRelationApi with correct params', async () => {
    const { getEligableRelationApi } = await import('@components/relation/relation-api')
    getEligableRelationApi.mockResolvedValue({ items: [{ id: 1 }], total: 1 })
    const wrapper = mount({ resourceId: 5 })
    await wrapper.vm.fetchEligableRelations(undefined, 10, 0)
    expect(getEligableRelationApi).toHaveBeenCalledWith(
      { moduleName: 'sla_policy', id: 5 },
      'sla_policy',
      undefined,
      10,
      0
    )
  })

  it('fetchRelations calls getRelationsApi with correct params', async () => {
    const { getRelationsApi } = await import('@components/relation/relation-api')
    getRelationsApi.mockResolvedValue({ items: [{ id: 1 }], total: 1 })
    const wrapper = mount({ resourceId: 7 })
    await wrapper.vm.fetchRelations(undefined, 10, 0)
    expect(getRelationsApi).toHaveBeenCalledWith('sla_policy', 7, 'sla_policy', 'related', 10, 0)
  })
})
