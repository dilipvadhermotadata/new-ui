import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { flushPromises, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { getBarcodeConfigurationApi, createBarcodeConfigurationApi, assetBarcodeSupportDataApi } =
  vi.hoisted(() => ({
    getBarcodeConfigurationApi: vi.fn(() => Promise.resolve({})),
    createBarcodeConfigurationApi: vi.fn(() => Promise.resolve({})),
    assetBarcodeSupportDataApi: vi.fn(() => Promise.resolve([])),
  }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('../../api/barcode-api', () => ({
  getBarcodeConfigurationApi,
  createBarcodeConfigurationApi,
}))
vi.mock('@/modules/organization/tenant-prefrences-api', () => ({ assetBarcodeSupportDataApi }))

import BarcodeConfigurationDrawer from '../../components/barcode-configuration-drawer.vue'

const mountIt = () =>
  shallowMount(BarcodeConfigurationDrawer, { global: { plugins: [createPinia()] } })

describe('BarcodeConfigurationDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    vi.useFakeTimers()
    assetBarcodeSupportDataApi.mockResolvedValue([{ key: 'name', name: 'Name' }])
  })

  afterEach(() => vi.useRealTimers())

  it('renders without errors', () => {
    expect(mountIt().exists()).toBe(true)
  })

  it('initializes isDrawerOpen as false', () => {
    expect(mountIt().vm.isDrawerOpen).toBe(false)
  })

  it('initializes localProcessing as false', () => {
    expect(mountIt().vm.localProcessing).toBe(false)
  })

  it('initializes formData with inch as default measurement unit', () => {
    expect(mountIt().vm.formData).toEqual({ measurementUnit: 'inch' })
  })

  it('loads assetBarcodeFields on mount', async () => {
    assetBarcodeSupportDataApi.mockResolvedValueOnce([
      { key: 'serial', name: 'Serial' },
      { key: 'model', name: 'Model' },
    ])
    const wrapper = mountIt()
    await flushPromises()
    expect(assetBarcodeSupportDataApi).toHaveBeenCalled()
    expect(wrapper.vm.assetBarcodeFields).toHaveLength(2)
  })

  it('isCheckboxChecked uses barcodeMandatoryPropKeys for non-custom fields', () => {
    const wrapper = mountIt()
    Object.assign(wrapper.vm.formData, { barcodeMandatoryPropKeys: ['serial', 'model'] })
    expect(wrapper.vm.isCheckboxChecked({ key: 'serial', customField: false })).toBe(true)
    expect(wrapper.vm.isCheckboxChecked({ key: 'absent', customField: false })).toBe(false)
  })

  it('isCheckboxChecked uses barcodeCustomfieldKeys for custom fields', () => {
    const wrapper = mountIt()
    Object.assign(wrapper.vm.formData, { barcodeCustomfieldKeys: ['cf_1'] })
    expect(wrapper.vm.isCheckboxChecked({ key: 'cf_1', customField: true })).toBe(true)
    expect(wrapper.vm.isCheckboxChecked({ key: 'cf_2', customField: true })).toBe(false)
  })

  it('handleQrCodeFieldChange adds key to mandatory list when checked (non-custom)', () => {
    const wrapper = mountIt()
    wrapper.vm.handleQrCodeFieldChange({ key: 'serial', customField: false }, true)
    expect(wrapper.vm.formData.barcodeMandatoryPropKeys).toContain('serial')
  })

  it('handleQrCodeFieldChange removes key from mandatory list when unchecked (non-custom)', () => {
    const wrapper = mountIt()
    Object.assign(wrapper.vm.formData, { barcodeMandatoryPropKeys: ['serial', 'model'] })
    wrapper.vm.handleQrCodeFieldChange({ key: 'serial', customField: false }, false)
    expect(wrapper.vm.formData.barcodeMandatoryPropKeys).toEqual(['model'])
  })

  it('handleQrCodeFieldChange adds/removes from custom keys list', () => {
    const wrapper = mountIt()
    wrapper.vm.handleQrCodeFieldChange({ key: 'cf_1', customField: true }, true)
    expect(wrapper.vm.formData.barcodeCustomfieldKeys).toEqual(['cf_1'])
    wrapper.vm.handleQrCodeFieldChange({ key: 'cf_1', customField: true }, false)
    expect(wrapper.vm.formData.barcodeCustomfieldKeys).toEqual([])
  })

  it('trigger opens drawer and fetches config after 400ms', async () => {
    getBarcodeConfigurationApi.mockResolvedValueOnce({ width: 3, height: 2 })
    const wrapper = mountIt()
    wrapper.vm.trigger()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.isDrawerOpen).toBe(true)
    expect(getBarcodeConfigurationApi).toHaveBeenCalled()
    await flushPromises()
    expect(wrapper.vm.formData.width).toBe(3)
  })

  it('cancelAction closes the drawer', () => {
    const wrapper = mountIt()
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.cancelAction()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('handleFormSubmit calls createBarcodeConfigurationApi and closes drawer on success', async () => {
    createBarcodeConfigurationApi.mockResolvedValueOnce({})
    const wrapper = mountIt()
    wrapper.vm.isDrawerOpen = true
    Object.assign(wrapper.vm.formData, { width: 3 })
    await wrapper.vm.handleFormSubmit()
    expect(createBarcodeConfigurationApi).toHaveBeenCalledWith(
      expect.objectContaining({ width: 3 })
    )
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    expect(wrapper.vm.localProcessing).toBe(false)
  })

  it('handleFormSubmit resets localProcessing even on rejection', async () => {
    createBarcodeConfigurationApi.mockRejectedValueOnce(new Error('boom'))
    const wrapper = mountIt()
    await expect(wrapper.vm.handleFormSubmit()).rejects.toThrow('boom')
    expect(wrapper.vm.localProcessing).toBe(false)
  })
})
