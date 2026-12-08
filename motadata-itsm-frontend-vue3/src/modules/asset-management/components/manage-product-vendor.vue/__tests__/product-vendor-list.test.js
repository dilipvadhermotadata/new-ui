import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({ formatCurrency: (a, c) => `${a}-${c}` }),
}))

vi.mock('@/components/data-picker/vendor-picker.vue', () => ({
  default: { name: 'VendorPicker', template: '<div />' },
}))
vi.mock('@/components/data-picker/product-picker.vue', () => ({
  default: { name: 'ProductPicker', template: '<div />' },
}))
vi.mock('../product-vendor-form.vue', () => ({
  default: { name: 'ProductVendorForm', template: '<div />' },
}))

const getProductVendorsApi = vi.fn(() => Promise.resolve([]))
const deleteProductVendorApi = vi.fn(() => Promise.resolve())
const updateProductVendorApi = vi.fn(() => Promise.resolve({}))
const createProductVendorApi = vi.fn(() => Promise.resolve({}))

vi.mock('../../../api/product-vendor-api', () => ({
  getProductVendorsApi: (...a) => getProductVendorsApi(...a),
  deleteProductVendorApi: (...a) => deleteProductVendorApi(...a),
  updateProductVendorApi: (...a) => updateProductVendorApi(...a),
  createProductVendorApi: (...a) => createProductVendorApi(...a),
}))

import ProductVendorList from '../product-vendor-list.vue'

const baseProps = (override = {}) => ({
  type: 'product',
  defaultItem: { name: 'd' },
  ...override,
})

describe('ProductVendorList', () => {
  it('mounts', () => {
    const w = shallowMount(ProductVendorList, { props: baseProps() })
    expect(w.exists()).toBe(true)
  })

  it('tableColumns includes actions when not disabled', () => {
    const w = shallowMount(ProductVendorList, { props: baseProps() })
    const keys = w.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('tableColumns excludes actions when disabled', () => {
    const w = shallowMount(ProductVendorList, { props: baseProps({ disabled: true }) })
    const keys = w.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('actions')
  })

  it('getProductVendor passes productId/vendorId', async () => {
    const w = shallowMount(ProductVendorList, {
      props: baseProps({ productId: 5, vendorId: 7 }),
    })
    await w.vm.$.setupState.getProductVendor(10, 0)
    expect(getProductVendorsApi).toHaveBeenCalledWith({ productId: 5, vendorId: 7 }, 10, 0)
  })

  it('deleteProductVendor calls api', async () => {
    const w = shallowMount(ProductVendorList, { props: baseProps() })
    await w.vm.$.setupState.deleteProductVendor({ id: 8 })
    expect(deleteProductVendorApi).toHaveBeenCalledWith(8, 'product')
  })

  it('updateProductVendor calls api', async () => {
    const w = shallowMount(ProductVendorList, { props: baseProps({ type: 'vendor' }) })
    await w.vm.$.setupState.updateProductVendor({ id: 1 })
    expect(updateProductVendorApi).toHaveBeenCalledWith({ id: 1 }, 'vendor')
  })

  it('addProductVendor adds enabled', async () => {
    const w = shallowMount(ProductVendorList, { props: baseProps() })
    await w.vm.$.setupState.addProductVendor({ name: 'x' })
    expect(createProductVendorApi).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: true }),
      'product'
    )
  })

  it('renders all slot templates', () => {
    const slotProps = {
      create: vi.fn(),
      refreshList: vi.fn(),
      item: {
        id: 5,
        productId: 1,
        vendorId: 2,
        price: 100,
        currencyId: 3,
        taxRate: 5,
        maintenanceVendorId: 4,
        email: 'e',
        description: 'd',
        canEdit: true,
        canDelete: true,
      },
      submit: vi.fn(),
      cancel: vi.fn(),
      edit: vi.fn(),
      remove: vi.fn(),
      processing: false,
    }
    const stubs = {
      FlotoCrudContainer: {
        template: `
          <div>
            <slot name="add-controls" v-bind="slotProps" />
            <slot name="form-header" v-bind="slotProps" />
            <slot name="form-items" v-bind="slotProps" />
            <slot name="form-actions" v-bind="slotProps" />
            <slot name="productId" v-bind="slotProps" />
            <slot name="vendorId" v-bind="slotProps" />
            <slot name="price" v-bind="slotProps" />
            <slot name="taxRate" v-bind="slotProps" />
            <slot name="maintenanceVendorId" v-bind="slotProps" />
            <slot name="email" v-bind="slotProps" />
            <slot name="description" v-bind="slotProps" />
            <slot name="actions" v-bind="slotProps" />
          </div>
        `,
        setup() {
          return { slotProps }
        },
      },
    }
    const w = mount(ProductVendorList, { props: baseProps(), global: { stubs } })
    expect(w.html()).toBeTruthy()
  })
})
