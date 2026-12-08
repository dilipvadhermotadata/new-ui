import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    errorNotification: vi.fn(),
  }),
}))

vi.mock('../../asset-api', () => ({
  scanQrCodeApi: vi.fn(),
}))

import ScanQrcodeBtn from '../../components/scan-qrcode-btn.vue'

describe('ScanQrcodeBtn', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(ScanQrcodeBtn, {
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

  it('has qrcode as empty string initially', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.qrcode).toBe('')
  })

  it('clears qrcode on handleOpen', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.qrcode = 'some-qr'
    state.handleOpen()
    expect(state.qrcode).toBe('')
  })

  it('accepts moduleName prop', () => {
    const wrapper = wrap({ moduleName: 'asset_software' })
    expect(wrapper.props('moduleName')).toBe('asset_software')
  })

  it('emits submit with item data on successful scan', async () => {
    const { scanQrCodeApi } = await import('../../asset-api')
    scanQrCodeApi.mockResolvedValueOnce({ item: { id: 5, name: 'QR Asset' } })
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.qrcode = 'QR12345\nextraline'
    state.handleFormSubmit()
    await flushPromises()
    expect(scanQrCodeApi).toHaveBeenCalledWith('QR12345')
    expect(wrapper.emitted('submit')).toBeTruthy()
    expect(wrapper.emitted('submit')[0]).toEqual([{ id: 5, name: 'QR Asset' }])
  })

  it('emits submit with undefined when no item returned', async () => {
    const { scanQrCodeApi } = await import('../../asset-api')
    scanQrCodeApi.mockResolvedValueOnce({ item: null })
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.qrcode = 'INVALID'
    state.handleFormSubmit()
    await flushPromises()
    expect(wrapper.emitted('submit')[0]).toEqual([undefined])
  })

  it('emits submit with undefined on API error', async () => {
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      const { scanQrCodeApi } = await import('../../asset-api')
      scanQrCodeApi.mockRejectedValueOnce(new Error('fail'))
      const wrapper = wrap()
      const state = wrapper.vm.$.setupState
      state.qrcode = 'QR123'
      state.handleFormSubmit()
      await flushPromises()
      expect(wrapper.emitted('submit')[0]).toEqual([undefined])
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })

  it('resets qrcode after successful scan', async () => {
    const { scanQrCodeApi } = await import('../../asset-api')
    scanQrCodeApi.mockResolvedValueOnce({ item: { id: 1 } })
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.qrcode = 'QRDATA'
    state.handleFormSubmit()
    await flushPromises()
    expect(state.qrcode).toBe('')
  })
})

// ---------------------------------------------------------------------------
// v-model wiring — the form is in MPopover's named #content slot; qrcode is
// bound on both the FlotoFormItem and the MInput textarea nested inside it.
// ---------------------------------------------------------------------------
describe('ScanQrcodeBtn — v-model binding', () => {
  const popoverStub = {
    name: 'MPopover',
    template:
      '<div class="stub-MPopover"><slot name="trigger" /><slot name="content" /><slot /></div>',
  }

  const mountWithContent = () =>
    shallowMount(ScanQrcodeBtn, {
      props: { moduleName: 'asset_hardware' },
      global: { stubs: { MPopover: popoverStub }, renderStubDefaultSlot: true },
    })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the qrcode FlotoFormItem and MInput inside the popover content', () => {
    const w = mountWithContent()
    expect(w.findComponent({ name: 'FlotoFormItem' }).exists()).toBe(true)
    expect(w.findComponent({ name: 'MInput' }).exists()).toBe(true)
  })

  it('updates qrcode when the FlotoFormItem emits update:modelValue', async () => {
    const w = mountWithContent()
    await w.findComponent({ name: 'FlotoFormItem' }).vm.$emit('update:modelValue', 'QR-1')
    expect(w.vm.$.setupState.qrcode).toBe('QR-1')
  })

  it('updates qrcode when the nested MInput emits update:modelValue', async () => {
    const w = mountWithContent()
    await w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'QR-2')
    expect(w.vm.$.setupState.qrcode).toBe('QR-2')
  })

  it('renders the qrcode input as a 6-row textarea and marks the field required', () => {
    const w = mountWithContent()
    expect(w.findComponent({ name: 'FlotoFormItem' }).attributes('rules')).toBe('required')
    expect(w.findComponent({ name: 'MInput' }).attributes('type')).toBe('textarea')
    expect(w.findComponent({ name: 'MInput' }).attributes('rows')).toBe('6')
  })

  it('scans only the first line of the multi-line qrcode entered through v-model', async () => {
    const { scanQrCodeApi } = await import('../../asset-api')
    scanQrCodeApi.mockResolvedValueOnce({ item: { id: 3, name: 'Laptop' } })
    const w = mountWithContent()
    await w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'QR-2\nignored\nalso')
    w.vm.$.setupState.handleFormSubmit()
    await flushPromises()
    expect(scanQrCodeApi).toHaveBeenCalledWith('QR-2')
    expect(w.emitted('submit')[0]).toEqual([{ id: 3, name: 'Laptop' }])
    expect(w.vm.$.setupState.qrcode).toBe('')
  })
})
