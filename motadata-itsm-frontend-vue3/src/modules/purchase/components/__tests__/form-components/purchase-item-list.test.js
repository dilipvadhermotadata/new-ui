import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({ formatCurrency: (val) => String(val) }),
}))

const mockGetLinkedProductsFromVendorIdApi = vi.fn()
const mockDeleteProductVendorApi = vi.fn()
const mockUpdateProductVendorApi = vi.fn()

vi.mock('@/modules/asset-management/api/product-vendor-api', () => ({
  getLinkedProductsFromVendorIdApi: (...args) => mockGetLinkedProductsFromVendorIdApi(...args),
  deleteProductVendorApi: (...args) => mockDeleteProductVendorApi(...args),
  updateProductVendorApi: (...args) => mockUpdateProductVendorApi(...args),
}))

import PurchaseItemList from '../../form-components/purchase-item-list.vue'

describe('PurchaseItemList', () => {
  const defaultProps = {
    vendorId: 5,
    currencyId: 1,
    searchable: false,
    selectable: false,
    hasActions: false,
    excludeItemsById: [],
    type: 'product',
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockGetLinkedProductsFromVendorIdApi.mockResolvedValue({ objectList: [], totalCount: 0 })
    mockDeleteProductVendorApi.mockResolvedValue({})
    mockUpdateProductVendorApi.mockResolvedValue({})
  })

  const mountComponent = (props = {}) => {
    return shallowMount(PurchaseItemList, {
      props: { ...defaultProps, ...props },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes searchTerm as empty string', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    expect(state.searchTerm).toBe('')
  })

  it('tableColumns returns base columns when hasActions is false', () => {
    const wrapper = mountComponent({ hasActions: false })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('actions')
  })

  it('tableColumns includes actions column when hasActions is true', () => {
    const wrapper = mountComponent({ hasActions: true })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('tableColumns includes required columns', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('productName')
    expect(keys).toContain('productDisplayName')
    expect(keys).toContain('price')
    expect(keys).toContain('taxRate')
  })

  it('renders list-actions slot content inside add-controls', () => {
    const wrapper = shallowMount(PurchaseItemList, {
      props: { ...defaultProps, searchable: true },
      slots: { 'list-actions': '<div class="my-list-action" />' },
      global: {
        stubs: {
          FlotoCrudContainer: {
            template: '<div><slot name="add-controls" :refresh-list="() => {}" /></div>',
          },
        },
      },
    })
    expect(wrapper.find('.my-list-action').exists()).toBe(true)
  })

  it('getPurchaseItem calls getLinkedProductsFromVendorIdApi with correct params', () => {
    const wrapper = mountComponent({ excludeItemsById: [1, 2] })
    const state = wrapper.vm.$.setupState
    state.getPurchaseItem(10, 0)
    expect(mockGetLinkedProductsFromVendorIdApi).toHaveBeenCalledWith(
      5,
      1,
      { displayName: '', excludeItemsByProductId: [1, 2] },
      10,
      0
    )
  })

  it('getPurchaseItem uses current searchTerm', () => {
    const wrapper = mountComponent()
    const state = wrapper.vm.$.setupState
    state.searchTerm = 'laptop'
    state.getPurchaseItem(5, 0)
    expect(mockGetLinkedProductsFromVendorIdApi).toHaveBeenCalledWith(
      5,
      1,
      expect.objectContaining({ displayName: 'laptop' }),
      5,
      0
    )
  })

  it('deleteProductVendor calls deleteProductVendorApi with id and type', () => {
    const wrapper = mountComponent({ type: 'asset' })
    const state = wrapper.vm.$.setupState
    state.deleteProductVendor({ id: 7 })
    expect(mockDeleteProductVendorApi).toHaveBeenCalledWith(7, 'asset')
  })

  it('updateProductVendor calls updateProductVendorApi with data and type', () => {
    const wrapper = mountComponent({ type: 'software' })
    const state = wrapper.vm.$.setupState
    state.updateProductVendor({ id: 8, price: 200 })
    expect(mockUpdateProductVendorApi).toHaveBeenCalledWith({ id: 8, price: 200 }, 'software')
  })

  // The global FlotoCrudContainer stub renders no slots, so the per-column cell
  // templates never execute. This stub supplies each column slot a row.
  describe('column cell templates', () => {
    const crudStub = (item) => ({
      name: 'FlotoCrudContainer',
      props: ['columns', 'selectable', 'fetchFn', 'deleteFn', 'updateFn'],
      data: () => ({ item, remove: vi.fn() }),
      template: `<div>
        <slot name="productTypeName" :item="item" />
        <slot name="price" :item="item" />
        <slot name="manufacturerDisplayName" :item="item" />
        <slot name="warranty_period" :item="item" />
        <slot name="actions" :item="item" :remove="remove" />
      </div>`,
    })

    const mountWithRow = (item, props = {}) =>
      shallowMount(PurchaseItemList, {
        props: { ...defaultProps, hasActions: true, ...props },
        global: { stubs: { FlotoCrudContainer: crudStub(item) } },
      })

    const row = {
      productTypeName: 'Laptop',
      price: 1200,
      currencyId: 1,
      manufacturerDisplayName: 'Dell',
      year: 2,
      month: 6,
      canDelete: true,
    }

    it('renders the product type cell', () => {
      expect(mountWithRow(row).text()).toContain('Laptop')
    })

    it('renders a formatted price when the row has one', () => {
      expect(mountWithRow(row).text()).toContain('1200')
    })

    it('omits the price cell entirely when price is falsy', () => {
      const wrapper = mountWithRow({ ...row, price: 0 })
      expect(wrapper.text()).not.toContain('1200')
    })

    it('renders the manufacturer name', () => {
      expect(mountWithRow(row).text()).toContain('Dell')
    })

    it('falls back to --- when the manufacturer name is missing', () => {
      const wrapper = mountWithRow({ ...row, manufacturerDisplayName: '' })
      expect(wrapper.text()).toContain('---')
    })

    it('renders the warranty period as a translation key', () => {
      expect(mountWithRow(row).text()).toContain('count_years_count1_months')
    })

    it('renders the delete button in the actions column when hasActions is true', () => {
      const wrapper = mountWithRow(row)
      expect(wrapper.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(true)
    })

    it('omits the actions column when hasActions is false', () => {
      const wrapper = mountWithRow(row, { hasActions: false })
      expect(wrapper.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(false)
    })

    it('marks the delete button invisible for a row that cannot be deleted', () => {
      const wrapper = mountWithRow({ ...row, canDelete: false })
      expect(wrapper.findComponent({ name: 'FlotoDeleteBtn' }).classes()).toContain('invisible')
    })
  })

  describe('search controls', () => {
    const addControlsStub = {
      name: 'FlotoCrudContainer',
      data: () => ({ refreshList: vi.fn() }),
      template:
        '<div><slot name="add-controls" :refresh-list="refreshList" /><slot name="form" /></div>',
    }
    // MInput's prefix slot holds the search icon; the global stub renders defaults only.
    const inputStub = {
      name: 'MInput',
      props: ['modelValue', 'placeholder'],
      emits: ['update:modelValue'],
      template: '<div class="m-input"><slot name="prefix" /></div>',
    }

    const mountSearchable = () =>
      shallowMount(PurchaseItemList, {
        props: { ...defaultProps, searchable: true },
        global: { stubs: { FlotoCrudContainer: addControlsStub, MInput: inputStub } },
      })

    it('renders the search box when searchable is true', () => {
      expect(mountSearchable().find('.m-input').exists()).toBe(true)
    })

    it('renders the search icon in the input prefix slot', () => {
      const wrapper = mountSearchable()
      expect(wrapper.findComponent({ name: 'MIcon' }).exists()).toBe(true)
    })

    it('omits the search box when searchable is false', () => {
      const wrapper = shallowMount(PurchaseItemList, {
        props: { ...defaultProps, searchable: false },
        global: { stubs: { FlotoCrudContainer: addControlsStub, MInput: inputStub } },
      })
      expect(wrapper.find('.m-input').exists()).toBe(false)
    })

    it('writes typed text back into searchTerm', async () => {
      const wrapper = mountSearchable()
      await wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'monitor')
      expect(wrapper.vm.$.setupState.searchTerm).toBe('monitor')
    })

    it('refreshes the list when the search text changes', async () => {
      const wrapper = mountSearchable()
      const container = wrapper.findComponent({ name: 'FlotoCrudContainer' })
      await wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'monitor')
      expect(container.vm.refreshList).toHaveBeenCalled()
    })
  })

  describe('selection-change forwarding', () => {
    it('re-emits selection-change from the crud container', async () => {
      const wrapper = shallowMount(PurchaseItemList, {
        props: { ...defaultProps, selectable: true },
        global: {
          stubs: { FlotoCrudContainer: { name: 'FlotoCrudContainer', template: '<div />' } },
        },
      })
      await wrapper
        .findComponent({ name: 'FlotoCrudContainer' })
        .vm.$emit('selection-change', [1, 2])
      expect(wrapper.emitted('selection-change')).toBeTruthy()
      expect(wrapper.emitted('selection-change')[0]).toEqual([[1, 2]])
    })
  })
})
