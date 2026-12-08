import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const { mockErrorNotification } = vi.hoisted(() => ({
  mockErrorNotification: vi.fn(),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: mockErrorNotification }),
}))

const { mockPreferenceState } = vi.hoisted(() => ({
  mockPreferenceState: { myAllowedModules: { value: [] } },
}))
vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => mockPreferenceState,
}))

vi.mock('../../form-components/purchase-item-list.vue', () => ({
  default: {
    name: 'PurchaseItemList',
    template: '<div />',
    props: ['vendorId', 'currencyId', 'searchable', 'selectable', 'excludeItemsById'],
  },
}))

import PurchaseItemDrawer from '../../form-components/purchase-item-drawer.vue'

describe('PurchaseItemDrawer', () => {
  const defaultProps = {
    vendorId: 5,
    currencyId: 1,
    defaultSelected: [],
    allowedMaxItem: 10,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockPreferenceState.myAllowedModules = { value: [] }
  })

  const mountComponent = (props = {}) => {
    return shallowMount(PurchaseItemDrawer, {
      props: { ...defaultProps, ...props },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes selectedItems as empty array', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.selectedItems).toEqual([])
  })

  it('initializes isDrawerOpen as false', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.isDrawerOpen).toBe(false)
  })

  it('actionDisabled is true when no items selected', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.actionDisabled).toBe(true)
  })

  it('actionDisabled is false when items selected and within max limit', () => {
    const wrapper = mountComponent({ defaultSelected: [], allowedMaxItem: 10 })
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ productId: 1 }, { productId: 2 }]
    expect(state.actionDisabled).toBe(false)
  })

  it('actionDisabled is true when total items exceed allowedMaxItem', () => {
    const defaultSelected = Array(9).fill({ productId: 0 })
    const wrapper = mountComponent({ defaultSelected, allowedMaxItem: 10 })
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ productId: 1 }, { productId: 2 }] // total 11 > 10
    expect(state.actionDisabled).toBe(true)
  })

  it('trigger shows error when vendorId is missing', () => {
    const wrapper = mountComponent({ vendorId: undefined })
    const state = wrapper.vm.$.setupState
    state.trigger()
    expect(mockErrorNotification).toHaveBeenCalled()
  })

  it('trigger shows error when currencyId is missing', () => {
    const wrapper = mountComponent({ currencyId: undefined })
    const state = wrapper.vm.$.setupState
    state.trigger()
    expect(mockErrorNotification).toHaveBeenCalled()
  })

  it('trigger opens drawer after timeout when props are valid', async () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.trigger()
    expect(state.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(state.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('handleSelectionChange updates selectedItems', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleSelectionChange([{ productId: 10 }])
    expect(state.selectedItems).toEqual([{ productId: 10 }])
  })

  it('handleCancel clears selectedItems and calls hide', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ productId: 1 }]
    const hide = vi.fn()
    state.handleCancel(hide)
    expect(state.selectedItems).toEqual([])
    expect(hide).toHaveBeenCalled()
  })

  it('productListKey initializes as 1', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.productListKey).toBe(1)
  })

  it('canManageCatalogs is false when admin.asset_catalogs is not allowed', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.canManageCatalogs).toBe(false)
  })

  it('canManageCatalogs is true when admin.asset_catalogs is allowed', () => {
    mockPreferenceState.myAllowedModules = { value: ['admin.asset_catalogs'] }
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.canManageCatalogs).toBe(true)
  })

  it('canManageCatalogs is false when the preference store has no module list', () => {
    mockPreferenceState.myAllowedModules = undefined
    const wrapper = mountComponent()
    expect(wrapper.vm.$.setupState.canManageCatalogs).toBe(false)
  })

  it('handleAddAction emits selection-change and resets state', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.selectedItems = [{ productId: 1 }]
    state.isDrawerOpen = true
    state.handleAddAction()
    await nextTick()
    expect(wrapper.emitted('selection-change')).toBeTruthy()
    expect(wrapper.emitted('selection-change')[0][0]).toEqual([{ productId: 1 }])
    expect(state.selectedItems).toEqual([])
    expect(state.isDrawerOpen).toBe(false)
  })

  // The drawer's title/trigger/actions slots and the nested list-actions slot
  // hold the wiring the setupState tests above reach past.
  describe('drawer slots', () => {
    const drawerStub = {
      name: 'FlotoDrawer',
      props: ['open', 'width'],
      emits: ['hide'],
      data: () => ({ hide: vi.fn() }),
      template: `<div class="drawer">
        <slot name="title" /><slot name="trigger" /><slot />
        <slot name="actions" :hide="hide" />
      </div>`,
    }
    const listStub = {
      name: 'PurchaseItemList',
      props: ['vendorId', 'currencyId', 'excludeItemsById'],
      template: '<div class="item-list"><slot name="list-actions" /></div>',
    }
    const catalogStub = {
      name: 'ProductCatalogDrawer',
      props: ['vendorId', 'currencyId'],
      emits: ['refresh'],
      template: '<div class="catalog-drawer" />',
    }

    const mountSlots = (props = {}) =>
      shallowMount(PurchaseItemDrawer, {
        props: { ...defaultProps, ...props },
        global: {
          stubs: {
            FlotoDrawer: drawerStub,
            PurchaseItemList: listStub,
            ProductCatalogDrawer: catalogStub,
          },
        },
      })

    it('renders the drawer title as a translation key', () => {
      expect(mountSlots().find('.drawer').text()).toContain('product')
    })

    it('renders the default add-item link', () => {
      expect(mountSlots().text()).toContain('add_item')
    })

    it('renders the item list when a vendor is set', () => {
      expect(mountSlots().find('.item-list').exists()).toBe(true)
    })

    it('omits the item list when no vendor is set', () => {
      expect(mountSlots({ vendorId: undefined }).find('.item-list').exists()).toBe(false)
    })

    it('passes the already-selected product ids to the list as exclusions', () => {
      const wrapper = mountSlots({ defaultSelected: [{ productId: 3 }, { productId: 4 }] })
      expect(wrapper.findComponent(listStub).props('excludeItemsById')).toEqual([3, 4])
    })

    it('tolerates a null defaultSelected when computing exclusions', () => {
      const wrapper = mountSlots({ defaultSelected: null })
      expect(wrapper.findComponent(listStub).props('excludeItemsById')).toEqual([])
    })

    it('hides the catalog drawer without the asset_catalogs permission', () => {
      expect(mountSlots().find('.catalog-drawer').exists()).toBe(false)
    })

    it('shows the catalog drawer with the asset_catalogs permission', () => {
      mockPreferenceState.myAllowedModules = { value: ['admin.asset_catalogs'] }
      expect(mountSlots().find('.catalog-drawer').exists()).toBe(true)
    })

    it('hides the catalog drawer when no currency is set', () => {
      mockPreferenceState.myAllowedModules = { value: ['admin.asset_catalogs'] }
      expect(mountSlots({ currencyId: undefined }).find('.catalog-drawer').exists()).toBe(false)
    })

    it('remounts the list when the catalog reports a refresh', async () => {
      mockPreferenceState.myAllowedModules = { value: ['admin.asset_catalogs'] }
      const wrapper = mountSlots()
      const before = wrapper.vm.$.setupState.productListKey
      await wrapper.findComponent(catalogStub).vm.$emit('refresh')
      expect(wrapper.vm.$.setupState.productListKey).toBe(before + 1)
    })

    it('closes the drawer when it emits hide', async () => {
      const wrapper = mountSlots()
      wrapper.vm.$.setupState.isDrawerOpen = true
      await wrapper.findComponent(drawerStub).vm.$emit('hide')
      expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
    })

    it('disables the add button until something is selected', () => {
      const wrapper = mountSlots()
      // The global MButton stub declares no props, so disabled lands in attrs
      // and renders as a string rather than a boolean attribute.
      expect(wrapper.findAllComponents({ name: 'MButton' })[0].attributes('disabled')).toBe('true')
    })

    it('enables the add button once a selection exists', async () => {
      const wrapper = mountSlots()
      wrapper.vm.$.setupState.selectedItems = [{ productId: 9 }]
      await nextTick()
      expect(wrapper.findAllComponents({ name: 'MButton' })[0].attributes('disabled')).toBe('false')
    })

    it('adds the selection when the add button is clicked', async () => {
      const wrapper = mountSlots()
      wrapper.vm.$.setupState.selectedItems = [{ productId: 9 }]
      await wrapper.findAllComponents({ name: 'MButton' })[0].vm.$emit('click')
      expect(wrapper.emitted('selection-change')[0][0]).toEqual([{ productId: 9 }])
    })

    it('clears the selection and closes the drawer when cancel is clicked', async () => {
      const wrapper = mountSlots()
      wrapper.vm.$.setupState.selectedItems = [{ productId: 9 }]
      const drawer = wrapper.findComponent(drawerStub)
      await wrapper.findAllComponents({ name: 'MButton' })[1].vm.$emit('click')
      expect(wrapper.vm.$.setupState.selectedItems).toEqual([])
      expect(drawer.vm.hide).toHaveBeenCalled()
    })

    it('stores the list selection on the drawer', async () => {
      const wrapper = mountSlots()
      await wrapper.findComponent(listStub).vm.$emit('selection-change', [{ productId: 2 }])
      expect(wrapper.vm.$.setupState.selectedItems).toEqual([{ productId: 2 }])
    })
  })
})
