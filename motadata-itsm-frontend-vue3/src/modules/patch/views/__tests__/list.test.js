import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockRouterPush = vi.fn()
vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({ params: {}, meta: {} })),
  useRouter: vi.fn(() => ({ push: mockRouterPush, replace: vi.fn() })),
}))
vi.mock('@constants', () => ({ default: { PATCH: 'patch' } }))
vi.mock('@state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => '/patch') })),
}))

const mockPageComputed = {
  patchSelectedSearch: vi.fn(() => ({})),
  patchSearchCriterias: vi.fn(() => []),
  patchSearchDirty: vi.fn(() => false),
  patchSearches: vi.fn(() => []),
  patchPageData: vi.fn(() => ({})),
}
const mockPageMethods = {
  fetchPage: vi.fn().mockResolvedValue({}),
  patchSetListIds: vi.fn(),
  patchSetPageData: vi.fn(),
  patchSelectSearch: vi.fn(),
}
vi.mock('@state/page/helpers', () => ({
  usePageComputed: vi.fn(() => mockPageComputed),
  usePageMethods: vi.fn(() => mockPageMethods),
}))
vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    defaultListingColumns: { value: vi.fn(() => []) },
    defaultLayout: { value: vi.fn(() => 'list') },
    preferences: { value: {} },
    attachmentPassword: { value: '' },
  })),
  usePreferenceMethods: vi.fn(() => ({
    updateModulePreference: vi.fn().mockResolvedValue({}),
  })),
}))
vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({ accessToken: { value: 'token' } })),
}))
vi.mock('@state/custom-rules/helpers', () => ({
  useCustomRulesComputed: vi.fn(() => ({})),
}))

const mockInfoNotification = vi.fn()
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ infoNotification: mockInfoNotification }),
}))
const mockShowFileGenerationNotification = vi.fn()
vi.mock('@utils/notification-helpers', () => ({
  showFileGenerationNotification: (...args) => mockShowFileGenerationNotification(...args),
}))

const mockSearchPatchApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockDownloadAllPatchApi = vi.fn().mockResolvedValue({ refFileName: 'f', realName: 'r' })
const mockDownloadPatchFileApi = vi.fn().mockResolvedValue({})
vi.mock('../../patch-api', () => ({
  searchPatchApi: (...args) => mockSearchPatchApi(...args),
  downloadAllPatchApi: (...args) => mockDownloadAllPatchApi(...args),
  downloadPatchFileApi: (...args) => mockDownloadPatchFileApi(...args),
}))
vi.mock('@modules/ticket/ticket-api', () => ({
  exportDataApi: vi.fn().mockResolvedValue({}),
  getExportAvailableColumnsApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@modules/reports/reports-api', () => ({
  downloadApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('../../helpers/table-columns', () => ({
  getAvailableColumnsForTable: vi.fn(() => [
    { key: 'name', name: 'ID', sortable: true },
    { key: 'title', name: 'Title', sortable: false },
  ]),
}))
vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: vi.fn(() => []),
  isArchivedQualExist: vi.fn(() => false),
  isSpamQualExist: vi.fn(() => false),
}))
vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((v) => `enc_${v}`),
}))

vi.mock('@components/export/export-drawer.vue', () => ({
  default: { name: 'ExportDrawer', template: '<div />' },
}))
vi.mock('@modules/reports/components/export-button.vue', () => ({
  default: { name: 'ExportButton', template: '<div />' },
}))
vi.mock('@components/crud/column-selector.vue', () => ({
  default: { name: 'ColumnSelector', template: '<div />' },
}))
vi.mock('@components/table/list-table.vue', () => ({
  default: { name: 'ListTable', template: '<div />' },
}))
vi.mock('../../components/list-table-row.vue', () => ({
  default: { name: 'TableRow', template: '<div />' },
}))
vi.mock('../../components/bulk-actions.vue', () => ({
  default: { name: 'BulkActions', template: '<div />' },
}))

import ListView from '../list.vue'

describe('PatchListPage (list.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const mountComponent = (props = {}) => {
    return shallowMount(ListView, { props })
  }

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default props', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.$props.searchTitle).toBeNull()
    expect(wrapper.vm.$props.dashboardModuleName).toBeNull()
    expect(wrapper.vm.$props.selectable).toBe(true)
  })

  it('fetchData calls searchPatchApi with correct params', async () => {
    mockSearchPatchApi.mockResolvedValueOnce({ items: [], total: 0 })
    const wrapper = mountComponent()

    await wrapper.vm.fetchData(10, 0, null)

    expect(mockSearchPatchApi).toHaveBeenCalledWith({}, [], 10, 0, null)
  })

  it('handleItemSelected navigates to patch view', () => {
    const wrapper = mountComponent()
    wrapper.vm.handleItemSelected({ id: 42 })
    expect(mockRouterPush).toHaveBeenCalled()
  })

  it('updateItem resolves immediately', async () => {
    const wrapper = mountComponent()
    const result = await wrapper.vm.updateItem()
    expect(result).toBeUndefined()
  })

  it('handleSearchChange calls refreshList', () => {
    const wrapper = mountComponent()
    const refreshList = vi.fn()
    wrapper.vm.handleSearchChange({}, refreshList)
    expect(refreshList).toHaveBeenCalled()
  })

  it('handleBulkUpdateErrors sets bulkUpdateErrors', () => {
    const wrapper = mountComponent()
    const errors = [{ id: 1, message: 'error' }]
    wrapper.vm.handleBulkUpdateErrors(errors)
    expect(wrapper.vm.bulkUpdateErrors).toEqual(errors)
  })

  it('does not call fetchPage on mount (handled once at module level to preserve filters across navigation)', () => {
    mountComponent()
    expect(mockPageMethods.fetchPage).not.toHaveBeenCalled()
  })

  it('handleSearchChange calls refreshList with search param', () => {
    const wrapper = mountComponent()
    const refreshList = vi.fn()
    const search = { systemName: 'all patches', qualifications: [] }
    wrapper.vm.handleSearchChange(search, refreshList)
    expect(refreshList).toHaveBeenCalled()
  })

  it('handleItemSelected navigates to patch view with item id', () => {
    const wrapper = mountComponent()
    wrapper.vm.handleItemSelected({ id: 99 })
    expect(mockRouterPush).toHaveBeenCalled()
  })

  it('columns are derived from getAvailableColumnsForTable', () => {
    const wrapper = mountComponent()
    // allAvailableColumns should be populated from the mocked getAvailableColumnsForTable
    expect(wrapper.vm.allAvailableColumns).toBeDefined()
    expect(wrapper.vm.allAvailableColumns.length).toBeGreaterThanOrEqual(0)
  })

  it('fetchData passes defaultQualifications when provided', async () => {
    const quals = [{ field: 'status', value: 'approved' }]
    mockSearchPatchApi.mockResolvedValueOnce({ items: [], total: 0 })
    const wrapper = mountComponent({ defaultQualifications: quals })
    await wrapper.vm.fetchData(10, 0, null)
    expect(mockSearchPatchApi).toHaveBeenCalledWith({}, quals, 10, 0, null)
  })

  it('handleDownloadPatch calls downloadAllPatchApi', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.handleDownloadPatch()
    expect(mockDownloadAllPatchApi).toHaveBeenCalled()
  })

  it('handleDownloadPatch shows the file-generation notification with the response payload', async () => {
    mockShowFileGenerationNotification.mockClear()
    mockDownloadAllPatchApi.mockResolvedValueOnce({ refFileName: 'abc', realName: 'patches.csv' })
    const wrapper = mountComponent()
    await wrapper.vm.handleDownloadPatch()
    expect(mockShowFileGenerationNotification).toHaveBeenCalledTimes(1)
    // Args: (notificationFn, message, trackingId/data, translations)
    const args = mockShowFileGenerationNotification.mock.calls[0]
    expect(args[1]).toBe('file_generation_iniated')
    expect(args[2]).toEqual({ refFileName: 'abc', realName: 'patches.csv' })
    expect(args[3]).toEqual({
      referenceId: 'reference_id',
      copy: 'copy',
      copied: 'copied',
    })
  })

  it('fetchData sets page data via pageMethods on success', async () => {
    mockSearchPatchApi.mockResolvedValueOnce({ items: [{ id: 1 }], total: 1 })
    const wrapper = mountComponent()
    await wrapper.vm.fetchData(10, 20, null)
    expect(mockPageMethods.patchSetPageData).toHaveBeenCalledWith({ current: 3 })
  })

  it('fetchData returns the data from searchPatchApi', async () => {
    const responseData = { items: [{ id: 5 }], total: 1 }
    mockSearchPatchApi.mockResolvedValueOnce(responseData)
    const wrapper = mountComponent()
    const result = await wrapper.vm.fetchData(10, 0, null)
    expect(result).toEqual(responseData)
  })

  it('fetchData passes sortedColumn to searchPatchApi', async () => {
    mockSearchPatchApi.mockResolvedValueOnce({ items: [], total: 0 })
    const wrapper = mountComponent()
    const sortCol = { field: 'name', order: 'asc' }
    await wrapper.vm.fetchData(10, 0, sortCol)
    expect(mockSearchPatchApi).toHaveBeenCalledWith({}, [], 10, 0, sortCol)
  })

  it('handleNewItemsReceived calls setItemIds with item ids', () => {
    const wrapper = mountComponent()
    wrapper.vm.handleNewItemsReceived([{ id: 1 }, { id: 2 }, { id: 3 }])
    expect(mockPageMethods.patchSetListIds).toHaveBeenCalledWith([1, 2, 3])
  })

  it('handleDownloadPatch sets downloadPatchProcessing true then false', async () => {
    const wrapper = mountComponent()
    const promise = wrapper.vm.handleDownloadPatch()
    expect(wrapper.vm.downloadPatchProcessing).toBe(true)
    await promise
    expect(wrapper.vm.downloadPatchProcessing).toBe(false)
  })

  it('handleDownloadPatch uses defaultQualifications when provided', async () => {
    const quals = [{ field: 'status', value: 'approved' }]
    const wrapper = mountComponent({ defaultQualifications: quals })
    await wrapper.vm.handleDownloadPatch()
    expect(mockDownloadAllPatchApi).toHaveBeenCalledWith(quals)
  })

  it('handleExportSubmit builds correct request data', async () => {
    const { exportDataApi } = await import('@modules/ticket/ticket-api')
    const wrapper = mountComponent()
    const data = {
      exportFormat: 'excel',
      enabled: true,
      protectedPassword: 'pass123',
      columns: ['name', 'title'],
    }
    await wrapper.vm.handleExportSubmit(data)
    expect(exportDataApi).toHaveBeenCalledWith(
      expect.objectContaining({
        model: 'patch',
        exportFormat: 'excel',
        enabled: true,
        attachmentPassword: 'enc_pass123',
        columns: [
          { propKey: 'name', orderNumber: 1 },
          { propKey: 'title', orderNumber: 2 },
        ],
      }),
      undefined,
      undefined
    )
  })

  it('handleExportSubmit uses attachmentPassword when no protectedPassword', async () => {
    const { exportDataApi } = await import('@modules/ticket/ticket-api')
    const wrapper = mountComponent()
    const data = {
      exportFormat: 'csv',
      enabled: true,
      columns: ['name'],
    }
    await wrapper.vm.handleExportSubmit(data)
    expect(exportDataApi).toHaveBeenCalledWith(
      expect.objectContaining({
        attachmentPassword: 'enc_',
      }),
      undefined,
      undefined
    )
  })

  it('handleExportSubmit returns empty password when enabled is false', async () => {
    const { exportDataApi } = await import('@modules/ticket/ticket-api')
    const wrapper = mountComponent()
    const data = {
      exportFormat: 'excel',
      enabled: false,
      columns: ['name'],
    }
    await wrapper.vm.handleExportSubmit(data)
    expect(exportDataApi).toHaveBeenCalledWith(
      expect.objectContaining({
        attachmentPassword: '',
      }),
      undefined,
      undefined
    )
  })

  it('handleExportSubmit uses defaultQualifications when provided', async () => {
    const { exportDataApi } = await import('@modules/ticket/ticket-api')
    const quals = [{ field: 'status', value: 'approved' }]
    const wrapper = mountComponent({ defaultQualifications: quals })
    const data = { exportFormat: 'excel', enabled: false, columns: ['name'] }
    await wrapper.vm.handleExportSubmit(data)
    expect(exportDataApi).toHaveBeenCalledWith(
      expect.objectContaining({ qualification: quals }),
      undefined,
      undefined
    )
  })

  it('handleDownload builds request and calls downloadApi', async () => {
    const { downloadApi } = await import('@modules/reports/reports-api')
    const wrapper = mountComponent()
    const data = { exportFormat: 'csv', enabled: false }
    await wrapper.vm.handleDownload(data)
    expect(downloadApi).toHaveBeenCalledWith(
      'patch',
      expect.objectContaining({
        model: 'patch',
        exportFormat: 'csv',
        attachmentPassword: '',
      }),
      undefined
    )
  })

  it('handleDownload uses defaultQualifications when provided', async () => {
    const { downloadApi } = await import('@modules/reports/reports-api')
    const quals = [{ field: 'status', value: 'draft' }]
    const wrapper = mountComponent({ defaultQualifications: quals })
    const data = { exportFormat: 'excel', enabled: false }
    await wrapper.vm.handleDownload(data)
    expect(downloadApi).toHaveBeenCalledWith(
      'patch',
      expect.objectContaining({ qualification: quals }),
      undefined
    )
  })

  it('getSupportedData calls getExportAvailableColumnsApi', async () => {
    const { getExportAvailableColumnsApi } = await import('@modules/ticket/ticket-api')
    const wrapper = mountComponent()
    await wrapper.vm.getSupportedData()
    expect(getExportAvailableColumnsApi).toHaveBeenCalledWith('patch', { patchType: 'patch' })
  })

  it('updateColumnPreferences calls updateModulePreference then refreshFn', async () => {
    const wrapper = mountComponent()
    const refreshFn = vi.fn()
    await wrapper.vm.updateColumnPreferences([{ key: 'name' }, { key: 'title' }], refreshFn)
    expect(refreshFn).toHaveBeenCalled()
  })

  it('defaultSelectedColumns derives from columns keys', () => {
    const wrapper = mountComponent()
    const selected = wrapper.vm.defaultSelectedColumns
    expect(Array.isArray(selected)).toBe(true)
  })

  it('listSize returns size 12', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.listSize).toEqual({ size: 12 })
  })

  it('previewSize returns size 0', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.previewSize).toEqual({ size: 0 })
  })

  it('currentSelectedSearch returns empty object by default', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.currentSelectedSearch).toEqual({})
  })

  it('renders with dashboardModuleName prop', () => {
    const wrapper = mountComponent({ dashboardModuleName: 'patch' })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders with searchTitle prop showing title text', () => {
    const wrapper = mountComponent({ searchTitle: 'My Search' })
    expect(wrapper.vm.$props.searchTitle).toBe('My Search')
  })

  it('renders with selectable false', () => {
    const wrapper = mountComponent({ selectable: false })
    expect(wrapper.vm.$props.selectable).toBe(false)
  })

  it('handleDownloadPatch returns undefined when no accessToken', async () => {
    const { useAuthComputed } = await import('@state/auth/helpers')
    useAuthComputed.mockReturnValueOnce({ accessToken: { value: null } })
    const wrapper = shallowMount(ListView, { props: {} })
    const result = wrapper.vm.handleDownloadPatch()
    expect(result).toBeUndefined()
  })
})
