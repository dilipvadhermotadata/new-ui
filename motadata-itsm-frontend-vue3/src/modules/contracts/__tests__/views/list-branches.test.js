import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

const h = vi.hoisted(() => ({
  getModuleRoute: vi.fn(),
  pageComputed: {},
  pageMethods: {},
  isArchived: vi.fn(),
  isSpam: vi.fn(),
  transform: vi.fn(),
  updatePref: vi.fn(),
  fetchPrefs: vi.fn(),
  search: vi.fn(),
  exportData: vi.fn(),
  downloadApi: vi.fn(),
  resolveVendors: vi.fn(),
  getCols: vi.fn(),
  flatten: vi.fn(),
  form: { value: null },
  items: { value: [] },
  prefs: { allowed: ['contract'], listing: ['name', 'ghost'] },
  attachmentPassword: { value: 'pw' },
}))

vi.mock('@constants', () => ({ default: { CONTRACT: 'contract' } }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k, n) => `tc:${k}${n ? `:${n}` : ''}` }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: (...a) => h.getModuleRoute(...a) }),
}))
vi.mock('@data/form', () => ({ flattenFields: (...a) => h.flatten(...a) }))
vi.mock('@/data/search', () => ({
  transformSearchCriteriasForServer: (...a) => h.transform(...a),
  isArchivedQualExist: (...a) => h.isArchived(...a),
  isSpamQualExist: (...a) => h.isSpam(...a),
}))
vi.mock('@state/form/helpers', () => ({ useFormComputed: () => ({ contractForm: {} }) }))
vi.mock('@/state/form/formStore', () => ({
  useFormStore: () => ({ forms: {}, getFormByModule: () => h.form.value }),
}))
vi.mock('@state/page/helpers', () => ({
  usePageComputed: () => h.pageComputed,
  usePageMethods: () => h.pageMethods,
}))
vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    preferences: ref({}),
    get myAllowedModules() {
      return h.prefs.allowed
    },
    // plain value: the view wraps this in computed() without unwrapping a store ref
    get attachmentPassword() {
      return h.attachmentPassword.value
    },
    defaultListingColumns: ref(() => h.prefs.listing),
  }),
  usePreferenceMethods: () => ({
    fetchPreferences: h.fetchPrefs,
    updateModulePreference: h.updatePref,
  }),
}))
vi.mock('@/state/vendor/helpers', () => ({
  useVendorMethods: () => ({ resolveVendors: h.resolveVendors }),
}))
vi.mock('@/utils/password', () => ({ getEncryptedPassword: (v) => `enc_${v}` }))
vi.mock('@/modules/ticket/ticket-api', () => ({ exportDataApi: (...a) => h.exportData(...a) }))
vi.mock('@/modules/reports/reports-api', () => ({ downloadApi: (...a) => h.downloadApi(...a) }))
vi.mock('../../helpers/table-columns', () => ({
  getAvailableColumnsForTable: (...a) => {
    h.getCols(...a)
    return [
      { key: 'name', name: 'ID' },
      { key: 'vendorId', name: 'Vendor' },
    ]
  },
}))
vi.mock('../../contracts-api', () => ({
  searchContractsApi: (...a) => h.search(...a),
  createApi: vi.fn(),
  updateApi: vi.fn(),
}))

import ListView from '../../views/list.vue'

const crudStub = {
  name: 'FlotoCrudContainer',
  props: ['restoreThroughRefresh', 'immediate', 'page', 'fetchFn'],
  emits: ['items-received', 'pageChange'],
  setup: () => ({ h, refresh: (...a) => window.__r(...a) }),
  template:
    '<div><slot name="add-controls" :refreshList="refresh" :items="h.items.value" sortedColumn="sk" />' +
    '<slot name="before-list" /><slot name="bulk-actions" :selectedItems="[]" />' +
    '<slot name="list-items" :items="h.items.value" :update="() => {}" :activateItem="() => {}" /></div>',
}

const mountList = (props = {}, slots = {}) =>
  shallowMount(ListView, {
    props,
    slots,
    global: {
      stubs: {
        FlotoCrudContainer: crudStub,
        FlotoPageHeader: {
          template: '<div><slot name="title-append" /><slot name="after-title" /></div>',
        },
        FlotoSearchSelector: { name: 'FlotoSearchSelector', emits: ['change'], template: '<i />' },
        ExportDrawer: { name: 'ExportDrawer', props: ['createFn'], template: '<i />' },
        ExportButton: { name: 'ExportButton', props: ['downloadFn'], template: '<i />' },
        ColumnSelector: {
          name: 'ColumnSelector',
          props: ['modelValue', 'columnOrder'],
          emits: ['change'],
          template: '<i />',
        },
        BulkActions: {
          name: 'BulkActions',
          props: ['mode'],
          emits: ['bulk-update-error'],
          template: '<i />',
        },
        BulkUpdateErrorDrawer: {
          name: 'BulkUpdateErrorDrawer',
          props: ['errors'],
          template: '<i />',
        },
        ListTable: { name: 'ListTable', props: ['selectable'], template: '<i />' },
        ActiveTechniciansProvider: { template: '<div><slot /></div>' },
        FlotoLink: { name: 'FlotoLink', props: ['to'], template: '<a />' },
        FlotoSearchBar: { name: 'FlotoSearchBar', props: ['defaultValue'], template: '<i />' },
        MAlert: { template: '<div class="alert"><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        MRow: { template: '<div class="mrow"><slot /></div>' },
        MButton: { template: '<button><slot /></button>' },
        MTooltip: { template: '<div><slot name="trigger" /></div>' },
        MIcon: true,
        FlotoFixedView: { template: '<div><slot /></div>' },
        FlotoScrollView: { template: '<div><slot /></div>' },
      },
    },
  })

const crud = (w) => w.findComponent({ name: 'FlotoCrudContainer' })

beforeEach(() => {
  vi.clearAllMocks()
  window.__r = vi.fn()
  h.items.value = [{ id: 1 }]
  h.prefs.listing = ['name', 'ghost']
  h.attachmentPassword.value = 'pw'
  h.form.value = null
  h.flatten.mockReturnValue([])
  h.isArchived.mockReturnValue(false)
  h.isSpam.mockReturnValue(false)
  h.transform.mockReturnValue({ quals: [{ q: 1 }] })
  h.pageComputed = {
    contractSelectedSearch: () => ({ qualifications: [{ q: 1 }] }),
    contractSearchCriterias: () => [{ c: 1 }],
    contractPageData: () => ({ current: 5 }),
  }
  h.pageMethods = { contractSetListIds: vi.fn(), contractSetPageData: vi.fn() }
  h.getModuleRoute.mockImplementation((m, r, o) => ({ m, r, o }))
  h.search.mockResolvedValue({ items: [] })
  h.updatePref.mockResolvedValue()
  h.resolveVendors.mockResolvedValue([{ id: 9 }])
})

describe('contracts list header and slots', () => {
  it.each([
    [[{ id: 1 }], true],
    [[], false],
  ])('items=%j -> export controls visible=%s', (items, visible) => {
    h.items.value = items
    const w = mountList()
    expect(w.findComponent({ name: 'ExportDrawer' }).exists()).toBe(visible)
    expect(w.findComponent({ name: 'ExportButton' }).exists()).toBe(visible)
  })

  it.each([
    [{}, true],
    [{ searchTitle: 'Saved' }, false],
  ])('props %j -> default search selector=%s', (props, selector) => {
    const w = mountList(props)
    expect(w.findComponent({ name: 'FlotoSearchSelector' }).exists()).toBe(selector)
    expect(w.text().includes('Saved')).toBe(!selector)
    expect(crud(w).props('restoreThroughRefresh')).toBe(selector)
  })

  it('lets the parent override the search selector and search slots', () => {
    const w = mountList(
      {},
      {
        'search-selector': '<span class="custom-sel" />',
        search: '<span class="custom-search" />',
      }
    )
    expect(w.find('.custom-sel').exists()).toBe(true)
    expect(w.find('.custom-search').exists()).toBe(true)
    expect(w.findComponent({ name: 'FlotoSearchBar' }).exists()).toBe(false)
  })

  it.each([
    [{}, true, 'contract'],
    [{ dashboardModuleName: 'dash' }, false, 'dash'],
  ])('props %j -> search bar=%s, import link module=%s', (props, bar, mod) => {
    const w = mountList(props)
    expect(w.findComponent({ name: 'FlotoSearchBar' }).exists()).toBe(bar)
    expect(w.findComponent({ name: 'FlotoLink' }).props('to')).toEqual({
      m: 'import-csv-batch',
      r: '',
      o: { params: { moduleName: mod } },
    })
    expect(crud(w).props('immediate')).toBe(!!props.dashboardModuleName)
  })

  it('search selector and bar changes refresh; search bar gets selected qualifications', () => {
    const w = mountList()
    w.findComponent({ name: 'FlotoSearchSelector' }).vm.$emit('change')
    w.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change')
    expect(window.__r).toHaveBeenCalledTimes(2)
    expect(w.findComponent({ name: 'FlotoSearchBar' }).props('defaultValue')).toEqual([{ q: 1 }])
  })

  it.each([[true], [false]])('selectable=%s reaches the table', (selectable) => {
    expect(mountList({ selectable }).findComponent({ name: 'ListTable' }).props('selectable')).toBe(
      selectable
    )
  })

  it.each([
    [true, false, 'spam'],
    [false, true, 'archive'],
    [true, true, 'spam'],
    [false, false, undefined],
  ])('spam=%s archived=%s -> bulk mode %s', (spam, arch, mode) => {
    h.isSpam.mockReturnValue(spam)
    h.isArchived.mockReturnValue(arch)
    expect(mountList().findComponent({ name: 'BulkActions' }).props('mode')).toBe(mode)
  })

  it('tolerates a missing SelectedSearch getter', () => {
    h.pageComputed = {}
    const w = mountList()
    expect(crud(w).props('page')).toBe(1)
    expect(w.findComponent({ name: 'FlotoSearchBar' }).props('defaultValue')).toBeUndefined()
  })

  it('shows bulk errors alert and hides it on pageChange', async () => {
    const w = mountList()
    expect(w.find('.alert').exists()).toBe(false)
    w.findComponent({ name: 'BulkActions' }).vm.$emit('bulk-update-error', [{ id: 1 }])
    await flushPromises()
    expect(w.find('.alert').text()).toContain('bulk_update_error')
    expect(w.findComponent({ name: 'BulkUpdateErrorDrawer' }).props('errors')).toEqual([{ id: 1 }])
    crud(w).vm.$emit('pageChange')
    await flushPromises()
    expect(w.find('.alert').exists()).toBe(false)
  })
})

describe('contracts list columns', () => {
  it('fetches preferences on mount', () => {
    mountList()
    expect(h.fetchPrefs).toHaveBeenCalled()
  })

  it('shows only preferred columns that exist', () => {
    const sel = mountList().findComponent({ name: 'ColumnSelector' })
    expect(sel.props('modelValue').map((c) => c.key)).toEqual(['name'])
    expect(sel.props('columnOrder')).toEqual(['name', 'ghost'])
  })

  it('persists chosen columns then refreshes', async () => {
    const w = mountList()
    w.findComponent({ name: 'ColumnSelector' }).vm.$emit('change', [{ key: 'vendorId' }])
    await flushPromises()
    expect(h.updatePref).toHaveBeenCalledWith({ moduleName: 'contract', columns: ['vendorId'] })
    expect(window.__r).toHaveBeenCalled()
  })

  it('only supported custom field types become columns', () => {
    h.form.value = { fields: [1] }
    h.flatten.mockReturnValue(
      [
        'text',
        'radio',
        'dropdown',
        'dependent',
        'datetime',
        'number',
        'url',
        'currency',
        'file',
        'checkbox',
      ].map((type) => ({ type }))
    )
    mountList()
    const fields = h.getCols.mock.calls[0][0]
    expect(fields.map((f) => f.type)).toEqual([
      'text',
      'radio',
      'dropdown',
      'dependent',
      'datetime',
      'number',
      'url',
      'currency',
    ])
  })

  it('works when the contract form is not loaded', () => {
    mountList()
    expect(h.flatten).toHaveBeenCalledWith([])
  })
})

describe('contracts list fetch', () => {
  it.each([
    ['transform has quals', { quals: [{ q: 1 }] }, undefined, { quals: [{ q: 1 }] }],
    ['transform has empty quals', { quals: [] }, undefined, undefined],
    ['transform returns nothing', undefined, undefined, undefined],
    ['defaultQualifications given', { quals: [{ q: 1 }] }, { fixed: 1 }, { fixed: 1 }],
  ])('%s', async (_n, transformed, dq, expected) => {
    h.transform.mockReturnValue(transformed)
    const w = mountList({ defaultQualifications: dq })
    await crud(w).props('fetchFn')(10, 20, 'sk')
    expect(h.search).toHaveBeenCalledWith(expected, 10, 20, 'sk')
    expect(h.pageMethods.contractSetPageData).toHaveBeenCalledWith({ current: 3 })
  })

  it('resolves unique vendor ids when the vendor column is available', async () => {
    h.search.mockResolvedValue({ items: [{ vendorId: 1 }, { vendorId: 1 }, { vendorId: 2 }, {}] })
    const w = mountList()
    await crud(w).props('fetchFn')(10, 0)
    await flushPromises()
    expect(h.resolveVendors).toHaveBeenCalledWith([1, 2])
    expect(w.vm.$.setupState.vendorList).toEqual([{ id: 9 }])
  })

  it('skips vendor resolution when no item has a vendor or column is absent', async () => {
    h.search.mockResolvedValue({ items: [{}] })
    await crud(mountList()).props('fetchFn')(10, 0)
    expect(h.resolveVendors).not.toHaveBeenCalled()
  })

  it('works without page store setters', async () => {
    h.pageMethods = {}
    await expect(crud(mountList()).props('fetchFn')(10, 0)).resolves.toEqual({ items: [] })
  })

  it('items-received stores ids only when a setter exists', () => {
    const w = mountList()
    crud(w).vm.$emit('items-received', [{ id: 4 }])
    expect(h.pageMethods.contractSetListIds).toHaveBeenCalledWith([4])
    h.pageMethods = {}
    expect(() => crud(mountList()).vm.$emit('items-received', [{ id: 4 }])).not.toThrow()
  })
})

describe('contracts list export/download', () => {
  it.each([
    [{ enabled: true, protectedPassword: 'own' }, 'enc_own'],
    [{ enabled: true }, 'enc_pw'],
    [{ enabled: false, protectedPassword: 'own' }, ''],
  ])('export for %j -> attachmentPassword %j', async (data, pw) => {
    const w = mountList()
    await w.findComponent({ name: 'ExportDrawer' }).props('createFn')({
      exportFormat: 'csv',
      columns: ['a', 'b'],
      ...data,
    })
    const [req, , sorted] = h.exportData.mock.calls[0]
    expect(req).toMatchObject({
      model: 'contract',
      exportFormat: 'csv',
      attachmentPassword: pw,
      qualification: { quals: [{ q: 1 }] },
      columns: [
        { propKey: 'a', orderNumber: 1 },
        { propKey: 'b', orderNumber: 2 },
      ],
    })
    expect(sorted).toBe('sk')
    expect(h.transform).toHaveBeenCalledWith('contract', [{ c: 1 }])
  })

  it('download uses visible columns; defaultQualifications override the search', async () => {
    const w = mountList({ defaultQualifications: { fixed: 1 } })
    await w.findComponent({ name: 'ExportButton' }).props('downloadFn')({
      exportFormat: 'excel',
      enabled: false,
    })
    expect(h.downloadApi).toHaveBeenCalledWith(
      'contract',
      expect.objectContaining({
        model: 'contract',
        exportFormat: 'excel',
        attachmentPassword: '',
        qualification: { fixed: 1 },
        columns: [{ propKey: 'name', orderNumber: 1 }],
      }),
      'sk'
    )
  })

  it('export honours defaultQualifications', async () => {
    const w = mountList({ defaultQualifications: { fixed: 1 } })
    await w.findComponent({ name: 'ExportDrawer' }).props('createFn')({ columns: [] })
    expect(h.exportData.mock.calls[0][0].qualification).toEqual({ fixed: 1 })
  })
})
