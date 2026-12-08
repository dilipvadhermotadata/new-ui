import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// ── Mocks ──
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_consumable', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('../helpers/option-map', () => ({
  minQualntityTypeOptins: () => [
    { text: 'Unit', key: 'unit' },
    { text: 'Percentage', key: 'percentage' },
  ],
}))

import QuantityNotificationBtn from '../../components/quantity-notification-btn.vue'

describe('QuantityNotificationBtn', () => {
  const mockUpdateApi = vi.fn()

  const defaultAsset = {
    id: 1,
    enableMinQuantityNotification: true,
    minQuantityType: 'unit',
    minQuantity: 10,
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockUpdateApi.mockResolvedValue()
  })

  const wrap = (overrides = {}) =>
    shallowMount(QuantityNotificationBtn, {
      props: {
        asset: defaultAsset,
        updateApi: mockUpdateApi,
        ...overrides,
      },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders MPopover component', () => {
    const wrapper = wrap()
    const popover = wrapper.findComponent({ name: 'MPopover' })
    expect(popover.exists()).toBe(true)
  })

  it('initializes formData with defaults', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.formData.enableMinQuantityNotification).toBe(false)
    expect(state.formData.minQuantityType).toBe('unit')
    expect(state.formData.minQuantity).toBe(0)
  })

  it('initializes porcessing as false', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.porcessing).toBe(false)
  })

  it('initializes rendorCount as 1', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.rendorCount).toBe(1)
  })

  it('handleShow populates formData from asset props when opening', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState

    state.handleShow(true)

    expect(state.formData.enableMinQuantityNotification).toBe(true)
    expect(state.formData.minQuantityType).toBe('unit')
    expect(state.formData.minQuantity).toBe(10)
  })

  it('handleShow does not update formData when closing (isOpen=false)', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState

    // First open to populate
    state.handleShow(true)
    // Then manually change
    state.formData.minQuantity = 999
    // Close should not reset
    state.handleShow(false)

    expect(state.formData.minQuantity).toBe(999)
  })

  it('calls updateApi on form submit', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState

    state.formData.enableMinQuantityNotification = true
    state.formData.minQuantityType = 'percentage'
    state.formData.minQuantity = 50

    await state.handleFormSubmit()

    expect(mockUpdateApi).toHaveBeenCalledWith({
      enableMinQuantityNotification: true,
      minQuantityType: 'percentage',
      minQuantity: 50,
    })
  })

  it('sets processing to true during submit', () => {
    mockUpdateApi.mockReturnValue(new Promise(() => {})) // never resolves
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState

    state.handleFormSubmit()

    expect(state.porcessing).toBe(true)
  })

  it('increments rendorCount after successful submit', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const initialCount = state.rendorCount

    await state.handleFormSubmit()

    expect(state.rendorCount).toBe(initialCount + 1)
  })

  it('resets processing to false after submit completes', async () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState

    await state.handleFormSubmit()

    expect(state.porcessing).toBe(false)
  })

  it('computes minimumQuantityValidations for unit type', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState

    state.formData.enableMinQuantityNotification = true
    state.formData.minQuantityType = 'unit'

    expect(state.minimumQuantityValidations).toEqual({
      required: true,
      nonzero: true,
      min_value: 0,
      max_value: true,
    })
  })

  it('computes minimumQuantityValidations for percentage type', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState

    state.formData.enableMinQuantityNotification = true
    state.formData.minQuantityType = 'percentage'

    expect(state.minimumQuantityValidations).toEqual({
      required: true,
      nonzero: true,
      min_value: 0,
      max_value: 100,
    })
  })

  it('does not apply the nonzero rule while notification is disabled (BugHunt #591)', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState

    state.handleShow(true)
    Object.assign(state.formData, { enableMinQuantityNotification: false, minQuantity: 0 })

    expect(state.minimumQuantityValidations).toEqual({
      required: true,
      min_value: 0,
      max_value: true,
    })

    state.formData.minQuantityType = 'percentage'
    expect(state.minimumQuantityValidations).toEqual({
      required: true,
      min_value: 0,
      max_value: 100,
    })
  })

  it('opens with a fresh asset and no nonzero rule on the default 0 quantity', () => {
    const wrapper = wrap({ asset: { id: 3 } })
    const state = wrapper.vm.$.setupState

    state.handleShow(true)

    expect(state.formData.minQuantity).toBe(0)
    expect(state.formData.enableMinQuantityNotification).toBe(false)
    expect(state.minimumQuantityValidations).not.toHaveProperty('nonzero')
  })

  it('handles asset without minQuantity gracefully', () => {
    const wrapper = wrap({
      asset: { id: 2, enableMinQuantityNotification: false },
    })
    const state = wrapper.vm.$.setupState
    state.handleShow(true)
    expect(state.formData.minQuantity).toBe(0)
    expect(state.formData.minQuantityType).toBe('unit')
    expect(state.formData.enableMinQuantityNotification).toBe(false)
  })

  it('resets processing to false even on API failure', async () => {
    // The component uses .then().finally() so the rejection is handled.
    // We use a promise that rejects but is caught by .finally()
    mockUpdateApi.mockImplementationOnce(() =>
      Promise.reject(new Error('API error')).catch(() => {})
    )
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState

    state.handleFormSubmit()
    // Wait for microtasks to flush
    await new Promise((r) => setTimeout(r, 10))

    expect(state.porcessing).toBe(false)
  })
})

// ---------------------------------------------------------------------------
// v-model / update:* wiring — the form is in MPopover's named #content slot.
// MSwitch uses :checked + @change and MSelect uses :value + @update:value, per
// the project's component contract.
// ---------------------------------------------------------------------------
describe('QuantityNotificationBtn — v-model and update:* bindings', () => {
  const popoverStub = {
    name: 'MPopover',
    template:
      '<div class="stub-MPopover"><slot name="trigger" /><slot name="content" /><slot /></div>',
  }

  const mockUpdate = vi.fn()

  const mountWithContent = (asset = { id: 1 }) =>
    shallowMount(QuantityNotificationBtn, {
      props: { asset, updateApi: mockUpdate },
      global: { stubs: { MPopover: popoverStub } },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    mockUpdate.mockResolvedValue()
  })

  it('renders the quantity form controls inside the popover content slot', () => {
    const w = mountWithContent()
    expect(w.findComponent({ name: 'MSwitch' }).exists()).toBe(true)
    expect(w.findComponent({ name: 'MInputNumber' }).exists()).toBe(true)
    expect(w.findComponent({ name: 'MSelect' }).exists()).toBe(true)
  })

  it('updates enableMinQuantityNotification when MSwitch emits change', async () => {
    const w = mountWithContent()
    await w.findComponent({ name: 'MSwitch' }).vm.$emit('change', true)
    expect(w.vm.$.setupState.formData.enableMinQuantityNotification).toBe(true)
  })

  it('updates minQuantity when the quantity FlotoFormItem emits update:modelValue', async () => {
    const w = mountWithContent()
    // [0] wraps the enable switch and carries no v-model; [1] is the quantity field.
    const quantityItem = w.findAllComponents({ name: 'FlotoFormItem' })[1]
    await quantityItem.vm.$emit('update:modelValue', 15)
    expect(w.vm.$.setupState.formData.minQuantity).toBe(15)
  })

  it('updates minQuantity when the nested MInputNumber emits update:modelValue', async () => {
    const w = mountWithContent()
    await w.findComponent({ name: 'MInputNumber' }).vm.$emit('update:modelValue', 42)
    expect(w.vm.$.setupState.formData.minQuantity).toBe(42)
  })

  it('updates minQuantityType when MSelect emits update:value', async () => {
    const w = mountWithContent()
    await w.findComponent({ name: 'MSelect' }).vm.$emit('update:value', 'percentage')
    expect(w.vm.$.setupState.formData.minQuantityType).toBe('percentage')
  })

  it('applies the nonzero rule only while Enabled is switched on', async () => {
    const w = mountWithContent()
    expect(w.vm.$.setupState.minimumQuantityValidations).not.toHaveProperty('nonzero')
    await w.findComponent({ name: 'MSwitch' }).vm.$emit('change', true)
    expect(w.vm.$.setupState.minimumQuantityValidations).toHaveProperty('nonzero', true)
    await w.findComponent({ name: 'MSwitch' }).vm.$emit('change', false)
    expect(w.vm.$.setupState.minimumQuantityValidations).not.toHaveProperty('nonzero')
  })

  it('caps the quantity rule at 100 once the type is switched to percentage', async () => {
    const w = mountWithContent()
    await w.findComponent({ name: 'MSwitch' }).vm.$emit('change', true)
    expect(w.vm.$.setupState.minimumQuantityValidations).toEqual({
      required: true,
      nonzero: true,
      min_value: 0,
      max_value: true,
    })
    await w.findComponent({ name: 'MSelect' }).vm.$emit('update:value', 'percentage')
    expect(w.vm.$.setupState.minimumQuantityValidations).toEqual({
      required: true,
      nonzero: true,
      min_value: 0,
      max_value: 100,
    })
  })

  it('submits the values collected through the bindings', async () => {
    const w = mountWithContent()
    await w.findComponent({ name: 'MSwitch' }).vm.$emit('change', true)
    await w.findComponent({ name: 'MInputNumber' }).vm.$emit('update:modelValue', 42)
    await w.findComponent({ name: 'MSelect' }).vm.$emit('update:value', 'percentage')
    w.vm.$.setupState.handleFormSubmit()
    expect(mockUpdate).toHaveBeenCalledWith({
      enableMinQuantityNotification: true,
      minQuantityType: 'percentage',
      minQuantity: 42,
    })
  })

  it('feeds the select the current minQuantityType and the unit/percentage options', () => {
    const w = mountWithContent()
    const select = w.findComponent({ name: 'MSelect' })
    expect(select.attributes('value')).toBe('unit')
    // useI18n is globally mocked to echo keys, so text === the translation key.
    expect(w.vm.$.setupState.minQualntityTypeOptinsData).toEqual([
      { text: 'unit', key: 'unit' },
      { text: 'percentage', key: 'percentage' },
    ])
  })
})
