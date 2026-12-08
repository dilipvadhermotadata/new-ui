import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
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
vi.mock('@/constants', () => ({ default: { ASSET_HARDWARE: 'asset_hardware' } }))
vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: { computer: 'computer' },
}))
vi.mock('@/data/qualification', () => ({ transformQualificationForServer: vi.fn(() => ({})) }))
const listRefresh = vi.hoisted(() => vi.fn())
vi.mock('@/components/item-selection-list/asset-list.vue', () => ({
  default: {
    name: 'AssetSelectionList',
    props: ['ids', 'deleteFn', 'fetchFn', 'disabled', 'excludeItemsById', 'searchBarProps'],
    emits: ['selection-change'],
    methods: { refresh: listRefresh },
    template: '<div class="asset-list"><slot name="search-selector" /></div>',
  },
}))
vi.mock(
  '@/modules/asset-management/components/manage-baseline/../../api/manage-baseline-api',
  () => ({
    searchExcludedAssetsForAutomationApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  })
)

import { transformQualificationForServer } from '@/data/qualification'
import { searchExcludedAssetsForAutomationApi } from '@/modules/asset-management/components/manage-baseline/../../api/manage-baseline-api'
import ExcludedAssetSelectionComponent from '@/modules/asset-management/components/manage-baseline/excluded-asset-selection-component.vue'

describe('ExcludedAssetSelectionComponent', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(ExcludedAssetSelectionComponent, {
      props: { modelValue: [], assetTypeId: 1 },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('isAddDrawerOpen starts false', () => {
    expect(wrapper.vm.isAddDrawerOpen).toBe(false)
  })

  it('exposes refresh method', () => {
    expect(typeof wrapper.vm.refresh).toBe('function')
  })

  it('handleDelete removes id from modelValue and emits', () => {
    wrapper.vm.selectedItems = [1, 2, 3]
    wrapper.vm.handleDelete({ id: 2 })
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([1, 3])
  })

  it('selectionChange maps items to ids', () => {
    wrapper.vm.selectionChange([{ id: 10 }, { id: 20 }])
    expect(wrapper.vm.selectedItems).toEqual([10, 20])
  })
})

describe('ExcludedAssetSelectionComponent interactions', () => {
  const DrawerStub = {
    name: 'FlotoDrawer',
    props: ['open'],
    emits: ['hide'],
    template:
      '<div class="drawer" :data-open="open"><slot name="title" /><slot name="trigger" /><slot /><slot name="actions" :hide="() => $emit(\'hide\')" /></div>',
  }
  const mountIt = (props = {}) =>
    mount(ExcludedAssetSelectionComponent, {
      props: { modelValue: [1, 2], assetTypeId: 5, ...props },
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoDrawer: DrawerStub,
          MButton: {
            props: ['disabled'],
            emits: ['click'],
            template: '<button :disabled="disabled" @click="$emit(\'click\')"><slot /></button>',
          },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('opens the drawer once validateForm resolves', async () => {
    const validateForm = vi.fn(() => Promise.resolve())
    const w = mountIt({ validateForm })
    await w.find('a').trigger('click')
    await flushPromises()
    expect(validateForm).toHaveBeenCalled()
    expect(w.find('.drawer').attributes('data-open')).toBe('true')
  })

  it('does not open the drawer when validation fails or is absent', async () => {
    const failing = mountIt({ validateForm: vi.fn(() => new Promise(() => {})) })
    await failing.find('a').trigger('click')
    expect(failing.find('.drawer').attributes('data-open')).toBe('false')
    const none = mountIt()
    await none.find('a').trigger('click')
    expect(none.find('.drawer').attributes('data-open')).toBe('false')
  })

  it('disables Add until something is selected, then emits merged ids and closes', async () => {
    const w = mountIt({ validateForm: () => Promise.resolve() })
    await w.find('a').trigger('click')
    await flushPromises()
    const addBtn = w.find('#add-btn')
    const lists = w.findAllComponents({ name: 'AssetSelectionList' })
    lists[1].vm.$emit('selection-change', [{ id: 8 }, { id: 9 }])
    await flushPromises()
    expect(addBtn.attributes('disabled')).toBeUndefined()
    const keyBefore = w.vm.$.setupState.renderCount
    await addBtn.trigger('click')
    expect(w.emitted('update:modelValue')[0][0]).toEqual([1, 2, 8, 9])
    expect(w.find('.drawer').attributes('data-open')).toBe('false')
    expect(w.vm.$.setupState.renderCount).toBe(keyBefore + 1)
  })

  it('cancel hides the drawer', async () => {
    const w = mountIt({ validateForm: () => Promise.resolve() })
    await w.find('a').trigger('click')
    await flushPromises()
    await w.find('#cancel-btn').trigger('click')
    expect(w.find('.drawer').attributes('data-open')).toBe('false')
  })

  it('syncs selectedItems with modelValue changes', async () => {
    const w = mountIt()
    await w.setProps({ modelValue: [7] })
    expect(w.vm.$.setupState.selectedItems).toEqual([7])
  })

  it('delete handler of the selected list emits the remaining ids', async () => {
    const w = mountIt()
    const res = await w.findAllComponents({ name: 'AssetSelectionList' })[0].props('deleteFn')({
      id: 1,
    })
    expect(res).toEqual({})
    expect(w.emitted('update:modelValue')[0][0]).toEqual([2])
  })

  it('searches excluded assets using the asset type and qualifications', async () => {
    const qualifications = { groups: [{ a: 1 }], operators: [] }
    transformQualificationForServer.mockReturnValueOnce({ t: 1 })
    const w = mountIt({ qualifications })
    await w.vm.$.setupState.searchExcludedAssetsForAutomation('mod', [{ c: 1 }], 10, 20)
    expect(transformQualificationForServer).toHaveBeenCalledWith(qualifications)
    expect(searchExcludedAssetsForAutomationApi).toHaveBeenCalledWith(
      {},
      [{ c: 1 }],
      5,
      { t: 1 },
      10,
      20
    )
  })

  it('refresh delegates to the selected list', () => {
    const w = mountIt()
    w.vm.refresh()
    expect(listRefresh).toHaveBeenCalled()
  })

  it('renders the computer asset heading in the search selector slot', async () => {
    const w = mountIt({ validateForm: () => Promise.resolve() })
    expect(w.text()).toContain('computer_asset')
  })

  it('lets a parent override the trigger slot', () => {
    const w = mount(ExcludedAssetSelectionComponent, {
      props: { modelValue: [], assetTypeId: 1 },
      slots: { triger: '<button class="custom-trigger" />' },
      global: { plugins: [createPinia()], stubs: { FlotoDrawer: DrawerStub } },
    })
    expect(w.find('.custom-trigger').exists()).toBe(true)
    expect(w.find('a').exists()).toBe(false)
  })
})
