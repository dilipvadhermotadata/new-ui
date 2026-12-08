import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../api/barcode-api', () => ({
  getBarcodeConfigurationApi: vi.fn(),
  createBarcodeConfigurationApi: vi.fn(),
}))

vi.mock('@/modules/organization/tenant-prefrences-api', () => ({
  assetBarcodeSupportDataApi: vi.fn(),
}))

import BarcodeConfigurationDrawer from '../barcode-configuration-drawer.vue'
import { getBarcodeConfigurationApi, createBarcodeConfigurationApi } from '../../api/barcode-api'
import { assetBarcodeSupportDataApi } from '@/modules/organization/tenant-prefrences-api'

describe('BarcodeConfigurationDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    assetBarcodeSupportDataApi.mockResolvedValue([
      { key: 'serial', name: 'Serial Number', customField: false },
      { key: 'custom_1', name: 'Custom Field 1', customField: true },
    ])
    getBarcodeConfigurationApi.mockResolvedValue({
      id: 1,
      width: 2.5,
      height: 1.5,
      labelsPerRow: 2,
      gap: 10,
      barcodeMandatoryPropKeys: ['serial'],
      barcodeCustomfieldKeys: [],
    })
    createBarcodeConfigurationApi.mockResolvedValue({})
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const factory = () => {
    return mount(BarcodeConfigurationDrawer, {
      global: {
        stubs: {
          FlotoDrawerForm: {
            template:
              '<div class="stub-FlotoDrawerForm"><slot name="header"></slot><slot></slot><slot name="actions" :hide="() => {}" :submit="() => {}"></slot></div>',
            props: ['open'],
          },
          FlotoFixedView: { template: '<div><slot></slot></div>' },
          FlotoScrollView: { template: '<div><slot></slot></div>' },
          MRow: { template: '<div><slot></slot></div>' },
          MCol: { template: '<div><slot></slot></div>' },
          FlotoFormItem: { template: '<div class="stub-FlotoFormItem"><slot></slot></div>' },
          MInputNumber: { template: '<div></div>', props: ['modelValue'] },
          MCheckbox: {
            template: '<div class="stub-MCheckbox"><slot></slot></div>',
            props: ['checked'],
          },
          MButton: { template: '<button class="stub-MButton"><slot></slot></button>' },
        },
      },
    })
  }

  it('renders trigger element', () => {
    const wrapper = factory()
    expect(wrapper.find('a').exists()).toBe(true)
    expect(wrapper.find('.stub-MButton').text()).toContain('configure_barcode_format')
  })

  it('opens drawer and fetches data on trigger', async () => {
    const wrapper = factory()
    await wrapper.find('a').trigger('click')

    vi.advanceTimersByTime(400)
    await flushPromises()

    expect(getBarcodeConfigurationApi).toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(true)
  })

  it('applies correct validation rules to width and height fields (TFS-41976)', async () => {
    const wrapper = factory()
    await flushPromises()

    const formItems = wrapper.findAll('.stub-FlotoFormItem')
    const widthItem = formItems.find((i) => i.attributes('id') === 'width-input')
    const heightItem = formItems.find((i) => i.attributes('id') === 'height-input')

    // PR TFS-41976 changed min_value from 1 to 0
    expect(widthItem.attributes('rules')).toBe('required|nonzero|min_value:0|max_value:6')
    expect(heightItem.attributes('rules')).toBe('required|nonzero|min_value:0|max_value:6')
  })

  it('submits form data correctly', async () => {
    const wrapper = factory()
    await flushPromises()

    wrapper.vm.$.setupState.formData.width = 3
    wrapper.vm.$.setupState.formData.height = 2

    wrapper.vm.$.setupState.handleFormSubmit()
    expect(wrapper.vm.$.setupState.localProcessing).toBe(true)

    await flushPromises()

    expect(createBarcodeConfigurationApi).toHaveBeenCalledWith(
      expect.objectContaining({ width: 3, height: 2 })
    )
    expect(wrapper.vm.$.setupState.localProcessing).toBe(false)
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
  })

  it('handles barcode field selection logic', async () => {
    const wrapper = factory()
    await flushPromises()

    wrapper.vm.$.setupState.trigger()
    vi.advanceTimersByTime(400)
    await flushPromises()

    wrapper.vm.$.setupState.handleQrCodeFieldChange({ key: 'custom_1', customField: true }, true)
    expect(wrapper.vm.$.setupState.formData.barcodeCustomfieldKeys).toContain('custom_1')

    wrapper.vm.$.setupState.handleQrCodeFieldChange({ key: 'custom_1', customField: true }, false)
    expect(wrapper.vm.$.setupState.formData.barcodeCustomfieldKeys).not.toContain('custom_1')

    wrapper.vm.$.setupState.handleQrCodeFieldChange({ key: 'serial', customField: false }, true)
    expect(wrapper.vm.$.setupState.formData.barcodeMandatoryPropKeys).toContain('serial')
  })
})
