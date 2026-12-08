import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// ── Mocks ──
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

const mockGenerateBarcodeApi = vi.fn()
const mockGetTenantPrefrencesApi = vi.fn()

vi.mock('../../asset-api', () => ({
  generateBarcodeApi: (...args) => mockGenerateBarcodeApi(...args),
}))

vi.mock('@modules/organization/tenant-prefrences-api', () => ({
  getTenantPrefrencesApi: (...args) => mockGetTenantPrefrencesApi(...args),
}))

vi.mock('@utils/barcode', () => ({
  gotToPrint: vi.fn(),
}))

vi.mock('@utils/focus', () => ({
  handleStoreFocus: vi.fn(),
  handleHidePopOver: vi.fn(),
}))

vi.mock('@utils/id', () => ({
  generateId: () => 'test-guid-123',
}))

vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    asset_hardware: 'Hardware',
    asset_software: 'Software',
  },
}))

// Stub missing Floto components used inside slots
const FlotoAssetTypePickerStub = {
  name: 'FlotoAssetTypePicker',
  template: '<div />',
}
const FlotoLocationPickerStub = {
  name: 'FlotoLocationPicker',
  template: '<div />',
}

import GenerateBarcodeBtn from '../../components/generate-barcode-btn.vue'

describe('GenerateBarcodeBtn', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetTenantPrefrencesApi.mockResolvedValue({
      barcodeGenerationStrategy: 'global',
    })
  })

  const wrap = (overrides = {}) =>
    shallowMount(GenerateBarcodeBtn, {
      props: { moduleName: 'asset_hardware', ...overrides },
      global: {
        stubs: {
          FlotoAssetTypePicker: FlotoAssetTypePickerStub,
          FlotoLocationPicker: FlotoLocationPickerStub,
        },
        provide: {
          popupContext: {
            hide: vi.fn(),
            show: vi.fn(),
          },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const wrapper = wrap()
    expect(wrapper.vm.$options.name).toBe('GenerateBarcodeBtn')
  })

  it('renders MPopover component', () => {
    const wrapper = wrap()
    const popover = wrapper.findComponent({ name: 'MPopover' })
    expect(popover.exists()).toBe(true)
  })

  it('fetches tenant preferences on mount', async () => {
    wrap()
    await vi.waitFor(() => {
      expect(mockGetTenantPrefrencesApi).toHaveBeenCalled()
    })
  })

  it('stores tenant data after mount', async () => {
    mockGetTenantPrefrencesApi.mockResolvedValueOnce({
      barcodeGenerationStrategy: 'asset_type_wise',
    })

    const wrapper = wrap()

    await vi.waitFor(() => {
      const state = wrapper.vm.$.setupState
      expect(state.tenantData).toEqual({
        barcodeGenerationStrategy: 'asset_type_wise',
      })
    })
  })

  it('calls generateBarcodeApi on form submit', async () => {
    const mockResponse = [{ barCode: '123' }]
    mockGenerateBarcodeApi.mockResolvedValueOnce(mockResponse)

    const wrapper = wrap()
    const state = wrapper.vm.$.setupState

    state.count = 5
    await state.handleFormSubmit()

    expect(mockGenerateBarcodeApi).toHaveBeenCalledWith(
      { totalCount: 5, assetTypeId: undefined, locationId: undefined },
      'asset_hardware'
    )
  })

  it('sets processing to true during form submit', () => {
    mockGenerateBarcodeApi.mockReturnValue(new Promise(() => {}))
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState

    state.handleFormSubmit()

    expect(state.porcessing).toBe(true)
  })

  it('increments rendorCount after successful submit', async () => {
    mockGenerateBarcodeApi.mockResolvedValueOnce([])
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const initialCount = state.rendorCount

    await state.handleFormSubmit()

    expect(state.rendorCount).toBe(initialCount + 1)
  })

  it('resets processing to false after successful submit', async () => {
    mockGenerateBarcodeApi.mockResolvedValueOnce([])
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState

    await state.handleFormSubmit()

    expect(state.porcessing).toBe(false)
  })

  it('accepts moduleName prop', () => {
    const wrapper = wrap({ moduleName: 'asset_software' })
    expect(wrapper.props('moduleName')).toBe('asset_software')
  })

  it('initializes with default reactive state', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.count).toBeUndefined()
    expect(state.assetTypeId).toBeUndefined()
    expect(state.locationId).toBeUndefined()
    expect(state.porcessing).toBe(false)
  })

  // ── Additional function coverage tests ──

  it('handleOpen calls handleStoreFocus', async () => {
    const { handleStoreFocus } = await import('@utils/focus')
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.handleOpen()
    expect(handleStoreFocus).toHaveBeenCalled()
  })

  it('handleHide calls handleHidePopOver', async () => {
    const { handleHidePopOver } = await import('@utils/focus')
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.handleHide()
    expect(handleHidePopOver).toHaveBeenCalled()
  })
})

// ---------------------------------------------------------------------------
// v-model wiring — the form lives in MPopover's named #content slot, and the
// asset-type / location pickers are gated on the tenant barcode strategy.
// ---------------------------------------------------------------------------
describe('GenerateBarcodeBtn — v-model bindings', () => {
  const popoverStub = {
    name: 'MPopover',
    template:
      '<div class="stub-MPopover"><slot name="trigger" /><slot name="content" /><slot /></div>',
  }

  const flush = async (w) => {
    await w.vm.$nextTick()
    await Promise.resolve()
    await Promise.resolve()
    await w.vm.$nextTick()
  }

  const mountWith = async (strategy) => {
    mockGetTenantPrefrencesApi.mockResolvedValue({ barcodeGenerationStrategy: strategy })
    const w = shallowMount(GenerateBarcodeBtn, {
      props: { moduleName: 'asset_hardware' },
      global: { stubs: { MPopover: popoverStub } },
    })
    await flush(w)
    return w
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('updates count when the total-count FlotoFormItem emits update:modelValue', async () => {
    const w = await mountWith('common')
    const countItem = w.findAllComponents({ name: 'FlotoFormItem' })[0]
    await countItem.vm.$emit('update:modelValue', 25)
    expect(w.vm.$.setupState.count).toBe(25)
  })

  it('applies the count validation rules on the total-count FlotoFormItem', async () => {
    const w = await mountWith('common')
    const countItem = w.findAllComponents({ name: 'FlotoFormItem' })[0]
    expect(countItem.attributes('rules')).toBe('nonzero|required|numeric|max_value:100|min_value:1')
  })

  it('renders the asset type picker only for the asset_type_wise strategy', async () => {
    const w = await mountWith('asset_type_wise')
    expect(w.findComponent({ name: 'FlotoAssetTypePicker' }).exists()).toBe(true)
    expect(w.findComponent({ name: 'FlotoLocationPicker' }).exists()).toBe(false)
  })

  it('updates assetTypeId when FlotoAssetTypePicker emits update:modelValue', async () => {
    const w = await mountWith('asset_type_wise')
    await w.findComponent({ name: 'FlotoAssetTypePicker' }).vm.$emit('update:modelValue', 9)
    expect(w.vm.$.setupState.assetTypeId).toBe(9)
  })

  it('renders the location picker only for the location_wise strategy', async () => {
    const w = await mountWith('location_wise')
    expect(w.findComponent({ name: 'FlotoLocationPicker' }).exists()).toBe(true)
    expect(w.findComponent({ name: 'FlotoAssetTypePicker' }).exists()).toBe(false)
  })

  it('updates locationId when FlotoLocationPicker emits update:modelValue', async () => {
    const w = await mountWith('location_wise')
    await w.findComponent({ name: 'FlotoLocationPicker' }).vm.$emit('update:modelValue', 4)
    expect(w.vm.$.setupState.locationId).toBe(4)
  })

  it('renders neither picker when no strategy matches', async () => {
    const w = await mountWith('common')
    expect(w.findComponent({ name: 'FlotoAssetTypePicker' }).exists()).toBe(false)
    expect(w.findComponent({ name: 'FlotoLocationPicker' }).exists()).toBe(false)
  })

  it('submits the count and assetTypeId collected through v-model', async () => {
    mockGenerateBarcodeApi.mockResolvedValue([{ id: 1 }])
    const w = await mountWith('asset_type_wise')
    await w.findAllComponents({ name: 'FlotoFormItem' })[0].vm.$emit('update:modelValue', 3)
    await w.findComponent({ name: 'FlotoAssetTypePicker' }).vm.$emit('update:modelValue', 9)
    w.vm.$.setupState.handleFormSubmit()
    expect(mockGenerateBarcodeApi).toHaveBeenCalledWith(
      { totalCount: 3, assetTypeId: 9, locationId: undefined },
      'asset_hardware'
    )
  })

  it('submits the count and locationId collected through v-model', async () => {
    mockGenerateBarcodeApi.mockResolvedValue([{ id: 1 }])
    const w = await mountWith('location_wise')
    await w.findAllComponents({ name: 'FlotoFormItem' })[0].vm.$emit('update:modelValue', 5)
    await w.findComponent({ name: 'FlotoLocationPicker' }).vm.$emit('update:modelValue', 4)
    w.vm.$.setupState.handleFormSubmit()
    expect(mockGenerateBarcodeApi).toHaveBeenCalledWith(
      { totalCount: 5, assetTypeId: undefined, locationId: 4 },
      'asset_hardware'
    )
  })

  it('prints the generated barcodes and bumps rendorCount after submit', async () => {
    const { gotToPrint } = await import('@utils/barcode')
    mockGenerateBarcodeApi.mockResolvedValue([{ id: 1 }, { id: 2 }])
    const w = await mountWith('common')
    const before = w.vm.$.setupState.rendorCount
    await w.findAllComponents({ name: 'FlotoFormItem' })[0].vm.$emit('update:modelValue', 2)
    w.vm.$.setupState.handleFormSubmit()
    await flush(w)
    expect(gotToPrint).toHaveBeenCalledWith({ barcodes: [{ id: 1 }, { id: 2 }] })
    expect(w.vm.$.setupState.porcessing).toBe(false)
    expect(w.vm.$.setupState.rendorCount).toBe(before + 1)
  })
})
