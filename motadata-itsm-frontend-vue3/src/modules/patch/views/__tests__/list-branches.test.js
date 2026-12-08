import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

const h = vi.hoisted(() => ({
  route: { params: {} },
  push: vi.fn(),
  getModuleRoute: vi.fn(),
  pageComputed: {},
  pageMethods: {},
  accessToken: { value: 'tok' },
  attachmentPassword: { value: 'pw' },
  info: vi.fn(),
  fileNotif: vi.fn(),
  isArchived: vi.fn(),
  isSpam: vi.fn(),
  updatePref: vi.fn(),
  searchPatch: vi.fn(),
  downloadAll: vi.fn(),
  exportData: vi.fn(),
  getExportCols: vi.fn(),
  downloadApi: vi.fn(),
  items: { value: [] },
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => `tc:${k}` }),
}))
vi.mock('vue-router', () => ({ useRoute: () => h.route, useRouter: () => ({ push: h.push }) }))
vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: h.getModuleRoute }),
}))
vi.mock('@state/page/helpers', () => ({
  usePageComputed: () => h.pageComputed,
  usePageMethods: () => h.pageMethods,
}))
vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    defaultListingColumns: ref((m) => ['name', 'nope', 'title']),
    defaultLayout: ref(() => 'list'),
    preferences: ref({}),
    attachmentPassword: h.attachmentPassword,
  }),
  usePreferenceMethods: () => ({ updateModulePreference: h.updatePref }),
}))
vi.mock('@state/auth/helpers', () => ({ useAuthComputed: () => ({ accessToken: h.accessToken }) }))
vi.mock('@state/custom-rules/helpers', () => ({ useCustomRulesComputed: () => ({}) }))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ infoNotification: h.info }),
}))
vi.mock('@utils/notification-helpers', () => ({
  showFileGenerationNotification: (...a) => h.fileNotif(...a),
}))
vi.mock('../../patch-api', () => ({
  searchPatchApi: (...a) => h.searchPatch(...a),
  downloadAllPatchApi: (...a) => h.downloadAll(...a),
}))
vi.mock('@modules/ticket/ticket-api', () => ({
  exportDataApi: (...a) => h.exportData(...a),
  getExportAvailableColumnsApi: (...a) => h.getExportCols(...a),
}))
vi.mock('@modules/reports/reports-api', () => ({ downloadApi: (...a) => h.downloadApi(...a) }))
vi.mock('../../helpers/table-columns', () => ({
  getAvailableColumnsForTable: () => [
    { key: 'name', name: 'ID', sortable: true },
    { key: 'title', name: 'Title' },
  ],
}))
vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: (m, c) => ({ t: c }),
  isArchivedQualExist: (...a) => h.isArchived(...a),
  isSpamQualExist: (...a) => h.isSpam(...a),
}))
vi.mock('@utils/password', () => ({ getEncryptedPassword: (v) => `enc_${v}` }))

import ListView from '../list.vue'

const crudStub = {
  name: 'FlotoCrudContainer',
  props: ['restoreThroughRefresh', 'immediate', 'page', 'moduleName'],
  emits: ['select-item', 'pageChange', 'items-received'],
  setup: () => ({ refresh: (...a) => window.__r(...a), h }),
  template:
    '<div><slot name="add-controls" :refreshList="refresh" :items="h.items.value" sortedColumn="sortKey" />' +
    '<slot name="bulk-actions" :selectedItems="[]" />' +
    '<slot name="list-items" :items="h.items.value" :update="() => {}" :activateItem="() => {}" /></div>',
}

const mountList = (props = {}) =>
  shallowMount(ListView, {
    props,
    global: {
      stubs: {
        FlotoCrudContainer: crudStub,
        FlotoPageHeader: {
          template: '<div><slot name="title-append" /><slot name="after-title" /></div>',
        },
        FlotoSearchSelector: { name: 'FlotoSearchSelector', emits: ['change'], template: '<i />' },
        ExportDrawer: {
          name: 'ExportDrawer',
          props: ['createFn', 'supportedDataFn', 'defaultSelectedColumns'],
          template: '<i />',
        },
        ExportButton: { name: 'ExportButton', props: ['downloadFn'], template: '<i />' },
        ColumnSelector: {
          name: 'ColumnSelector',
          props: ['modelValue', 'columnOrder'],
          emits: ['change'],
          template: '<i />',
        },
        BulkActions: {
          name: 'BulkActions',
          props: ['hideActions'],
          emits: ['bulk-update-error'],
          template: '<i />',
        },
        ListTable: { name: 'ListTable', props: ['selectable', 'columns'], template: '<i />' },
        FlotoSearchBar: true,
        MCol: { template: '<div class="mcol"><slot /></div>' },
        MRow: { template: '<div><slot /></div>' },
        MButton: { template: '<button class="btn" @click="$emit(\'click\')"><slot /></button>' },
        MTooltip: { template: '<div><slot name="trigger" /></div>' },
        MIcon: { name: 'MIcon', props: ['name'], template: '<i :data-n="name" />' },
        FlotoLink: { name: 'FlotoLink', props: ['to'], template: '<a />' },
        FlotoFixedView: { template: '<div><slot /></div>' },
        FlotoScrollView: { template: '<div><slot /></div>' },
      },
    },
  })

const crud = (w) => w.findComponent({ name: 'FlotoCrudContainer' })

beforeEach(() => {
  vi.clearAllMocks()
  window.__r = vi.fn()
  h.route.params = {}
  h.items.value = [{ id: 1 }]
  h.accessToken.value = 'tok'
  h.attachmentPassword.value = 'pw'
  h.isArchived.mockReturnValue(false)
  h.isSpam.mockReturnValue(false)
  h.pageComputed = {
    patchSelectedSearch: () => ({ qualifications: [{ q: 1 }], systemName: 'all' }),
    patchSearchCriterias: () => [{ c: 1 }],
    patchPageData: () => ({ current: 4 }),
  }
  h.pageMethods = {
    patchSetListIds: vi.fn(),
    patchSetPageData: vi.fn(),
    patchSelectSearch: vi.fn(),
  }
  h.getModuleRoute.mockImplementation((m, r, o) => ({ m, r, o }))
  h.searchPatch.mockResolvedValue({ items: [] })
  h.downloadAll.mockResolvedValue({ ref: 'x' })
  h.updatePref.mockResolvedValue()
})

describe('patch list header controls', () => {
  it.each([
    ['items and not archived', [{ id: 1 }], false, true],
    ['archived qualification', [{ id: 1 }], true, false],
    ['no items', [], false, false],
  ])('export/download controls with %s -> visible=%s', (_n, items, archived, visible) => {
    h.items.value = items
    h.isArchived.mockReturnValue(archived)
    const w = mountList()
    expect(w.findComponent({ name: 'ExportDrawer' }).exists()).toBe(visible)
    expect(w.findComponent({ name: 'ExportButton' }).exists()).toBe(visible)
    expect(w.find('[data-n="downloadPatch"]').exists()).toBe(visible)
  })

  it.each([
    [{}, true, false],
    [{ searchTitle: 'Saved' }, false, true],
  ])('props %j: selector=%s title=%s', (props, selector, title) => {
    const w = mountList(props)
    expect(w.findComponent({ name: 'FlotoSearchSelector' }).exists()).toBe(selector)
    expect(w.text().includes('Saved')).toBe(title)
    expect(crud(w).props('restoreThroughRefresh')).toBe(selector)
  })

  it.each([
    [{}, false, false, false, true],
    [{}, true, false, true, true],
    [{}, false, true, true, true],
    [{ dashboardModuleName: 'patch' }, false, false, false, false],
  ])(
    'search bar column props=%j spam=%s archived=%s invisible=%s present=%s',
    (props, spam, arch, invisible, present) => {
      h.isSpam.mockReturnValue(spam)
      h.isArchived.mockReturnValue(arch)
      h.items.value = []
      const w = mountList(props)
      const cols = w.findAll('.mcol')
      const barCol = cols.find((c) => c.classes('mx-2'))
      expect(!!barCol).toBe(present)
      if (barCol) expect(barCol.classes('invisible')).toBe(invisible)
    }
  )

  it('dashboard mode fetches immediately; otherwise waits', () => {
    expect(crud(mountList({ dashboardModuleName: 'patch' })).props('immediate')).toBe(true)
    expect(crud(mountList()).props('immediate')).toBe(false)
  })

  it('create link points to patch create route', () => {
    expect(mountList().findComponent({ name: 'FlotoLink' }).props('to')).toEqual({
      m: 'patch',
      r: 'create',
      o: { params: { configType: 'patch' } },
    })
  })

  it('column selector shows only available columns and persists changes then refreshes', async () => {
    const w = mountList()
    const sel = w.findComponent({ name: 'ColumnSelector' })
    expect(sel.props('modelValue').map((c) => c.key)).toEqual(['name', 'title'])
    sel.vm.$emit('change', [{ key: 'title' }])
    await flushPromises()
    expect(h.updatePref).toHaveBeenCalledWith({ moduleName: 'patch', columns: ['title'] })
    expect(window.__r).toHaveBeenCalled()
  })

  it('search selector change refreshes the list', () => {
    const w = mountList()
    w.findComponent({ name: 'FlotoSearchSelector' }).vm.$emit('change', {})
    expect(window.__r).toHaveBeenCalledTimes(1)
  })
})

describe('patch list download patch button', () => {
  const clickDownload = (w) => w.find('[data-n="downloadPatch"]').element.closest('button').click()

  it('with a token downloads all matching patches, notifies, and resets the spinner', async () => {
    const w = mountList()
    clickDownload(w)
    await w.vm.$nextTick()
    expect(w.find('[data-n="spinner-third"]').exists()).toBe(true)
    await flushPromises()
    expect(h.downloadAll).toHaveBeenCalledWith({ t: [{ c: 1 }] })
    expect(h.fileNotif).toHaveBeenCalledWith(
      h.info,
      'tc:file_generation_iniated',
      { ref: 'x' },
      { referenceId: 'tc:reference_id', copy: 'tc:copy', copied: 'tc:copied' }
    )
    expect(w.find('[data-n="downloadPatch"]').exists()).toBe(true)
  })

  it('without an access token it does not call the API', async () => {
    h.accessToken.value = ''
    const w = mountList()
    clickDownload(w)
    await flushPromises()
    expect(h.downloadAll).not.toHaveBeenCalled()
  })

  it('failure still resets the spinner', async () => {
    h.downloadAll.mockRejectedValue(new Error('x'))
    const w = mountList()
    const p = w.vm.$.setupState.handleDownloadPatch()
    await expect(p).rejects.toThrow('x')
    await flushPromises()
    expect(w.vm.$.setupState.downloadPatchProcessing).toBe(false)
  })

  it('uses defaultQualifications over criteria', async () => {
    const w = mountList({ defaultQualifications: { fixed: 1 } })
    await w.vm.$.setupState.handleDownloadPatch()
    expect(h.downloadAll).toHaveBeenCalledWith({ fixed: 1 })
  })
})

describe('patch list export + download', () => {
  it.each([
    [{ enabled: true, protectedPassword: 'own' }, 'enc_own'],
    [{ enabled: true }, 'enc_pw'],
    [{ enabled: false, protectedPassword: 'own' }, ''],
  ])('export password for %j is %j', async (data, expected) => {
    const w = mountList()
    await w.findComponent({ name: 'ExportDrawer' }).props('createFn')({
      exportFormat: 'csv',
      columns: ['name', 'title'],
      ...data,
    })
    const [req, , sorted] = h.exportData.mock.calls[0]
    expect(req.attachmentPassword).toBe(expected)
    expect(req.columns).toEqual([
      { propKey: 'name', orderNumber: 1 },
      { propKey: 'title', orderNumber: 2 },
    ])
    expect(req.exportFormat).toBe('csv')
    expect(sorted).toBe('sortKey')
  })

  it('export delegates supported columns lookup', () => {
    mountList().findComponent({ name: 'ExportDrawer' }).props('supportedDataFn')()
    expect(h.getExportCols).toHaveBeenCalledWith('patch', { patchType: 'patch' })
  })

  it('download sends the visible columns and honours defaultQualifications', async () => {
    const w = mountList({ defaultQualifications: { fixed: 1 } })
    await w.findComponent({ name: 'ExportButton' }).props('downloadFn')({
      exportFormat: 'excel',
      enabled: false,
    })
    expect(h.downloadApi).toHaveBeenCalledWith(
      'patch',
      expect.objectContaining({
        model: 'patch',
        exportFormat: 'excel',
        attachmentPassword: '',
        qualification: { fixed: 1 },
        columns: [
          { propKey: 'name', orderNumber: 1 },
          { propKey: 'title', orderNumber: 2 },
        ],
      }),
      'sortKey'
    )
  })
})

describe('patch list events', () => {
  it('select-item pushes patch view route', () => {
    const w = mountList()
    crud(w).vm.$emit('select-item', { id: 9 })
    expect(h.push).toHaveBeenCalledWith({ m: 'patch', r: 'view', o: { params: { id: 9 } } })
  })

  it('items-received stores ids only when the module setter exists', () => {
    const w = mountList()
    crud(w).vm.$emit('items-received', [{ id: 1 }])
    expect(h.pageMethods.patchSetListIds).toHaveBeenCalledWith([1])
    delete h.pageMethods.patchSetListIds
    expect(() => crud(mountList()).vm.$emit('items-received', [{ id: 1 }])).not.toThrow()
  })

  it.each([
    [{ systemName: 'declined patches' }, ['decline']],
    [{ systemName: 'other' }, []],
    [undefined, []],
  ])('bulk actions hide decline for search %j', (search, hidden) => {
    h.pageComputed.patchSelectedSearch = () => search
    const w = mountList()
    expect(w.findComponent({ name: 'BulkActions' }).props('hideActions')).toEqual(hidden)
  })

  it.each([[true], [false]])('selectable=%s is forwarded to the table', (selectable) => {
    const w = mountList({ selectable })
    expect(w.findComponent({ name: 'ListTable' }).props('selectable')).toBe(selectable)
  })

  it('page restores from store and falls back to 1 when no getter exists', () => {
    expect(crud(mountList()).props('page')).toBe(4)
    h.pageComputed = {}
    expect(crud(mountList()).props('page')).toBe(1)
  })
})

describe('patch list fetch fallback paths', () => {
  it('works without page getters/setters', async () => {
    h.pageComputed = {}
    h.pageMethods = {}
    const w = mountList()
    await w.vm.$.setupState.fetchData(10, 0)
    expect(h.searchPatch).toHaveBeenCalledWith({}, { t: [] }, 10, 0, undefined)
  })

  it('stores current page from offset', async () => {
    const w = mountList()
    await w.vm.$.setupState.fetchData(10, 30, 'x')
    expect(h.pageMethods.patchSetPageData).toHaveBeenCalledWith({ current: 4 })
  })
})

describe('patch list qualification route param', () => {
  const searches = [{ systemName: 'Open' }, { systemName: 'Declined Patches' }]
  it('selects matching saved search case-insensitively', () => {
    h.route.params = { qualification: 'declined patches' }
    h.pageComputed.patchSearches = () => searches
    mountList()
    expect(h.pageMethods.patchSelectSearch).toHaveBeenCalledWith(searches[1])
  })

  it.each([
    ['no match', { qualification: 'zzz' }, () => searches],
    ['no searches getter', { qualification: 'open' }, undefined],
    ['getter null', { qualification: 'open' }, () => null],
    ['no param', {}, () => searches],
  ])('does not select with %s', (_n, params, getter) => {
    h.route.params = params
    if (getter) h.pageComputed.patchSearches = getter
    mountList()
    expect(h.pageMethods.patchSelectSearch).not.toHaveBeenCalled()
  })
})
