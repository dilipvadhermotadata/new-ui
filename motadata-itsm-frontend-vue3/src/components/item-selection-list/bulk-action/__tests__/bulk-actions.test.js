import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockUpdateSoftwareLicenseApi = vi.fn().mockResolvedValue({})

vi.mock('@/modules/software-license/software-license-api', () => ({
  updateSoftwareLicenseApi: (...args) => mockUpdateSoftwareLicenseApi(...args),
}))

vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
  createI18n: () => ({ global: { t: (k) => k } }),
}))

vi.mock('@/components/bulk-action-menu.vue', () => ({
  default: {
    name: 'BulkActionMenu',
    props: ['actions'],
    template: '<div><slot name="allocate" :hide="() => {}" /></div>',
  },
}))

vi.mock('../allocate.vue', () => ({
  default: {
    name: 'Allocate',
    props: ['moduleName'],
    emits: ['handle-allocate-action', 'trigger'],
    template: '<div class="allocate-stub" />',
  },
}))

import BulkActions from '../bulk-actions.vue'

const mountComp = (props = {}) =>
  mount(BulkActions, {
    props: {
      moduleName: 'test_module',
      selectedItemIds: [],
      items: [],
      toggleSelectAll: vi.fn(),
      refreshList: vi.fn(),
      ...props,
    },
  })

describe('BulkActions', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('resourceId')).toBeUndefined()
    expect(wrapper.props('mode')).toBeUndefined()
  })

  it('actions is empty when mode is not license_installation', () => {
    const wrapper = mountComp({ mode: 'other' })
    const state = wrapper.vm.$.setupState
    expect(state.actions).toEqual([])
  })

  it('actions includes allocate when mode is license_installation', () => {
    const wrapper = mountComp({ mode: 'license_installation' })
    const state = wrapper.vm.$.setupState
    expect(state.actions).toEqual(['allocate'])
  })

  it('selectedItems maps ids to items', () => {
    const items = [
      { id: 1, name: 'A' },
      { id: 2, name: 'B' },
    ]
    const wrapper = mountComp({ selectedItemIds: [1], items })
    const state = wrapper.vm.$.setupState
    expect(state.selectedItems).toEqual([{ id: 1, name: 'A' }])
  })

  it('selectedItems handles missing items gracefully', () => {
    const wrapper = mountComp({ selectedItemIds: [99], items: [] })
    const state = wrapper.vm.$.setupState
    expect(state.selectedItems).toEqual([undefined])
  })

  it('handleAllocateAction calls updateSoftwareLicenseApi and emits refresh', async () => {
    const refreshList = vi.fn()
    const wrapper = mountComp({
      resourceId: 42,
      selectedItemIds: [1, 2],
      refreshList,
    })
    const state = wrapper.vm.$.setupState
    await state.handleAllocateAction()
    expect(mockUpdateSoftwareLicenseApi).toHaveBeenCalledWith({
      id: 42,
      allocatedAssetIds: [1, 2],
      appendAllocatedAssetIds: true,
    })
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(refreshList).toHaveBeenCalled()
  })

  it('unselectAll calls toggleSelectAll prop', () => {
    const toggleSelectAll = vi.fn()
    const wrapper = mountComp({ toggleSelectAll })
    const state = wrapper.vm.$.setupState
    state.unselectAll()
    expect(toggleSelectAll).toHaveBeenCalled()
  })
})
