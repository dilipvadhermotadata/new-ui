import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: { id: '5' }, query: {}, meta: {}, name: 'purchase.view' }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
    getRoute: vi.fn((n) => ({ name: n })),
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    purchaseLoading: false,
    isPortalLogin: { value: false },
    isRtl: false,
    user: { value: { id: 1 } },
  }),
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: { value: [] }, preferences: { value: {} } }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ preferences: { value: {} } }),
}))

vi.mock('@/components/item-selection-list/address-selection-list.vue', () => ({
  default: {
    name: 'AddressSelectionList',
    template: '<div />',
    props: ['selectable', 'parentModule'],
    emits: ['selection-change'],
  },
}))

vi.mock('@/constants', () => ({
  default: { PURCHASE: 'purchase' },
}))

import AddressDrawer from '../address-drawer.vue'

describe('AddressDrawer', () => {
  const defaultProps = {
    hasUpdate: false,
    moduleName: 'purchase',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (props = {}) => {
    return shallowMount(AddressDrawer, {
      props: { ...defaultProps, ...props },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes isDrawerOpen as false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('initializes processing as false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('initializes selectedItems as empty array', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.selectedItems).toEqual([])
  })

  it('triggerAction emits trigger event', async () => {
    const wrapper = mountComponent()
    wrapper.vm.triggerAction()
    await nextTick()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('triggerAction opens drawer after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    wrapper.vm.triggerAction()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(200)
    await nextTick()
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('handleDrawer closes drawer and resets selectedItems', () => {
    const wrapper = mountComponent()
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.selectedItems = [{ id: 1 }]
    wrapper.vm.handleDrawer()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    expect(wrapper.vm.selectedItems).toEqual([])
  })

  it('selectionChange updates selectedItems', () => {
    const wrapper = mountComponent()
    wrapper.vm.selectionChange([{ id: 1 }, { id: 2 }])
    expect(wrapper.vm.selectedItems).toEqual([{ id: 1 }, { id: 2 }])
  })

  it('handleAddAction emits selected with first item and closes drawer', async () => {
    const wrapper = mountComponent()
    wrapper.vm.selectedItems = [
      { id: 5, name: 'Addr 1' },
      { id: 6, name: 'Addr 2' },
    ]
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.handleAddAction()
    await nextTick()
    expect(wrapper.emitted('selected')).toBeTruthy()
    expect(wrapper.emitted('selected')[0][0]).toEqual({ id: 5, name: 'Addr 1' })
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    expect(wrapper.vm.selectedItems).toEqual([])
  })

  it('accepts hasUpdate prop as boolean', () => {
    const wrapper = mountComponent({ hasUpdate: true })
    expect(wrapper.vm.$props.hasUpdate).toBe(true)
  })
})

// The global FlotoDrawer stub renders only the default slot, so the drawer title,
// inner trigger and actions never render.
describe('AddressDrawer — drawer chrome and selection', () => {
  const drawerHide = vi.fn()

  const stubs = {
    FlotoAnchorLink: {
      name: 'FlotoAnchorLink',
      props: { ariaLabel: { type: String, default: undefined } },
      template: '<a class="anchor"><slot name="trigger" /><slot /></a>',
    },
    FlotoDrawer: {
      name: 'FlotoDrawer',
      props: {
        open: { type: Boolean, default: false },
        width: { type: String, default: undefined },
      },
      emits: ['hide'],
      setup: (_, { emit }) => ({
        doHide: () => {
          drawerHide()
          emit('hide')
        },
      }),
      template:
        '<div class="drawer"><slot name="title" /><slot name="trigger" /><slot /><slot name="actions" :hide="doHide" /></div>',
    },
    AddressSelectionList: {
      name: 'AddressSelectionList',
      props: {
        selectable: { type: Boolean, default: false },
        parentModule: { type: String, default: undefined },
      },
      emits: ['selection-change'],
      template: '<div class="address-list" />',
    },
    MButton: {
      name: 'MButton',
      props: {
        loading: { type: Boolean, default: false },
        disabled: { type: Boolean, default: false },
        variant: { type: String, default: undefined },
      },
      template: '<button :disabled="disabled"><slot /></button>',
    },
  }

  const mountAddress = (props = {}, options = {}) =>
    shallowMount(AddressDrawer, {
      props: { hasUpdate: false, moduleName: 'purchase', ...props },
      global: { stubs },
      ...options,
    })

  const stateOf = (wrapper) => wrapper.vm.$.setupState

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the default insert_address trigger with an aria label', () => {
    const wrapper = mountAddress()
    expect(wrapper.findComponent({ name: 'FlotoAnchorLink' }).props('ariaLabel')).toBe(
      'insert_address'
    )
    expect(wrapper.find('a.mr-2').text()).toBe('insert_address')
  })

  it('lets a caller replace the trigger through the slot', () => {
    const wrapper = mountAddress({}, { slots: { trigger: '<span class="custom-trigger" />' } })
    expect(wrapper.find('.custom-trigger').exists()).toBe(true)
    expect(wrapper.find('a.mr-2').exists()).toBe(false)
  })

  it('emits trigger immediately and opens the drawer after the delay', async () => {
    vi.useFakeTimers()
    const wrapper = mountAddress()
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).trigger('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    expect(stateOf(wrapper).isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(100)
    await nextTick()
    expect(stateOf(wrapper).isDrawerOpen).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(true)
    vi.useRealTimers()
  })

  it('titles the drawer and sizes it', () => {
    const wrapper = mountAddress()
    const drawer = wrapper.findComponent({ name: 'FlotoDrawer' })
    expect(drawer.text()).toContain('add_address')
    expect(drawer.props('width')).toBe('70%')
  })

  it('renders a selectable address list scoped to the module', () => {
    const wrapper = mountAddress({ moduleName: 'asset' })
    const list = wrapper.findComponent({ name: 'AddressSelectionList' })
    expect(list.props('selectable')).toBe(true)
    expect(list.props('parentModule')).toBe('asset')
  })

  it('defaults the module name to purchase', () => {
    const wrapper = shallowMount(AddressDrawer, { global: { stubs } })
    expect(wrapper.findComponent({ name: 'AddressSelectionList' }).props('parentModule')).toBe(
      'purchase'
    )
  })

  it('records the selection from the address list', async () => {
    const wrapper = mountAddress()
    await wrapper
      .findComponent({ name: 'AddressSelectionList' })
      .vm.$emit('selection-change', [{ id: 1 }, { id: 2 }])
    expect(stateOf(wrapper).selectedItems).toEqual([{ id: 1 }, { id: 2 }])
  })

  it('keeps the add button disabled until something is selected', async () => {
    const wrapper = mountAddress()
    const add = wrapper.find('#submit-btn')
    expect(add.text()).toBe('add')
    expect(add.attributes('disabled')).toBeDefined()
    await wrapper
      .findComponent({ name: 'AddressSelectionList' })
      .vm.$emit('selection-change', [{ id: 1 }])
    expect(wrapper.find('#submit-btn').attributes('disabled')).toBeUndefined()
  })

  it('emits the first selected address and closes the drawer on add', async () => {
    const wrapper = mountAddress()
    stateOf(wrapper).isDrawerOpen = true
    await wrapper
      .findComponent({ name: 'AddressSelectionList' })
      .vm.$emit('selection-change', [{ id: 1, line1: 'Street' }, { id: 2 }])
    await wrapper.find('#submit-btn').trigger('click')
    expect(wrapper.emitted('selected')).toEqual([[{ id: 1, line1: 'Street' }, '']])
    expect(stateOf(wrapper).isDrawerOpen).toBe(false)
    expect(stateOf(wrapper).selectedItems).toEqual([])
  })

  it('closes the drawer through the cancel button', async () => {
    const wrapper = mountAddress()
    stateOf(wrapper).isDrawerOpen = true
    await nextTick()
    const cancel = wrapper.find('#cancel-btn')
    expect(cancel.text()).toBe('cancel')
    await cancel.trigger('click')
    expect(drawerHide).toHaveBeenCalledTimes(1)
    expect(stateOf(wrapper).isDrawerOpen).toBe(false)
  })

  it('clears the selection when the drawer reports hide', async () => {
    const wrapper = mountAddress()
    stateOf(wrapper).isDrawerOpen = true
    await wrapper
      .findComponent({ name: 'AddressSelectionList' })
      .vm.$emit('selection-change', [{ id: 1 }])
    await wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
    expect(stateOf(wrapper).selectedItems).toEqual([])
    expect(stateOf(wrapper).isDrawerOpen).toBe(false)
  })

  it('reflects the processing flag on the add button', () => {
    const wrapper = mountAddress()
    expect(wrapper.findComponent({ name: 'MButton' }).props('loading')).toBe(false)
  })
})
