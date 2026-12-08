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

vi.mock('@components/bulk-action-menu.vue', () => ({
  default: {
    name: 'BulkActionMenu',
    props: ['actions'],
    template:
      '<div class="bulk-action-menu"><slot v-for="a in actions" :key="a" :name="a" :hide="() => {}" /></div>',
  },
}))

vi.mock('../action-menu-items/delete.vue', () => ({
  default: { name: 'Delete', template: '<div />', props: ['moduleName', 'handleDeleteItems'] },
}))

import QuantityBulkActions from '../../components/quantity-container/bulk-actions.vue'

describe('QuantityBulkActions', () => {
  const defaultProps = {
    selectedItemIds: [1, 2],
    toggleSelectAll: vi.fn(),
    refreshList: vi.fn(),
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(QuantityBulkActions, {
      props: { ...defaultProps, ...overrides },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('BulkActions')
  })

  it('passes delete action to BulkActionMenu', () => {
    const wrapper = wrap()
    const menu = wrapper.findComponent({ name: 'BulkActionMenu' })
    expect(menu.exists()).toBe(true)
    expect(menu.props('actions')).toEqual(['delete'])
  })

  it('unselectAll calls toggleSelectAll', () => {
    const wrapper = wrap()
    wrapper.vm.unselectAll()
    expect(defaultProps.toggleSelectAll).toHaveBeenCalled()
  })

  it('bulkDelete calls bulkDeleteFn with selectedItemIds and then refreshList', async () => {
    const bulkDeleteFn = vi.fn().mockResolvedValue({})
    const wrapper = wrap({ bulkDeleteFn })
    await wrapper.vm.bulkDelete()
    expect(bulkDeleteFn).toHaveBeenCalledWith([1, 2])
    expect(defaultProps.refreshList).toHaveBeenCalled()
  })

  it('bulkDelete does nothing when bulkDeleteFn is not provided', () => {
    const wrapper = wrap({ bulkDeleteFn: undefined })
    const result = wrapper.vm.bulkDelete()
    expect(result).toBeUndefined()
  })
})
