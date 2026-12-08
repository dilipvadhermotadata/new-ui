import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { slotStub, crudContainerStub } from '@tests/helpers/slot-stub'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const getModuleRoute = vi.fn((m, n, opts) => ({ name: n, ...(opts || {}) }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute }),
}))

vi.mock('../../components/vendor-catalog-form.vue', () => ({
  default: { name: 'VendorCatalogForm', template: '<div />' },
}))

vi.mock('../../components/manage-product-vendor.vue/product-vendor-list.vue', () => ({
  default: { name: 'ProductVendorList', template: '<div />' },
}))

const getVendorCatalogsApi = vi.fn(() => Promise.resolve([]))
const deleteVendorCatalogApi = vi.fn(() => Promise.resolve())
const updateVendorCatalogApi = vi.fn(() => Promise.resolve({ id: 1 }))
const createVendorCatalogApi = vi.fn(() => Promise.resolve({ id: 1 }))

vi.mock('../../api/vendor-catalog-api', () => ({
  getVendorCatalogsApi: (...a) => getVendorCatalogsApi(...a),
  deleteVendorCatalogApi: (...a) => deleteVendorCatalogApi(...a),
  updateVendorCatalogApi: (...a) => updateVendorCatalogApi(...a),
  createVendorCatalogApi: (...a) => createVendorCatalogApi(...a),
}))

import VendorCatalogList from '../vendor-catalog-list.vue'

describe('VendorCatalogList', () => {
  it('mounts', () => {
    const w = shallowMount(VendorCatalogList)
    expect(w.exists()).toBe(true)
  })

  it('tableColumns has expected keys', () => {
    const w = shallowMount(VendorCatalogList)
    const keys = w.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toEqual(['name', 'displayName', 'email', 'description', 'actions'])
  })

  it('vendorDefaultItem has empty address', () => {
    const w = shallowMount(VendorCatalogList)
    expect(w.vm.$.setupState.vendorDefaultItem.address).toEqual({})
  })

  it('getVendorCatalog calls api with searchTerm', async () => {
    const w = shallowMount(VendorCatalogList)
    w.vm.$.setupState.searchTerm = 'foo'
    await w.vm.$.setupState.getVendorCatalog(10, 0)
    expect(getVendorCatalogsApi).toHaveBeenCalledWith({ displayName: 'foo' }, 10, 0)
  })

  it('deleteVendorCatalog calls api', async () => {
    const w = shallowMount(VendorCatalogList)
    await w.vm.$.setupState.deleteVendorCatalog({ id: 7 })
    expect(deleteVendorCatalogApi).toHaveBeenCalledWith(7)
  })

  it('updateVendorCatalog calls api', async () => {
    const w = shallowMount(VendorCatalogList)
    await w.vm.$.setupState.updateVendorCatalog({ id: 1 })
    expect(updateVendorCatalogApi).toHaveBeenCalledWith({ id: 1 })
  })

  it('addVendorCatalog sets enabled', async () => {
    const w = shallowMount(VendorCatalogList)
    await w.vm.$.setupState.addVendorCatalog({ name: 'v' })
    expect(createVendorCatalogApi).toHaveBeenCalledWith(
      expect.objectContaining({ enabled: true, name: 'v' })
    )
  })

  it('currentSelectedItemId starts null', () => {
    const w = shallowMount(VendorCatalogList)
    expect(w.vm.$.setupState.currentSelectedItemId).toBeNull()
  })

  describe('rendered through the real slot contract', () => {
    const row = { id: 5, name: 'a', displayName: 'b', email: 'c', description: 'd' }
    let crud
    let drawerHide
    const mountList = () => {
      crud = crudContainerStub({ items: [row], editingItem: row })
      drawerHide = vi.fn()
      return mount(VendorCatalogList, {
        global: {
          stubs: {
            AdminPage: slotStub('AdminPage'),
            FlotoCrudContainer: crud.stub,
            FlotoDrawer: slotStub('FlotoDrawer', { slotProps: { actions: { hide: drawerHide } } }),
            MTooltip: slotStub('MTooltip'),
          },
        },
      })
    }

    it('renders each column value and links name, displayName and email to edit', async () => {
      const w = mountList()
      expect(w.find('[data-slot="name"]').text()).toBe('a')
      expect(w.find('[data-slot="displayName"]').text()).toBe('b')
      expect(w.find('[data-slot="email"]').text()).toBe('c')
      expect(w.find('[data-slot="description"]').text()).toBe('d')

      for (const link of w.findAllComponents({ name: 'FlotoAnchorLink' })) {
        await link.trigger('click')
      }
      expect(crud.spies.edit).toHaveBeenCalledTimes(3)
      expect(crud.spies.edit).toHaveBeenCalledWith(row)
    })

    it('search box keeps the term and refreshes on enter', async () => {
      const w = mountList()
      const input = w.findComponent({ name: 'MInput' })
      await input.vm.$emit('update:modelValue', 'dell')
      await input.vm.$emit('enterKey')
      expect(w.vm.$.setupState.searchTerm).toBe('dell')
      expect(crud.spies.refreshList).toHaveBeenCalled()
    })

    it('add button opens the create form', async () => {
      const w = mountList()
      await w.find('#add-vendor-btn').trigger('click')
      expect(crud.spies.create).toHaveBeenCalled()
    })

    it('manage products opens the drawer scoped to that vendor', async () => {
      const w = mountList()
      const manage = w.findAll('.stub-MButton').find((b) => b.text() === 'manage_product')
      await manage.trigger('click')
      expect(w.vm.$.setupState.currentSelectedItemId).toBe(5)
      expect(w.findComponent({ name: 'ProductVendorList' }).attributes('vendor-id')).toBe('5')

      await w.find('#done-btn').trigger('click')
      expect(drawerHide).toHaveBeenCalled()
    })

    it('form shows edit wording for an existing vendor and wires submit/cancel', async () => {
      const w = mountList()
      expect(w.find('[data-slot="form-header"]').text()).toBe('value_vendor')
      expect(w.find('#update-add-btn').text()).toBe('update')
      await w.find('#update-add-btn').trigger('click')
      await w.find('#cancel-btn').trigger('click')
      expect(crud.spies.submit).toHaveBeenCalled()
      expect(crud.spies.cancel).toHaveBeenCalled()
    })
  })

  it('actions column: edit icon uses default color (no text-primary) and button is spaced from icons', () => {
    const slotProps = {
      item: { id: 5, displayName: 'b', canEdit: true, canDelete: true },
      edit: vi.fn(),
      remove: vi.fn(),
    }
    const stubs = {
      AdminPage: { template: '<div><slot /></div>' },
      FlotoCrudContainer: {
        template: '<div><slot name="actions" v-bind="slotProps" /></div>',
        setup() {
          return { slotProps }
        },
      },
      // expose the #trigger slots so the Manage Products button and pencil icon render
      FlotoDrawer: { template: '<div><slot name="trigger" /></div>' },
      MTooltip: { template: '<div><slot name="trigger" /></div>' },
    }
    const html = mount(VendorCatalogList, { global: { stubs } }).html()
    // Bug 43361: pencil edit icon must render and must NOT force primary color
    expect(html).toContain('name="pencil"')
    expect(html).not.toContain('text-primary')
    // Bug 43361: Manage Products button keeps a right margin so it isn't crowded by the edit/delete icons
    expect(html).toMatch(/stub-MButton[^"]*\bmr-\d\b/)
  })
})
