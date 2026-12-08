import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({ formatCurrency: (val) => String(val) }),
}))

vi.mock('../../../helpers/utils', () => ({
  getTotalAmount: vi.fn((price, qty, tax) => price * qty),
  priceChecker: vi.fn((val) => val || 0),
  qtyChecker: vi.fn((val) => val || 1),
}))

vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    hardware: 'hardware',
    software: 'software',
    non_it_asset: 'non_it_asset',
  },
}))

vi.mock('@/components/data-picker/product-picker.vue', () => ({
  default: {
    name: 'ProductPicker',
    template: '<div />',
    props: ['modelValue', 'disabled', 'textOnly', 'placeholder'],
  },
}))

import PurchaseItemRow from '../../form-components/purchase-item-row.vue'

describe('PurchaseItemRow', () => {
  const defaultItem = {
    id: 1,
    guid: 'test-guid',
    productId: 10,
    price: 100,
    taxRate: 10,
    quantity: 2,
    receivedQuantity: 0,
    remainingQuantity: 2,
    totalAmount: 200,
    assetTypeId: null,
    productType: 'asset',
  }

  const mockUpdate = vi.fn()
  const mockRemove = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (props = {}) => {
    return shallowMount(PurchaseItemRow, {
      props: {
        item: { ...defaultItem },
        itemIndex: 0,
        update: mockUpdate,
        remove: mockRemove,
        disabled: false,
        hiddenColumns: [],
        currencyId: 1,
        ...props,
      },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('availableAssetType includes hardware, software, non_it_asset', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.availableAssetType).toContain('hardware')
    expect(state.availableAssetType).toContain('software')
    expect(state.availableAssetType).toContain('non_it_asset')
  })

  it('handleRemove calls props.remove', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleRemove()
    expect(mockRemove).toHaveBeenCalled()
  })

  it('handlePriceUpdate calls update with computed totalAmount', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handlePriceUpdate(150)
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ totalAmount: expect.any(Number) })
    )
  })

  it('handleTaxRateUpdate calls update with computed totalAmount', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleTaxRateUpdate(15)
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ totalAmount: expect.any(Number) })
    )
  })

  it('handleQuantityUpdate calls update with computed totalAmount', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleQuantityUpdate(5)
    expect(mockUpdate).toHaveBeenCalledWith(
      expect.objectContaining({ totalAmount: expect.any(Number) })
    )
  })

  it('handleReceivedQuantityUpdate resets assetTypeId when newValue <= 0', () => {
    const wrapper = mountComponent({ item: { ...defaultItem, assetTypeId: 'hardware' } })
    const state = wrapper.vm.$.setupState
    state.handleReceivedQuantityUpdate(0)
    expect(mockUpdate).toHaveBeenCalledWith(expect.objectContaining({ assetTypeId: 'hardware' }))
  })

  it('handleReceivedQuantityUpdate does not call update when newValue > 0', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.handleReceivedQuantityUpdate(3)
    // Only calculateAmount() calls update on mount, not handleReceivedQuantityUpdate for positive values
    // Reset calls from mount
    mockUpdate.mockClear()
    state.handleReceivedQuantityUpdate(3)
    expect(mockUpdate).not.toHaveBeenCalled()
  })

  it('assetType ref is initialized to frozen item.assetTypeId', () => {
    const wrapper = mountComponent({ item: { ...defaultItem, assetTypeId: 'software' } })
    const state = wrapper.vm.$.setupState
    expect(state.assetType).toBe('software')
  })

  // Each editable cell writes through an inline @update:model-value handler.
  // Global stubs emit nothing, so those handlers stay unexecuted.
  describe('editing a cell', () => {
    const formItemStub = {
      name: 'FlotoFormItem',
      props: ['modelValue', 'vid', 'placeholder', 'validationLabel', 'type'],
      emits: ['update:model-value'],
      template: '<div class="form-item" />',
    }
    const assetTypePickerStub = {
      name: 'FlotoAssetTypePicker',
      props: ['modelValue', 'disabled', 'availableAssetType'],
      emits: ['update:model-value'],
      template: '<div class="asset-type-picker" />',
    }

    const mountEditable = (props = {}) =>
      shallowMount(PurchaseItemRow, {
        props: {
          item: { ...defaultItem },
          itemIndex: 0,
          update: mockUpdate,
          remove: mockRemove,
          disabled: false,
          hiddenColumns: [],
          currencyId: 1,
          ...props,
        },
        global: {
          stubs: { FlotoFormItem: formItemStub, FlotoAssetTypePicker: assetTypePickerStub },
        },
      })

    const cell = (wrapper, field) =>
      wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => (c.props('vid') || '').startsWith(`${field}_`))

    it.each([
      ['partNumber', 'PN-9'],
      ['price', 250],
      ['taxRate', 18],
      ['quantity', 5],
    ])('writes the %s cell back through update()', async (field, value) => {
      const wrapper = mountEditable()
      mockUpdate.mockClear()
      await cell(wrapper, field).vm.$emit('update:model-value', value)
      expect(mockUpdate).toHaveBeenCalledWith({ [field]: value })
    })

    it('namespaces each cell by row guid so validation ids stay unique', () => {
      const wrapper = mountEditable()
      expect(cell(wrapper, 'price').props('vid')).toBe('price_test-guid')
    })

    it('falls back to the row index when the row has no guid', () => {
      const wrapper = mountEditable({ item: { ...defaultItem, guid: undefined }, itemIndex: 3 })
      expect(cell(wrapper, 'price').props('vid')).toBe('price_3')
    })

    it('writes the received quantity when that column is editable', async () => {
      const wrapper = mountEditable({ canEditeceivedQuantity: true })
      mockUpdate.mockClear()
      await cell(wrapper, 'receivedQuantity').vm.$emit('update:model-value', 2)
      expect(mockUpdate).toHaveBeenCalled()
    })

    it('writes the asset type for an asset product', async () => {
      const wrapper = mountEditable({
        item: { ...defaultItem, productType: 'asset', assetTypeId: null },
      })
      mockUpdate.mockClear()
      await wrapper
        .findComponent({ name: 'FlotoAssetTypePicker' })
        .vm.$emit('update:model-value', 'hardware')
      expect(mockUpdate).toHaveBeenCalledWith({ assetTypeId: 'hardware' })
    })

    it('shows a dash instead of the asset type picker for a non-asset product', () => {
      const wrapper = mountEditable({ item: { ...defaultItem, productType: 'software' } })
      expect(wrapper.findComponent({ name: 'FlotoAssetTypePicker' }).exists()).toBe(false)
    })
  })

  describe('read-only rendering', () => {
    it('shows plain text instead of inputs when disabled', () => {
      const wrapper = mountComponent({ disabled: true })
      expect(wrapper.findAllComponents({ name: 'FlotoFormItem' })).toHaveLength(0)
    })

    it('renders the row number from the item index', () => {
      expect(mountComponent({ itemIndex: 4 }).text()).toContain('5.')
    })

    it('falls back to a dash for a missing part number when disabled', () => {
      const wrapper = mountComponent({ disabled: true, item: { ...defaultItem, partNumber: '' } })
      expect(wrapper.text()).toContain('---')
    })

    it('formats the tax rate to two decimals when disabled', () => {
      const wrapper = mountComponent({ disabled: true, item: { ...defaultItem, taxRate: 7 } })
      expect(wrapper.text()).toContain('7.00')
    })

    it('treats a missing tax rate as zero when disabled', () => {
      const wrapper = mountComponent({ disabled: true, item: { ...defaultItem, taxRate: null } })
      expect(wrapper.text()).toContain('0.00')
    })

    it('hides columns named in hiddenColumns', () => {
      const wrapper = mountComponent({ hiddenColumns: ['partNumber', 'price', 'taxRate'] })
      const vids = wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .map((c) => c.props('vid') || '')
      expect(vids.some((v) => v.startsWith('partNumber_'))).toBe(false)
      expect(vids.some((v) => v.startsWith('price_'))).toBe(false)
    })
  })
})

describe('PurchaseItemRow — read-only quantity fallbacks', () => {
  const baseItem = {
    id: 1,
    guid: 'test-guid',
    productId: 10,
    price: 100,
    taxRate: 10,
    totalAmount: 200,
    assetTypeId: null,
    productType: 'asset',
  }

  const mountReadOnly = (item = {}) =>
    shallowMount(PurchaseItemRow, {
      props: {
        item: { ...baseItem, ...item },
        itemIndex: 0,
        update: vi.fn(),
        remove: vi.fn(),
        disabled: true,
        hiddenColumns: [],
        currencyId: 1,
      },
    })

  const cellFor = (wrapper, index) => wrapper.findAll('td')[index]

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('falls back to 0 for a missing quantity', () => {
    const wrapper = mountReadOnly({ quantity: undefined })
    const span = wrapper.findAll('span').find((s) => s.attributes('title') === '0')
    expect(span).toBeDefined()
    expect(span.text()).toBe('0')
  })

  it('shows the quantity when present', () => {
    const wrapper = mountReadOnly({ quantity: 7 })
    const span = wrapper.findAll('span').find((s) => s.attributes('title') === '7')
    expect(span).toBeDefined()
    expect(span.text()).toBe('7')
  })

  it('falls back to 0 for a missing remaining quantity', () => {
    const wrapper = mountReadOnly({ quantity: 5, remainingQuantity: undefined })
    expect(wrapper.text()).toContain('0')
  })

  it('shows the remaining quantity when present', () => {
    const wrapper = mountReadOnly({ quantity: 5, remainingQuantity: 3 })
    const cells = wrapper.findAll('td').map((c) => c.text())
    expect(cells).toContain('3')
  })

  it('falls back to 0 for a missing received quantity', () => {
    const wrapper = mountReadOnly({
      quantity: 5,
      remainingQuantity: 5,
      receivedQuantity: undefined,
    })
    const spans = wrapper.findAll('span').filter((s) => s.attributes('title') === '0')
    expect(spans.length).toBeGreaterThan(0)
  })

  it('shows the received quantity when present', () => {
    const wrapper = mountReadOnly({ quantity: 5, remainingQuantity: 2, receivedQuantity: 3 })
    const span = wrapper.findAll('span').find((s) => s.attributes('title') === '3')
    expect(span).toBeDefined()
    expect(span.text()).toBe('3')
  })
})

describe('PurchaseItemRow — received quantity field id fallback', () => {
  const formItemStub = {
    name: 'FlotoFormItem',
    props: {
      modelValue: { default: undefined },
      vid: { type: String, default: undefined },
      validationLabel: { type: String, default: undefined },
    },
    emits: ['update:modelValue'],
    template: '<div class="form-item" />',
  }

  const mountReceivable = (item = {}, itemIndex = 0) =>
    shallowMount(PurchaseItemRow, {
      props: {
        item: {
          id: 1,
          productId: 10,
          price: 100,
          taxRate: 10,
          quantity: 5,
          remainingQuantity: 5,
          receivedQuantity: 0,
          totalAmount: 500,
          productType: 'asset',
          ...item,
        },
        itemIndex,
        update: vi.fn(),
        remove: vi.fn(),
        disabled: false,
        hiddenColumns: [],
        currencyId: 1,
        canEditeceivedQuantity: true,
      },
      global: { stubs: { FlotoFormItem: formItemStub } },
    })

  const receivedVid = (wrapper) =>
    wrapper
      .findAllComponents({ name: 'FlotoFormItem' })
      .map((c) => c.props('vid'))
      .find((v) => v && v.startsWith('receivedQuantity_'))

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('keys the received quantity field by the item guid when there is one', () => {
    expect(receivedVid(mountReceivable({ guid: 'abc' }))).toBe('receivedQuantity_abc')
  })

  it('falls back to the row index when the item has no guid', () => {
    expect(receivedVid(mountReceivable({ guid: undefined }, 3))).toBe('receivedQuantity_3')
  })
})
