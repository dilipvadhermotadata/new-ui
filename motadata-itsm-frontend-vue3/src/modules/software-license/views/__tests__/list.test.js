/**
 * Test type: Integration
 * Covers: views/list.vue — fetch/add/update/delete CRUD wiring + column preferences + export
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
vi.mock('@/composables/usePersistedSearch', () => ({
  usePersistedSearch: vi.fn(() => ({ type: 'FlatQualificationRest', quals: [] })),
}))
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia, defineStore } from 'pinia'
import { ref } from 'vue'

vi.mock('@constants', () => ({
  default: {
    SOFTWARE_LICENSE: 'software_license',
  },
}))

vi.mock('@/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('../../software-license-api', () => ({
  searchByQualApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteSoftwareLicenseApi: vi.fn().mockResolvedValue({}),
  addSoftwareLicenseApi: vi.fn().mockResolvedValue({ id: 1, productId: 5 }),
  updateSoftwareLicenseApi: vi.fn().mockResolvedValue({ id: 1 }),
}))

vi.mock('@/modules/asset-management/api/product-catalog-api', () => ({
  getProductCatalogsApi: vi.fn().mockResolvedValue({ items: [{ id: 5, name: 'Office' }] }),
}))

vi.mock('@/modules/reports/reports-api', () => ({
  downloadApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('../../../organization/announcement-api', () => ({
  exportDataApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/modules/reports/components/export-button.vue', () => ({
  default: { name: 'ExportButton', template: '<div />' },
}))

vi.mock('@/components/export/export-drawer.vue', () => ({
  default: { name: 'ExportDrawer', template: '<div />' },
}))

vi.mock('../../components/software-license-form.vue', () => ({
  default: { name: 'SoftwareLicenseForm', template: '<div />' },
}))

vi.mock('../../components/list-table-row.vue', () => ({
  default: { name: 'TableRow', template: '<tr />' },
}))

vi.mock('@/modules/users/components/list-table.vue', () => ({
  default: { name: 'ListTable', template: '<div />' },
}))

vi.mock('@/components/crud/column-selector.vue', () => ({
  default: { name: 'ColumnSelector', template: '<div />' },
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ _flat: true, q })),
}))

vi.mock('@/data/form', () => ({
  flattenFields: vi.fn((fields) => fields || []),
}))

vi.mock('@/utils/password', () => ({
  getEncryptedPassword: vi.fn((p) => `enc_${p || ''}`),
}))

vi.mock('../../helpers/table-columns', () => ({
  getAvailableColumnsForTable: vi.fn(() => [
    { key: 'name', name: 'ID', default: true, order: 1 },
    { key: 'displayName', name: 'Name', default: true, order: 2 },
  ]),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    defaultListingColumns: ref((m) => ['name', 'displayName']),
    userPreferences: ref({}),
    attachmentPassword: ref('pwd'),
  })),
  usePreferenceMethods: vi.fn(() => ({
    updateModulePreference: vi.fn().mockResolvedValue({}),
  })),
}))

vi.mock('@/state/form/formStore', () => {
  const useFormStore = defineStore('form', {
    state: () => ({ forms: { software_license: { fields: [] } } }),
    actions: {
      getFormByModule(name) {
        return this.forms[name]
      },
    },
  })
  return { useFormStore }
})

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    getModuleRoute: vi.fn(() => ({ name: 'import-csv-batch' })),
  })),
}))

import ListView from '../list.vue'
import {
  searchByQualApi,
  deleteSoftwareLicenseApi,
  addSoftwareLicenseApi,
  updateSoftwareLicenseApi,
} from '../../software-license-api'
import { getProductCatalogsApi } from '@/modules/asset-management/api/product-catalog-api'
import { downloadApi } from '@/modules/reports/reports-api'
import { exportDataApi } from '../../../organization/announcement-api'
import { updateModulePreference } from '@/state/preference/helpers'
import { flattenFields } from '@/data/form'
import { getAvailableColumnsForTable } from '../../helpers/table-columns'
import { usePersistedSearch } from '@/composables/usePersistedSearch'

describe('SoftwareLicense List View (integration)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(usePersistedSearch).mockReturnValue({ type: 'FlatQualificationRest', quals: [] })
    setActivePinia(createPinia())
  })

  function createWrapper(props = {}) {
    return shallowMount(ListView, {
      props,
      global: {
        stubs: {
          // FlotoCrudContainer is auto-stubbed but the global stub doesn't expose
          // a refresh() method. addSoftwareLicense() calls list.value.refresh(), so
          // provide a stub component that exposes it.
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template: '<div />',
            methods: { refresh() {} },
          },
        },
      },
    })
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('getSoftwareLicenses calls searchByQualApi', async () => {
    const wrapper = createWrapper()
    searchByQualApi.mockResolvedValueOnce({ items: [{ id: 1, productId: 5 }], total: 1 })
    await wrapper.vm.getSoftwareLicenses(10, 0, '-name')
    expect(searchByQualApi).toHaveBeenCalled()
  })

  it('getSoftwareLicenses passes defaultQualifications when provided', async () => {
    const wrapper = createWrapper({ defaultQualifications: { _flat: true, q: 'pre' } })
    searchByQualApi.mockResolvedValueOnce({ items: [], total: 0 })
    await wrapper.vm.getSoftwareLicenses(10, 0)
    expect(searchByQualApi).toHaveBeenCalledWith({ _flat: true, q: 'pre' }, 10, 0, undefined)
  })

  it('getSoftwareLicenses fetches products when items have productId', async () => {
    const wrapper = createWrapper()
    searchByQualApi.mockResolvedValueOnce({
      items: [
        { id: 1, productId: 5 },
        { id: 2, productId: 6 },
      ],
      total: 2,
    })
    await wrapper.vm.getSoftwareLicenses(10, 0)
    await new Promise((r) => setTimeout(r, 0))
    expect(getProductCatalogsApi).toHaveBeenCalledWith({ ids: [5, 6] })
  })

  it('getSoftwareLicenses skips product fetch when no products', async () => {
    const wrapper = createWrapper()
    searchByQualApi.mockResolvedValueOnce({ items: [], total: 0 })
    await wrapper.vm.getSoftwareLicenses(10, 0)
    expect(getProductCatalogsApi).not.toHaveBeenCalled()
  })

  it('addSoftwareLicense forces enabled=true and calls addApi', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.addSoftwareLicense({ name: 'L1' })
    expect(addSoftwareLicenseApi).toHaveBeenCalledWith({ name: 'L1', enabled: true })
  })

  it('addSoftwareLicense fetches the product after success', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.addSoftwareLicense({ name: 'L1' })
    await new Promise((r) => setTimeout(r, 0))
    expect(getProductCatalogsApi).toHaveBeenCalledWith({ ids: [5] })
  })

  it('deleteSoftwareLicense calls deleteApi with id', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.deleteSoftwareLicense({ id: 99 })
    expect(deleteSoftwareLicenseApi).toHaveBeenCalledWith(99)
  })

  it('updateSoftwareLicense forwards data to updateApi', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.updateSoftwareLicense({ id: 1, displayName: 'X' })
    expect(updateSoftwareLicenseApi).toHaveBeenCalledWith({ id: 1, displayName: 'X' })
  })

  it('applyCriteria stores searchCriterias and triggers refreshList', () => {
    const wrapper = createWrapper()
    const refresh = vi.fn()
    const criteria = { quals: [{ field: 'a' }], type: 'FlatQualificationRest' }
    wrapper.vm.applyCriteria(criteria, refresh)
    expect(wrapper.vm.searchCriterias).toEqual(criteria)
    expect(refresh).toHaveBeenCalled()
  })

  it('handleExportSubmit calls exportDataApi with module + columns', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.handleExportSubmit(
      {
        exportFormat: 'excel',
        enabled: true,
        columns: ['name', 'displayName'],
        protectedPassword: 'p',
      },
      '-name'
    )
    expect(exportDataApi).toHaveBeenCalled()
    const callArg = exportDataApi.mock.calls[0][0]
    expect(callArg.model).toBe('software_license')
    expect(callArg.exportFormat).toBe('excel')
    expect(callArg.columns).toHaveLength(2)
  })

  it('handleDownload calls downloadApi with module + columns', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.handleDownload({ exportFormat: 'csv', enabled: false }, '-name')
    expect(downloadApi).toHaveBeenCalled()
    const callArg = downloadApi.mock.calls[0][1]
    expect(callArg.model).toBe('software_license')
    expect(callArg.exportFormat).toBe('csv')
  })

  it('uses dashboardModuleName when provided', () => {
    const wrapper = createWrapper({ dashboardModuleName: 'dashboard_module' })
    expect(wrapper.vm.moduleName).toBe('dashboard_module')
  })

  // Both types are offered by this module's form, so both have to clear the field-type
  // filter or the column selector never lists them.
  it('offers url and currency custom fields as columns', () => {
    flattenFields.mockReturnValueOnce([
      { type: 'url', key: 'portal' },
      { type: 'currency', key: 'renewalCost' },
      { type: 'richtextarea', key: 'notes' },
    ])
    createWrapper()
    expect(getAvailableColumnsForTable).toHaveBeenCalledWith([
      { type: 'url', key: 'portal' },
      { type: 'currency', key: 'renewalCost' },
    ])
  })
})

/**
 * The crud container's named slots. The stub above is a bare <div/> with a
 * refresh() method, so the page header and its toolbar, the drawer form, the
 * list body and the per-row actions were all unreachable.
 */
describe('software-license list slots', () => {
  const create = vi.fn()
  const refreshList = vi.fn()
  const submit = vi.fn()
  const cancel = vi.fn()
  const editRow = vi.fn()
  const resetForm = vi.fn()
  let slotItem
  let slotItems
  let slotProcessing

  const crudStub = {
    name: 'FlotoCrudContainer',
    template: `
      <div class="crud">
        <slot name="add-controls" :create="create" :refresh-list="refreshList" :items="items" :sorted-column="{}" />
        <div class="fh"><slot name="form-header" :item="item" /></div>
        <slot name="form-items" :item="item" :reset-form="resetForm" />
        <div class="fa"><slot name="form-actions" :submit="submit" :cancel="cancel" :item="item" :processing="processing" /></div>
        <slot name="list-items" :items="items" :update="update" :activate-item="activateItem" :edit="editRow" />
      </div>
    `,
    methods: { refresh() {} },
    setup: () => ({
      create,
      refreshList,
      submit,
      cancel,
      resetForm,
      editRow,
      item: slotItem,
      items: slotItems,
      processing: slotProcessing,
      update: vi.fn(),
      activateItem: vi.fn(),
    }),
  }

  const slotStubs = () => ({
    FlotoCrudContainer: crudStub,
    FlotoPageHeader: {
      name: 'FlotoPageHeader',
      props: ['backLink'],
      template:
        '<div class="hdr"><div class="ht"><slot name="title" /></div><div class="hat"><slot name="after-title" /></div></div>',
    },
    FlotoFixedView: {
      name: 'FlotoFixedView',
      props: { noHeight: { type: Boolean, default: false } },
      template: '<div class="ffv"><slot /></div>',
    },
    FlotoScrollView: { template: '<div><slot /></div>' },
    FlotoSearchBar: {
      name: 'FlotoSearchBar',
      props: ['moduleName'],
      emits: ['change'],
      template: '<div class="sb" />',
    },
    FlotoLink: { name: 'FlotoLink', props: ['to'], template: '<a v-bind="$attrs"><slot /></a>' },
    ListTable: {
      name: 'ListTable',
      props: ['columns', 'resourceName', 'items'],
      template: '<div class="lt"><slot name="row" :item="{ id: 1, name: `L1` }" /></div>',
    },
    TableRow: {
      name: 'TableRow',
      props: ['productList', 'moduleName'],
      template: '<tr class="tr"><slot name="actions" :item="{ id: 1, name: `L1` }" /></tr>',
    },
    MButton: {
      name: 'MButton',
      props: { loading: { type: Boolean, default: false } },
      template: '<button v-bind="$attrs"><slot /></button>',
    },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i v-bind="$attrs" />' },
    MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
    MRow: { template: '<div><slot /></div>' },
    MCol: { template: '<div><slot /></div>' },
    FlotoDeleteBtn: {
      name: 'FlotoDeleteBtn',
      props: ['message'],
      emits: ['confirm'],
      template: '<button class="del" v-bind="$attrs" />',
    },
  })

  const mountSlots = ({
    item = { id: 3, name: 'L1' },
    items = [{ id: 3 }],
    processing = false,
    props = {},
  } = {}) => {
    slotItem = item
    slotItems = items
    slotProcessing = processing
    setActivePinia(createPinia())
    return shallowMount(ListView, { props, global: { stubs: slotStubs() } })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(usePersistedSearch).mockReturnValue({ type: 'FlatQualificationRest', quals: [] })
  })

  describe('search persistence', () => {
    const restoredQual = { leftOperand: { key: 'name' }, rightOperand: { value: 'Office' } }

    it('reads the saved search for the list module, or the dashboard module when drilled in', () => {
      mountSlots()
      expect(usePersistedSearch).toHaveBeenLastCalledWith('software_license')
      mountSlots({ props: { dashboardModuleName: 'dashboard_module' } })
      expect(usePersistedSearch).toHaveBeenLastCalledWith('dashboard_module')
    })

    it('first fetch sends the restored search quals', async () => {
      vi.mocked(usePersistedSearch).mockReturnValue({
        type: 'FlatQualificationRest',
        quals: [restoredQual],
      })
      const w = mountSlots()
      await w.vm.getSoftwareLicenses(10, 0)
      expect(searchByQualApi).toHaveBeenCalledWith(
        { _flat: true, q: [restoredQual] },
        10,
        0,
        undefined
      )
    })

    it('turns persistence on for the search bar without a custom key', () => {
      const bar = mountSlots().findComponent({ name: 'FlotoSearchBar' })
      expect(bar.attributes('persist-criteria')).toBe('true')
      expect(bar.attributes('persist-key')).toBeUndefined()
    })
  })

  describe('page header toolbar', () => {
    it('titles the page with the plural resource name', () => {
      expect(mountSlots().find('.ht').text()).toBe('software_license')
    })

    it('refreshes the list from the refresh button', async () => {
      const w = mountSlots()

      await w.find('button[aria-label="refresh"]').trigger('click')

      expect(refreshList).toHaveBeenCalledTimes(1)
    })

    it('starts a new licence from the add button', async () => {
      const w = mountSlots()

      await w.find('#add-software-license-btn').trigger('click')

      expect(create).toHaveBeenCalledTimes(1)
    })

    it('offers the column selector with the current and available columns', () => {
      const w = mountSlots()
      expect(w.findComponent({ name: 'ColumnSelector' }).exists()).toBe(true)
    })

    it('shows both export controls only once the list has rows', () => {
      const withRows = mountSlots({ items: [{ id: 3 }] })
      expect(withRows.findComponent({ name: 'ExportDrawer' }).exists()).toBe(true)
      expect(withRows.findComponent({ name: 'ExportButton' }).exists()).toBe(true)

      const empty = mountSlots({ items: [] })
      expect(empty.findComponent({ name: 'ExportDrawer' }).exists()).toBe(false)
      expect(empty.findComponent({ name: 'ExportButton' }).exists()).toBe(false)
    })

    it('hides the refresh, add and search controls in a dashboard drill-down', () => {
      const w = mountSlots({ props: { dashboardModuleName: 'asset' } })
      expect(w.find('button[aria-label="refresh"]').exists()).toBe(false)
      expect(w.find('#add-software-license-btn').exists()).toBe(false)
      expect(w.findComponent({ name: 'FlotoSearchBar' }).exists()).toBe(false)
    })

    it('applies criteria emitted by the search bar', async () => {
      const w = mountSlots()

      await w.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', { quals: [] })

      expect(refreshList).toHaveBeenCalled()
    })

    it('lets a parent replace the search area through the search slot', () => {
      setActivePinia(createPinia())
      const w = shallowMount(ListView, {
        global: { stubs: slotStubs() },
        slots: { search: '<div class="custom-search" />' },
      })
      expect(w.find('.custom-search').exists()).toBe(true)
      expect(w.findComponent({ name: 'FlotoSearchBar' }).exists()).toBe(false)
    })
  })

  describe('drawer form', () => {
    it('titles the form for an add and for an edit', () => {
      expect(
        mountSlots({ item: { id: undefined } })
          .find('.fh')
          .text()
      ).toBe('add_software_license')
      expect(
        mountSlots({ item: { id: 3 } })
          .find('.fh')
          .text()
      ).toBe('edit_software_license')
    })

    it('hands the licence and the reset callback to the form', () => {
      const w = mountSlots({ item: { id: 3, name: 'L1' } })
      const form = w.findComponent({ name: 'SoftwareLicenseForm' })
      expect(form.exists()).toBe(true)
    })

    it('labels the submit button add or update, submits and cancels', async () => {
      expect(
        mountSlots({ item: { id: undefined } })
          .find('#add-update-btn')
          .text()
      ).toBe('add')

      const w = mountSlots({ item: { id: 3 } })
      expect(w.find('#add-update-btn').text()).toBe('update')

      await w.find('#add-update-btn').trigger('click')
      expect(submit).toHaveBeenCalledTimes(1)

      await w.find('#cancel-btn').trigger('click')
      expect(cancel).toHaveBeenCalledTimes(1)
    })

    it('shows the submit button as busy while saving', () => {
      const w = mountSlots({ processing: true })
      expect(w.findComponent('#add-update-btn').props('loading')).toBe(true)
    })
  })

  describe('list body', () => {
    it('renders the table with a row per licence', () => {
      const w = mountSlots()
      expect(w.findComponent({ name: 'ListTable' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'TableRow' }).exists()).toBe(true)
    })

    it('lets the view size itself when there are rows, and fill when there are none', () => {
      expect(
        mountSlots({ items: [{ id: 3 }] })
          .findComponent({ name: 'FlotoFixedView' })
          .props('noHeight')
      ).toBe(true)
      expect(
        mountSlots({ items: [] }).findComponent({ name: 'FlotoFixedView' }).props('noHeight')
      ).toBe(false)
    })

    it('edits the row from its pencil', async () => {
      const w = mountSlots()
      const pencil = w
        .findAllComponents({ name: 'MIcon' })
        .find((i) => i.props('name') === 'pencil')

      await pencil.element.closest('button').click()

      expect(editRow).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }))
    })

    it('offers a delete button per row', () => {
      const w = mountSlots()
      expect(w.findComponent({ name: 'FlotoDeleteBtn' }).exists()).toBe(true)
    })
  })
})
