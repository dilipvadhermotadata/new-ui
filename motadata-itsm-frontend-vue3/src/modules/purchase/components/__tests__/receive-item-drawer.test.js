import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k }),
}))

const mockUpdateReceivedItemApi = vi.fn()
vi.mock('../../purchase-api', () => ({
  updateReceivedItemApi: (...args) => mockUpdateReceivedItemApi(...args),
}))

// helpers/utils is deliberately NOT mocked: these tests assert real total
// arithmetic. The stub here pointed at an unresolvable path and never
// applied, so the real calculateTotal has always been what ran.

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'mock-guid'),
}))

vi.mock('../form-components/order-item-section.vue', () => ({
  default: {
    name: 'OrderItemSection',
    template: '<div />',
    props: ['modelValue', 'disabled', 'hideTotal'],
  },
}))

import ReceiveItemDrawer from '../receive-item-drawer.vue'

describe('ReceiveItemDrawer', () => {
  const defaultPurchase = {
    id: 1,
    name: 'PO-001',
    itemList: [{ id: 10, quantity: 5 }],
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockUpdateReceivedItemApi.mockResolvedValue({})
  })

  const mountComponent = (props = {}) => {
    return shallowMount(ReceiveItemDrawer, {
      props: { purchase: defaultPurchase, priceCustomFields: [], ...props },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes isDrawerOpen as false', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.isDrawerOpen).toBe(false)
  })

  it('initializes processing as false', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.processing).toBe(false)
  })

  it('trigger is exposed via defineExpose', () => {
    const wrapper = mountComponent()
    expect(typeof wrapper.vm.trigger).toBe('function')
  })

  it('trigger emits trigger event', async () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    wrapper.vm.trigger()
    await nextTick()
    expect(wrapper.emitted('trigger')).toBeTruthy()
    vi.useRealTimers()
  })

  it('trigger opens drawer after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    wrapper.vm.trigger()
    const state = wrapper.vm.$.setupState
    expect(state.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(500)
    await nextTick()
    expect(state.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('trigger assigns guids to itemList items', () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    wrapper.vm.trigger()
    const state = wrapper.vm.$.setupState
    expect(state.formData.itemList[0].guid).toBe('mock-guid')
    vi.useRealTimers()
  })

  it('cancelAction closes drawer', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.isDrawerOpen = true
    state.cancelAction()
    expect(state.isDrawerOpen).toBe(false)
  })

  it('handleSubmit calls updateReceivedItemApi with purchase id and itemList', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.formData = { itemList: [{ id: 10, quantity: 5 }] }
    await state.handleSubmit()
    await flushPromises()
    expect(mockUpdateReceivedItemApi).toHaveBeenCalledWith({
      id: defaultPurchase.id,
      itemList: [{ id: 10, quantity: 5 }],
    })
  })

  it('handleSubmit emits refresh on success', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.formData = { itemList: [] }
    await state.handleSubmit()
    await flushPromises()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('handleSubmit does not re-submit if already processing', async () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.processing = true
    await state.handleSubmit()
    expect(mockUpdateReceivedItemApi).not.toHaveBeenCalled()
  })
})

// The global FlotoDrawerForm stub renders only the default slot, so the header,
// trigger and actions slots — and the formValue setter behind v-model — go unexercised.
describe('ReceiveItemDrawer — drawer chrome and item recalculation', () => {
  const stubs = {
    FlotoAnchorLink: { name: 'FlotoAnchorLink', template: '<a class="anchor"><slot /></a>' },
    FlotoDrawerForm: {
      name: 'FlotoDrawerForm',
      props: {
        open: { type: Boolean, default: false },
        width: { type: String, default: undefined },
      },
      emits: ['cancel', 'submit'],
      setup(_, { emit }) {
        return { doSubmit: () => emit('submit'), doHide: () => emit('cancel') }
      },
      template: `<div class="drawer-form">
        <slot name="header" />
        <span class="inner-trigger"><slot name="trigger" /></span>
        <slot />
        <slot name="actions" :submit="doSubmit" :hide="doHide" />
      </div>`,
    },
    OrderItemSection: {
      name: 'OrderItemSection',
      props: {
        modelValue: { type: Object, default: undefined },
        disabled: { type: Boolean, default: false },
        hideTotal: { type: Boolean, default: false },
        customFormFields: { type: Array, default: () => [] },
        vendorId: { default: undefined },
        hiddenColumns: { type: Array, default: () => [] },
        canEditeceivedQuantity: { type: Boolean, default: false },
      },
      emits: ['update:modelValue'],
      template: '<div class="order-item-section" />',
    },
    MButton: {
      name: 'MButton',
      props: {
        loading: { type: Boolean, default: false },
        variant: { type: String, default: undefined },
      },
      template: '<button><slot /></button>',
    },
  }

  const purchase = {
    id: 1,
    name: 'PO-001',
    vendorId: 42,
    itemList: [{ id: 10, quantity: 5, totalAmount: 100 }],
    fieldValueDetails: {},
  }

  const mountDrawer = (props = {}) =>
    shallowMount(ReceiveItemDrawer, {
      props: { purchase, priceCustomFields: [], ...props },
      global: { stubs },
    })

  const stateOf = (wrapper) => wrapper.vm.$.setupState

  beforeEach(() => {
    vi.clearAllMocks()
    mockUpdateReceivedItemApi.mockResolvedValue({})
  })

  it('renders the receive_item header and an empty inner trigger', () => {
    const wrapper = mountDrawer()
    expect(wrapper.find('.drawer-form').text()).toContain('receive_item')
    expect(wrapper.find('.inner-trigger').text()).toBe('')
  })

  it('configures the order item section for receiving', () => {
    const wrapper = mountDrawer({ priceCustomFields: [{ id: 3 }] })
    const section = wrapper.findComponent({ name: 'OrderItemSection' })
    expect(section.props('disabled')).toBe(true)
    expect(section.props('hideTotal')).toBe(true)
    expect(section.props('canEditeceivedQuantity')).toBe(true)
    expect(section.props('vendorId')).toBe(42)
    expect(section.props('customFormFields')).toEqual([{ id: 3 }])
    expect(section.props('hiddenColumns')).toEqual(['amount', 'partNumber', 'price', 'taxRate'])
  })

  it('renders the asset note and both actions', () => {
    const wrapper = mountDrawer()
    expect(wrapper.text()).toContain('to_create_asset_note')
    const buttons = wrapper.findAll('button')
    expect(buttons[0].text()).toBe('update')
    expect(buttons[1].text()).toBe('cancel')
  })

  it('opens the drawer after the delay and stamps a guid on every item', async () => {
    vi.useFakeTimers()
    const wrapper = mountDrawer()
    await wrapper.findComponent({ name: 'FlotoAnchorLink' }).trigger('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    expect(stateOf(wrapper).formData.itemList).toEqual([
      { id: 10, quantity: 5, totalAmount: 100, guid: 'mock-guid' },
    ])
    expect(stateOf(wrapper).isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(400)
    await nextTick()
    expect(stateOf(wrapper).isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('keeps an item guid that is already set', () => {
    const wrapper = mountDrawer({
      purchase: { ...purchase, itemList: [{ id: 10, guid: 'existing' }] },
    })
    stateOf(wrapper).trigger()
    expect(stateOf(wrapper).formData.itemList[0].guid).toBe('existing')
  })

  it('tolerates a purchase with no item list', () => {
    const wrapper = mountDrawer({ purchase: { id: 1, name: 'PO-001' } })
    expect(() => stateOf(wrapper).trigger()).not.toThrow()
    expect(stateOf(wrapper).formData.itemList).toBeUndefined()
  })

  describe('formValue setter', () => {
    it('recalculates totals when the section reports items', async () => {
      const wrapper = mountDrawer()
      await wrapper.findComponent({ name: 'OrderItemSection' }).vm.$emit('update:modelValue', {
        id: 1,
        itemList: [{ id: 10, totalAmount: 250 }],
        fieldValueDetails: {},
      })
      const form = stateOf(wrapper).formData
      expect(form.itemList).toEqual([{ id: 10, totalAmount: 250 }])
      expect(form.subTotal).toBe(250)
      expect(form.totalCost).toBe(250)
    })

    it('skips recalculation when the item list is empty', async () => {
      const wrapper = mountDrawer()
      await wrapper
        .findComponent({ name: 'OrderItemSection' })
        .vm.$emit('update:modelValue', { id: 1, itemList: [] })
      expect(stateOf(wrapper).formData).toEqual({ id: 1, itemList: [] })
      expect(stateOf(wrapper).formData.subTotal).toBeUndefined()
    })

    it('skips recalculation when there is no item list at all', async () => {
      const wrapper = mountDrawer()
      await wrapper
        .findComponent({ name: 'OrderItemSection' })
        .vm.$emit('update:modelValue', { id: 1 })
      expect(stateOf(wrapper).formData).toEqual({ id: 1 })
    })

    it('feeds the current form data back into the section', async () => {
      const wrapper = mountDrawer()
      stateOf(wrapper).trigger()
      await nextTick()
      expect(wrapper.findComponent({ name: 'OrderItemSection' }).props('modelValue')).toEqual(
        stateOf(wrapper).formData
      )
    })
  })

  describe('submission', () => {
    it('sends the received item list and refreshes', async () => {
      vi.useFakeTimers()
      const wrapper = mountDrawer()
      stateOf(wrapper).trigger()
      stateOf(wrapper).isDrawerOpen = true
      await nextTick()
      await wrapper.findAll('button')[0].trigger('click')
      expect(mockUpdateReceivedItemApi).toHaveBeenCalledWith({
        id: 1,
        itemList: [{ id: 10, quantity: 5, totalAmount: 100, guid: 'mock-guid' }],
      })
      await flushPromises()
      expect(wrapper.emitted('refresh')).toHaveLength(1)
      expect(stateOf(wrapper).isDrawerOpen).toBe(false)
      vi.advanceTimersByTime(450)
      expect(stateOf(wrapper).processing).toBe(false)
      vi.useRealTimers()
    })

    it('ignores a second submit while one is already in flight', async () => {
      const wrapper = mountDrawer()
      stateOf(wrapper).processing = true
      await nextTick()
      stateOf(wrapper).handleSubmit()
      expect(mockUpdateReceivedItemApi).not.toHaveBeenCalled()
    })

    it('closes the drawer from the cancel button', async () => {
      const wrapper = mountDrawer()
      stateOf(wrapper).isDrawerOpen = true
      await nextTick()
      await wrapper.findAll('button')[1].trigger('click')
      expect(stateOf(wrapper).isDrawerOpen).toBe(false)
    })

    it('reflects the processing flag on the update button', async () => {
      let resolveUpdate
      mockUpdateReceivedItemApi.mockImplementationOnce(
        () => new Promise((r) => (resolveUpdate = r))
      )
      const wrapper = mountDrawer()
      stateOf(wrapper).handleSubmit()
      await nextTick()
      expect(wrapper.findAllComponents({ name: 'MButton' })[0].props('loading')).toBe(true)
      resolveUpdate({})
      await flushPromises()
      expect(stateOf(wrapper).processing).toBe(false)
    })
  })
})
