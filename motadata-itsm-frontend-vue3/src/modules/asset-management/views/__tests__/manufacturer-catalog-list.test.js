import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const getModuleRoute = vi.fn((m, n) => ({ name: n }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute }),
}))

vi.mock('../../components/manufacturer-catalog-form.vue', () => ({
  default: { name: 'ManufacturerCatalogForm', template: '<div />' },
}))
vi.mock('../product-catalog-list.vue', () => ({
  default: { name: 'ProductCatalogList', template: '<div />' },
}))

const getManufacturerCatalogsApi = vi.fn(() => Promise.resolve([]))
const deleteManufacturerCatalogApi = vi.fn(() => Promise.resolve())
const updateManufacturerCatalogApi = vi.fn(() => Promise.resolve({ id: 1 }))
const createManufacturerCatalogApi = vi.fn(() => Promise.resolve({ id: 1 }))

vi.mock('../../api/manufacturer-catalog-api', () => ({
  getManufacturerCatalogsApi: (...a) => getManufacturerCatalogsApi(...a),
  deleteManufacturerCatalogApi: (...a) => deleteManufacturerCatalogApi(...a),
  updateManufacturerCatalogApi: (...a) => updateManufacturerCatalogApi(...a),
  createManufacturerCatalogApi: (...a) => createManufacturerCatalogApi(...a),
}))

import ManufacturerCatalogList from '../manufacturer-catalog-list.vue'

describe('ManufacturerCatalogList', () => {
  it('mounts', () => {
    const w = shallowMount(ManufacturerCatalogList)
    expect(w.exists()).toBe(true)
  })

  it('tableColumns has expected keys', () => {
    const w = shallowMount(ManufacturerCatalogList)
    const keys = w.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toEqual(['name', 'displayName', 'description', 'actions'])
  })

  it('getManufacturerCatalog calls api with searchTerm', async () => {
    const w = shallowMount(ManufacturerCatalogList)
    w.vm.$.setupState.searchTerm = 'm'
    await w.vm.$.setupState.getManufacturerCatalog(10, 0)
    expect(getManufacturerCatalogsApi).toHaveBeenCalledWith({ displayName: 'm' }, 10, 0)
  })

  it('deleteManufacturerCatalog calls api', async () => {
    const w = shallowMount(ManufacturerCatalogList)
    await w.vm.$.setupState.deleteManufacturerCatalog({ id: 7 })
    expect(deleteManufacturerCatalogApi).toHaveBeenCalledWith(7)
  })

  it('updateManufacturerCatalog calls api', async () => {
    const w = shallowMount(ManufacturerCatalogList)
    await w.vm.$.setupState.updateManufacturerCatalog({ id: 1 })
    expect(updateManufacturerCatalogApi).toHaveBeenCalled()
  })

  it('addManufacturerCatalog adds enabled', async () => {
    const w = shallowMount(ManufacturerCatalogList)
    await w.vm.$.setupState.addManufacturerCatalog({ name: 'x' })
    expect(createManufacturerCatalogApi).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: true })
    )
  })

  it('renders all slot templates', () => {
    const slotProps = {
      create: vi.fn(),
      refreshList: vi.fn(),
      item: { id: 5, name: 'a', displayName: 'b', description: 'd', canEdit: true, canDelete: true },
      submit: vi.fn(),
      cancel: vi.fn(),
      edit: vi.fn(),
      remove: vi.fn(),
      processing: false,
    }
    const stubs = {
      AdminPage: { template: '<div><slot /></div>' },
      FlotoCrudContainer: {
        template: `
          <div>
            <slot name="add-controls" v-bind="slotProps" />
            <slot name="form-header" v-bind="slotProps" />
            <slot name="form-items" v-bind="slotProps" />
            <slot name="form-actions" v-bind="slotProps" />
            <slot name="name" v-bind="slotProps" />
            <slot name="displayName" v-bind="slotProps" />
            <slot name="description" v-bind="slotProps" />
            <slot name="actions" v-bind="slotProps" />
          </div>
        `,
        setup() {
          return { slotProps }
        },
      },
      FlotoDrawer: {
        template: '<div><slot name="title" /><slot name="trigger" /><slot /><slot name="actions" :hide="() => {}" /></div>',
      },
    }
    const w = mount(ManufacturerCatalogList, { global: { stubs } })
    expect(w.html()).toBeTruthy()
  })
})
