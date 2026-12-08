import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({ isRtl: { value: false } })),
}))
vi.mock('@/utils/id', () => ({ generateId: vi.fn(() => 'uuid') }))
vi.mock('@/data/form', () => ({ getOperatorMaps: vi.fn(() => ({ listCaseInsensitive: [] })) }))
vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: vi.fn(() => ({ quals: [] })),
  transformSearchCriteriaForServer: vi.fn((m, q) => q),
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((d) => d) }))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'route' })) })),
}))
vi.mock('@/constants', () => ({ default: { ASSET_HARDWARE: 'asset_hardware' } }))
vi.mock('@/modules/asset-management/components/wake-on-lan/../../api/wake-on-lan-api.js', () => ({
  getComputersApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

import WolAssetSelectionComponent from '@/modules/asset-management/components/wake-on-lan/wol-asset-selection-component.vue'

describe('WolAssetSelectionComponent', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(WolAssetSelectionComponent, {
      props: { modelValue: [] },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('isAddDrawerOpen starts false', () => {
    expect(wrapper.vm.isAddDrawerOpen).toBe(false)
  })

  it('selectedItems initialized from modelValue', () => {
    expect(wrapper.vm.selectedItems).toEqual([])
  })

  it('selectionChange maps to ids', () => {
    wrapper.vm.selectionChange([{ id: 10 }, { id: 20 }])
    expect(wrapper.vm.selectedItems).toEqual([10, 20])
  })

  it('handleDeleteItem emits update:modelValue without deleted id', () => {
    wrapper.vm.selectedItems = [1, 2, 3]
    wrapper.vm.handleDeleteItem({ id: 2 })
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([1, 3])
  })
})

describe('WolAssetSelectionComponent interactions', () => {
  const refreshSpy = vi.fn()
  const ListStub = {
    name: 'WolAssetList',
    props: ['ids', 'excludedIds', 'moduleName'],
    emits: ['delete', 'selection-change'],
    methods: { refresh: refreshSpy },
    template: '<div class="wol-list" />',
  }
  const DrawerStub = {
    name: 'FlotoDrawer',
    props: ['open'],
    emits: ['hide'],
    template: '<div><slot /><slot name="actions" :hide="() => $emit(\'hide\')" /></div>',
  }
  const build = (props = {}) =>
    mount(WolAssetSelectionComponent, {
      props: { modelValue: [1, 2, 3], ...props },
      global: {
        plugins: [createPinia()],
        stubs: { WolAssetList: ListStub, FlotoDrawer: DrawerStub },
      },
    })

  beforeEach(() => refreshSpy.mockClear())

  it('opens the add drawer from the trigger link', async () => {
    const wrapper = build()
    await wrapper.find('a').trigger('click')
    expect(wrapper.vm.$.setupState.isAddDrawerOpen).toBe(true)
    expect(wrapper.text()).toContain('add_computer')
  })

  it('bulk delete emits remaining ids and refreshes the list', async () => {
    const wrapper = build()
    wrapper.findAllComponents({ name: 'WolAssetList' })[0].vm.$emit('delete', [2])
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([1, 3])
    expect(refreshSpy).toHaveBeenCalled()
  })

  it('the selected list delete-fn resolves and emits remaining ids', async () => {
    const wrapper = build()
    await expect(wrapper.vm.$.setupState.handleDeleteItem({ id: 1 })).resolves.toEqual({})
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([2, 3])
  })

  it('add button is disabled until a selection exists, then appends and closes', async () => {
    const wrapper = build({ modelValue: [] })
    const addBtn = () =>
      wrapper.findAllComponents({ name: 'MButton' }).find((b) => b.attributes('id') === 'add-btn')
    expect(addBtn().attributes('disabled')).toBe('true')
    await wrapper.find('a').trigger('click')
    wrapper
      .findAllComponents({ name: 'WolAssetList' })[1]
      .vm.$emit('selection-change', [{ id: 8 }, { id: 9 }])
    await wrapper.vm.$nextTick()
    expect(addBtn().attributes('disabled')).toBe('false')
    const before = wrapper.vm.$.setupState.renderCount
    await addBtn().trigger('click')
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([8, 9])
    expect(wrapper.vm.$.setupState.isAddDrawerOpen).toBe(false)
    expect(wrapper.vm.$.setupState.renderCount).toBe(before + 1)
  })

  it('cancel and drawer hide close the drawer', async () => {
    const wrapper = build()
    await wrapper.find('a').trigger('click')
    const cancel = wrapper
      .findAllComponents({ name: 'MButton' })
      .find((b) => b.attributes('id') === 'cancel-btn')
    await cancel.trigger('click')
    expect(wrapper.vm.$.setupState.isAddDrawerOpen).toBe(false)
  })

  it('exposed refresh delegates to the selected list and modelValue changes sync selection', async () => {
    const wrapper = build()
    wrapper.vm.refresh()
    expect(refreshSpy).toHaveBeenCalled()
    await wrapper.setProps({ modelValue: [5] })
    expect(wrapper.vm.$.setupState.selectedItems).toEqual([5])
  })
})
