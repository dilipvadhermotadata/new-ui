import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockGetAddressApi = vi.fn().mockResolvedValue({ items: [], total: 0 })

vi.mock('@/modules/purchase-management/api/address-api.js', () => ({
  getAddressApi: (...args) => mockGetAddressApi(...args),
}))

import AddressSelectionList from '../address-selection-list.vue'

const FlotoCrudContainerStub = {
  name: 'FlotoCrudContainer',
  props: ['asTable', 'fetchFn', 'deleteFn', 'createFn', 'updateFn', 'columns', 'selectable', 'maxAllowedSelection'],
  template: '<div><slot name="add-controls" :create="() => {}" :refreshList="() => {}" /><slot :items="[]" /></div>',
  methods: { refresh() {} },
}

const mountComp = (props = {}) =>
  mount(AddressSelectionList, {
    props: { ...props },
    global: {
      stubs: {
        FlotoCrudContainer: FlotoCrudContainerStub,
      },
    },
  })

describe('AddressSelectionList', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComp()
    expect(wrapper.props('selectable')).toBe(false)
    expect(wrapper.props('parentModule')).toBeUndefined()
    expect(wrapper.props('createFn')).toBeUndefined()
    expect(wrapper.props('updateFn')).toBeUndefined()
    expect(wrapper.props('deleteFn')).toBeUndefined()
  })

  it('tableColumns returns correct columns', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const columns = state.tableColumns
    const keys = columns.map((c) => c.key)
    expect(keys).toEqual(['name', 'streetLine', 'city', 'state', 'country'])
  })

  it('getAddress calls getAddressApi', async () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    await state.getAddress(10, 0, 'name')
    expect(mockGetAddressApi).toHaveBeenCalledWith({}, 10, 0, 'name')
  })

  it('passes selectable prop to FlotoCrudContainer', () => {
    const wrapper = mountComp({ selectable: true })
    const crud = wrapper.findComponent(FlotoCrudContainerStub)
    expect(crud.props('selectable')).toBe(true)
  })
})
