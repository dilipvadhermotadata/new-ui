/**
 * Test type: Component
 * Covers: components/asset-selection-component.vue — drawer state, selection emit, delete emit
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const refreshSpy = vi.hoisted(() => vi.fn())

vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: {
    name: 'AssetSelectionList',
    template: '<div class="asset-list-stub" />',
    methods: { refresh: (...a) => refreshSpy(...a) },
  },
}))

vi.mock('@/modules/asset/asset-api', () => ({
  searchAssetsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

vi.mock('@/data/search', () => ({
  transformSearchCriteriaForServer: vi.fn((moduleName, q) => ({ ...q, _server: true })),
}))

import AssetSelectionComponent from '../asset-selection-component.vue'
import { searchAssetsApi } from '@/modules/asset/asset-api'

describe('AssetSelectionComponent', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  function createWrapper(props = {}) {
    return shallowMount(AssetSelectionComponent, {
      props: {
        modelValue: [],
        moduleName: 'asset_software',
        multiple: false,
        ...props,
      },
    })
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('selectionChange updates selectedItems with the ids', () => {
    const wrapper = createWrapper()
    wrapper.vm.selectionChange([{ id: 1 }, { id: 2 }])
    expect(wrapper.vm.selectedItems).toEqual([1, 2])
  })

  it('handleDelete emits update:model-value with id removed', async () => {
    const wrapper = createWrapper({ modelValue: [1, 2, 3] })
    await wrapper.vm.handleDelete({ id: 2 })
    expect(wrapper.emitted('update:model-value')[0][0]).toEqual([1, 3])
  })

  it('handleDelete also calls deleteFn when provided', async () => {
    const deleteFn = vi.fn().mockResolvedValue({})
    const wrapper = createWrapper({ modelValue: [1], deleteFn })
    await wrapper.vm.handleDelete({ id: 1 })
    expect(deleteFn).toHaveBeenCalledWith({ id: 1 })
  })

  it('handelAddSelectedItems emits combined ids in multiple mode', () => {
    const hide = vi.fn()
    const wrapper = createWrapper({ modelValue: [1], multiple: true })
    wrapper.vm.selectedItems = [2, 3]
    wrapper.vm.handelAddSelectedItems(hide)
    expect(wrapper.emitted('update:model-value')[0][0]).toEqual([1, 2, 3])
  })

  it('handelAddSelectedItems emits only new ids in single mode', () => {
    const hide = vi.fn()
    const wrapper = createWrapper({ modelValue: [], multiple: false })
    wrapper.vm.selectedItems = [9]
    wrapper.vm.handelAddSelectedItems(hide)
    expect(wrapper.emitted('update:model-value')[0][0]).toEqual([9])
  })

  describe('full render', () => {
    const stubs = {
      FlotoDrawer: {
        name: 'FlotoDrawer',
        template:
          '<div class="drawer"><slot name="title" /><slot /><slot name="actions" :hide="() => $emit(\'hide\')" /></div>',
      },
    }
    const mountFull = (props = {}) =>
      mount(AssetSelectionComponent, {
        props: { modelValue: [], moduleName: 'asset_software', ...props },
        global: { stubs },
      })

    it('opens the drawer from the default add link and closes it on hide', async () => {
      const wrapper = mountFull()
      await wrapper.find('a').trigger('click')
      expect(wrapper.vm.isAddDrawerOpen).toBe(true)
      wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
      expect(wrapper.vm.isAddDrawerOpen).toBe(false)
    })

    it('replaces the add link with the triger slot', () => {
      const wrapper = mount(AssetSelectionComponent, {
        props: { modelValue: [], moduleName: 'asset_software' },
        slots: { triger: '<b id="custom">x</b>' },
        global: { stubs },
      })
      expect(wrapper.find('#custom').exists()).toBe(true)
      expect(wrapper.find('a').exists()).toBe(false)
    })

    it('keeps Add disabled until a new asset is picked, then emits and re-keys the list', async () => {
      const wrapper = mountFull({ modelValue: [1], multiple: true })
      const add = () => wrapper.find('#add-btn')
      expect(add().attributes('disabled')).toBe('true')
      const lists = wrapper.findAllComponents({ name: 'AssetSelectionList' })
      lists[1].vm.$emit('selection-change', [{ id: 1 }, { id: 5 }])
      await flushPromises()
      expect(add().attributes('disabled')).toBe('false')
      const before = wrapper.vm.renderCount
      await add().trigger('click')
      expect(wrapper.emitted('update:model-value')[0][0]).toEqual([1, 1, 5])
      expect(wrapper.vm.renderCount).toBe(before + 1)
      expect(wrapper.vm.isAddDrawerOpen).toBe(false)
    })

    it('cancel button hides the drawer', async () => {
      const wrapper = mountFull()
      wrapper.vm.isAddDrawerOpen = true
      await wrapper.find('#cancel-btn').trigger('click')
      expect(wrapper.vm.isAddDrawerOpen).toBe(false)
    })

    it('refreshes the selected list when modelValue changes', async () => {
      const wrapper = mountFull()
      refreshSpy.mockClear()
      await wrapper.setProps({ modelValue: [7] })
      expect(wrapper.vm.selectedItems).toEqual([7])
      expect(refreshSpy).toHaveBeenCalled()
    })

    it('searchAssetFn queries assets by the selected ids', async () => {
      const wrapper = mountFull({ modelValue: [4, 5] })
      await wrapper.vm.searchAssetFn('asset_software', null, 10, 0)
      const [mod, criterias, limit, offset] = searchAssetsApi.mock.calls[0]
      expect(mod).toBe('asset_software')
      expect(criterias.type).toBe('FlatQualificationRest')
      expect(criterias.quals[0]).toMatchObject({
        paramName: 'id',
        value: [4, 5],
        valueType: 'long',
      })
      expect([limit, offset]).toEqual([10, 0])
    })
  })
})
