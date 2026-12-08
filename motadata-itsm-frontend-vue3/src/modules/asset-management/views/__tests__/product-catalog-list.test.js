import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/license/licenseStore', () => ({
  useLicenseStore: () => ({ availableModules: ['asset'] }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: () => ({ path: '/' }) }),
}))

vi.mock('@constants', () => ({
  default: { PRODUCT: 'product', PRODUCTVENDOR: 'product-vendor', ASSET: 'asset' },
}))

vi.mock('../../api/product-catalog-api', () => ({
  getProductCatalogsApi: vi.fn(() => Promise.resolve([])),
  deleteProductCatalogApi: vi.fn(() => Promise.resolve()),
  updateProductCatalogApi: vi.fn(() => Promise.resolve()),
  createProductCatalogApi: vi.fn(() => Promise.resolve()),
}))

vi.mock('../../components/product-catalog-form.vue', () => ({
  default: { name: 'ProductCatalogForm', template: '<div />' },
}))

vi.mock('../../components/manage-product-vendor.vue/product-vendor-list.vue', () => ({
  default: { name: 'ProductVendorList', template: '<div />' },
}))

vi.mock('@/components/data-picker/product-type-picker.vue', () => ({
  default: { name: 'ProductTypePicker', template: '<div />' },
}))

vi.mock('@/components/data-picker/manufacturer-picker.vue', () => ({
  default: { name: 'ManufacturerPicker', template: '<div />' },
}))

vi.mock('../../components/product-depreciation/product-depriciation-drawer.vue', () => ({
  default: { name: 'ProductDepreciationDrawer', template: '<div />' },
}))

import ProductCatalogList from '../product-catalog-list.vue'
import {
  getProductCatalogsApi,
  deleteProductCatalogApi,
  updateProductCatalogApi,
  createProductCatalogApi,
} from '../../api/product-catalog-api'

const dummyItem = { id: 1, name: 'p', displayName: 'P', productType: 't', manufacturer: 1, description: 'd', canEdit: true, canDelete: true }
const slotPropsCreate = { create: vi.fn(), refreshList: vi.fn() }
const slotPropsForm = { item: dummyItem, submit: vi.fn(), cancel: vi.fn(), processing: false }
const slotPropsCol = { item: dummyItem, edit: vi.fn(), remove: vi.fn() }

const buildStubs = () => ({
  AdminPage: { template: '<div><slot /></div>' },
  FlotoCrudContainer: {
    template: `
      <div>
        <slot name="add-controls" v-bind="slotPropsCreate" />
        <slot name="form-header" v-bind="slotPropsForm" />
        <slot name="form-items" v-bind="slotPropsForm" />
        <slot name="form-actions" v-bind="slotPropsForm" />
        <slot name="name" v-bind="slotPropsCol" />
        <slot name="displayName" v-bind="slotPropsCol" />
        <slot name="productType" v-bind="slotPropsCol" />
        <slot name="manufacturer" v-bind="slotPropsCol" />
        <slot name="description" v-bind="slotPropsCol" />
        <slot name="actions" v-bind="slotPropsCol" />
      </div>
    `,
    setup() {
      return { slotPropsCreate, slotPropsForm, slotPropsCol }
    },
  },
  FlotoDrawer: {
    template: '<div><slot name="title" /><slot name="trigger" /><slot /><slot name="actions" :hide="() => {}" /></div>',
  },
})

describe('ProductCatalogList', () => {
  it('mounts', () => {
    const wrapper = shallowMount(ProductCatalogList, { global: { stubs: buildStubs() } })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders all slots without errors', () => {
    const wrapper = shallowMount(ProductCatalogList, { global: { stubs: buildStubs() } })
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes API call methods', () => {
    const wrapper = shallowMount(ProductCatalogList)
    const state = wrapper.vm.$.setupState
    expect(typeof state.getProductCatalog).toBe('function')
    expect(typeof state.deleteProductCatalog).toBe('function')
    expect(typeof state.updateProductCatalog).toBe('function')
    expect(typeof state.addProductCatalog).toBe('function')
  })

  it('tableColumns has expected keys', () => {
    const wrapper = shallowMount(ProductCatalogList)
    const cols = wrapper.vm.$.setupState.tableColumns
    const keys = cols.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('displayName')
    expect(keys).toContain('productType')
    expect(keys).toContain('manufacturer')
    expect(keys).toContain('description')
    expect(keys).toContain('actions')
  })

  it('hasAssetModule true when license has asset', () => {
    const wrapper = shallowMount(ProductCatalogList)
    expect(wrapper.vm.$.setupState.hasAssetModule).toBe(true)
  })

  it('getProductCatalog calls api with filter', async () => {
    const wrapper = shallowMount(ProductCatalogList)
    const state = wrapper.vm.$.setupState
    await state.getProductCatalog(10, 0)
    expect(getProductCatalogsApi).toHaveBeenCalledWith(expect.objectContaining({}), 10, 0)
  })

  it('getProductCatalog includes manufacturer when prop set', async () => {
    const wrapper = shallowMount(ProductCatalogList, { props: { manufacturerId: 5 } })
    const state = wrapper.vm.$.setupState
    await state.getProductCatalog(10, 0)
    expect(getProductCatalogsApi).toHaveBeenCalledWith(
      expect.objectContaining({ manufacturer: 5 }),
      10,
      0
    )
  })

  it('deleteProductCatalog calls api', async () => {
    const wrapper = shallowMount(ProductCatalogList)
    const state = wrapper.vm.$.setupState
    await state.deleteProductCatalog({ id: 7 })
    expect(deleteProductCatalogApi).toHaveBeenCalledWith(7)
  })

  it('updateProductCatalog calls api', async () => {
    const wrapper = shallowMount(ProductCatalogList)
    const state = wrapper.vm.$.setupState
    await state.updateProductCatalog({ id: 1 })
    expect(updateProductCatalogApi).toHaveBeenCalled()
  })

  it('addProductCatalog adds enabled true', async () => {
    const wrapper = shallowMount(ProductCatalogList)
    const state = wrapper.vm.$.setupState
    await state.addProductCatalog({ name: 'x' })
    expect(createProductCatalogApi).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: true, name: 'x' })
    )
  })

  it('searchTerm ref defaults to empty', () => {
    const wrapper = shallowMount(ProductCatalogList)
    expect(wrapper.vm.$.setupState.searchTerm).toBe('')
  })
})
