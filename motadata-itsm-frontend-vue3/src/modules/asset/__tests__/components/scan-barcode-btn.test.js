import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification: vi.fn(),
  }),
}))

vi.mock('../../asset-api', () => ({
  scanBarcodeApi: vi.fn(),
}))

import ScanBarcodeBtn from '../../components/scan-barcode-btn.vue'

describe('ScanBarcodeBtn', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(ScanBarcodeBtn, {
      props: {
        moduleName: 'asset_hardware',
        ...overrides,
      },
      global: { renderStubDefaultSlot: true },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders MPopover', () => {
    const wrapper = wrap()
    const popover = wrapper.findComponent({ name: 'MPopover' })
    expect(popover.exists()).toBe(true)
  })

  it('has barcode as empty string initially', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.barcode).toBe('')
  })

  it('accepts moduleName prop', () => {
    const wrapper = wrap({ moduleName: 'asset_software' })
    expect(wrapper.props('moduleName')).toBe('asset_software')
  })

  it('emits submit with item data on successful scan', async () => {
    const { scanBarcodeApi } = await import('../../asset-api')
    scanBarcodeApi.mockResolvedValueOnce({ item: { id: 1, name: 'Asset' } })
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.barcode = 'BC123'
    state.handleFormSubmit()
    await flushPromises()
    expect(wrapper.emitted('submit')).toBeTruthy()
    expect(wrapper.emitted('submit')[0]).toEqual([{ id: 1, name: 'Asset' }])
  })

  it('emits submit with undefined when no item found', async () => {
    const { scanBarcodeApi } = await import('../../asset-api')
    scanBarcodeApi.mockResolvedValueOnce({ item: null })
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.barcode = 'NOTFOUND'
    state.handleFormSubmit()
    await flushPromises()
    expect(wrapper.emitted('submit')).toBeTruthy()
    expect(wrapper.emitted('submit')[0]).toEqual([undefined])
  })

  it('emits submit with undefined on API error', async () => {
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      const { scanBarcodeApi } = await import('../../asset-api')
      scanBarcodeApi.mockRejectedValueOnce(new Error('Network Error'))
      const wrapper = wrap()
      const state = wrapper.vm.$.setupState
      state.barcode = 'BC123'
      state.handleFormSubmit()
      await flushPromises()
      expect(wrapper.emitted('submit')).toBeTruthy()
      expect(wrapper.emitted('submit')[0]).toEqual([undefined])
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })

  it('resets barcode after successful scan', async () => {
    const { scanBarcodeApi } = await import('../../asset-api')
    scanBarcodeApi.mockResolvedValueOnce({ item: { id: 1 } })
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.barcode = 'BC123'
    state.handleFormSubmit()
    await flushPromises()
    expect(state.barcode).toBe('')
  })
})

// ---------------------------------------------------------------------------
// v-model wiring — the form is in MPopover's named #content slot; barcode is
// bound on both the FlotoFormItem and the MInput nested inside it.
// ---------------------------------------------------------------------------
describe('ScanBarcodeBtn — v-model binding', () => {
  const popoverStub = {
    name: 'MPopover',
    template:
      '<div class="stub-MPopover"><slot name="trigger" /><slot name="content" /><slot /></div>',
  }

  const mountWithContent = () =>
    shallowMount(ScanBarcodeBtn, {
      props: { moduleName: 'asset_hardware' },
      global: { stubs: { MPopover: popoverStub }, renderStubDefaultSlot: true },
    })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the barcode FlotoFormItem and MInput inside the popover content', () => {
    const w = mountWithContent()
    expect(w.findComponent({ name: 'FlotoFormItem' }).exists()).toBe(true)
    expect(w.findComponent({ name: 'MInput' }).exists()).toBe(true)
  })

  it('updates barcode when the FlotoFormItem emits update:modelValue', async () => {
    const w = mountWithContent()
    await w.findComponent({ name: 'FlotoFormItem' }).vm.$emit('update:modelValue', 'BC-1')
    expect(w.vm.$.setupState.barcode).toBe('BC-1')
  })

  it('updates barcode when the nested MInput emits update:modelValue', async () => {
    const w = mountWithContent()
    await w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'BC-2')
    expect(w.vm.$.setupState.barcode).toBe('BC-2')
  })

  it('marks the barcode field as required', () => {
    const w = mountWithContent()
    expect(w.findComponent({ name: 'FlotoFormItem' }).attributes('rules')).toBe('required')
  })

  it('scans the barcode entered through v-model and emits the matched item', async () => {
    const { scanBarcodeApi } = await import('../../asset-api')
    scanBarcodeApi.mockResolvedValueOnce({ item: { id: 7, name: 'Printer' } })
    const w = mountWithContent()
    await w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'BC-2')
    w.vm.$.setupState.handleFormSubmit()
    await flushPromises()
    expect(scanBarcodeApi).toHaveBeenCalledWith('BC-2')
    expect(w.emitted('submit')[0]).toEqual([{ id: 7, name: 'Printer' }])
    expect(w.vm.$.setupState.barcode).toBe('')
  })
})
