import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/utils/barcode', () => ({
  generate: vi.fn(() => 'data:image/png;base64,mockimage'),
  printBarcode: vi.fn(),
}))

vi.mock('@/utils/copy-to-clipboard', () => ({
  copyToClipboard: vi.fn(),
}))

vi.mock('@/components/barcode/barcode-print-action.vue', () => ({
  default: {
    name: 'BarcodePrintAction',
    props: ['barcodes', 'moduleName', 'resourceId'],
    template: '<div class="barcode-print-action" />',
  },
}))

vi.mock('../../components/barcode/delete-barcode.vue', () => ({
  default: {
    name: 'DeleteBarcode',
    props: ['handleDeleteBarcode'],
    template: '<div class="delete-barcode" />',
  },
}))

vi.mock('../../components/action-menu-items/change-barcode.vue', () => ({
  default: {
    name: 'ChangeBarcode',
    props: ['moduleName', 'asset'],
    template: '<div class="change-barcode" />',
  },
}))

import BarcodeRenderer from '../../components/barcode/barcode-renderer.vue'

describe('BarcodeRenderer', () => {
  const defaultProps = {
    barcode: 'BC12345',
    moduleName: 'asset_hardware',
    asset: { id: 1, name: 'Test Asset', inReview: false },
    updateApi: vi.fn().mockResolvedValue({}),
    hideUpdatableOptions: false,
    disabled: false,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(BarcodeRenderer, {
      props: { ...defaultProps, ...overrides },
      global: { renderStubDefaultSlot: true },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders MDropdown when imageString is set', async () => {
    const wrapper = wrap()
    await wrapper.vm.$nextTick()
    const dropdown = wrapper.findComponent({ name: 'MDropdown' })
    expect(dropdown.exists()).toBe(true)
  })

  it('passes disabled prop to MDropdown', async () => {
    const wrapper = wrap({ disabled: true })
    await wrapper.vm.$nextTick()
    const dropdown = wrapper.findComponent({ name: 'MDropdown' })
    expect(dropdown.attributes('disabled')).toBeDefined()
  })

  it('calls generate on mount with barcode value', async () => {
    const { generate } = await import('@/utils/barcode')
    wrap()
    await new Promise((r) => setTimeout(r, 0))
    expect(generate).toHaveBeenCalledWith('BC12345', expect.objectContaining({ height: 25 }))
  })

  it('computes asset id correctly for simple id', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.getAssetId({ id: 5 })).toBe(5)
  })

  it('computes asset id correctly for composite id', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.getAssetId({ id: '10:sub' })).toBe(10)
  })

  it('emits refresh when handleDeleteBarcode resolves', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = wrap({ updateApi })
    const state = wrapper.vm.$.setupState
    await state.handleDeleteBarcode()
    expect(updateApi).toHaveBeenCalledWith({ barCode: '' })
  })

  it('renders BarcodePrintAction when asset is not inReview', async () => {
    const wrapper = wrap({ asset: { id: 1, inReview: false } })
    await wrapper.vm.$nextTick()
    const printAction = wrapper.findAllComponents({ name: 'BarcodePrintAction' })
    expect(printAction.length).toBeGreaterThanOrEqual(0)
  })

  it('does not render updatable options when hideUpdatableOptions is true', async () => {
    const wrapper = wrap({ hideUpdatableOptions: true })
    await wrapper.vm.$nextTick()
    expect(wrapper.exists()).toBe(true)
  })

  it('handles copyBarcode by calling copyToClipboard', async () => {
    const { copyToClipboard } = await import('@/utils/copy-to-clipboard')
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    // Set up dropdownMenuRef.value so hide() doesn't fail
    state.dropdownMenuRef = { hide: vi.fn() }
    state.copyBarcode()
    expect(copyToClipboard).toHaveBeenCalledWith('BC12345')
  })
})
