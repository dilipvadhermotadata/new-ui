import { describe, it, expect, vi, beforeEach } from 'vitest'
vi.mock('@/composables/usePersistedSearch', () => ({
  usePersistedSearch: vi.fn(() => ({ type: 'FlatQualificationRest', quals: [] })),
}))
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockReplace = vi.fn()
const mockPush = vi.fn()
const mockBack = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({
    replace: mockReplace,
    push: mockPush,
    back: mockBack,
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))

vi.mock('@data/qualification', () => ({
  transformBinaryQualForServer: vi.fn(),
  buildRelationalQualificationStructure: vi.fn(),
  buildFlatQualificationStructure: vi.fn(() => ({ type: 'FlatQualificationRest', quals: [] })),
}))
vi.mock('@state/page/helpers', () => ({
  usePageComputed: () => ({ defaultQualifications: null }),
  usePageMethods: () => ({}),
}))
const fetchConfigsMock = vi.fn().mockResolvedValue(undefined)
vi.mock('@state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () =>
    new Proxy({}, { get: (t, p) => (typeof p === 'symbol' ? undefined : { value: true }) }),
  useSupportPortalConfigMethods: () => ({ fetchConfigs: fetchConfigsMock }),
}))
vi.mock('../../support-portal-api', () => ({
  getMyRequestsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))
vi.mock('@state/status/helpers', () => ({
  useStatusComputed: () => ({
    requestStatus: {
      value: [
        { systemName: 'Open', key: 1 },
        { systemName: 'Resolved', key: 2 },
        { systemName: 'Closed', key: 3 },
      ],
    },
  }),
}))
vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    loggedIn: { value: true },
    user: { value: { id: 1, name: 'Test' } },
  }),
}))
vi.mock('@modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: vi.fn(() => []),
}))
vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    userPreferences: { value: {} },
    defaultListingColumnsForSupportPortal: { value: () => [] },
    attachmentPassword: { value: '' },
  }),
  usePreferenceMethods: () => ({
    updateModulePreference: vi.fn().mockResolvedValue(),
  }),
}))
vi.mock('@components/crud/column-selector.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('../../helpers/request-table-columns', () => ({
  getAvailableColumnsForTable: vi.fn(() => []),
}))
vi.mock('@data/form', () => ({
  flattenFields: vi.fn(() => []),
}))
vi.mock('@state/form/helpers', () => ({
  useFormComputed: () => ({
    requestForm: { value: { fields: [] } },
  }),
  useFormMethods: () => ({}),
}))
vi.mock('@components/export/export-drawer.vue', () => ({
  default: { template: '<div><slot /><slot name="trigger" :open="() => {}" /></div>' },
}))
vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((p) => p),
}))
vi.mock('@modules/ticket/ticket-api', () => ({
  exportDataApi: vi.fn().mockResolvedValue({}),
  getExportAvailableColumnsApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@composables/useConstants', () => ({
  useConstants: () => ({
    REQUEST: 'request',
    CHANGE: 'change',
    ASSET: 'asset',
    CMDB: 'cmdb',
    SERVICE_CATALOG: 'service_catalog',
    APPROVAL: 'approval',
    TASK: 'task',
    PROJECT: 'project',
  }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@composables/useModules', () => ({
  useModules: () => ({}),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n, o) => ({ name: `${m}.${n}`, ...o })),
    getRoute: vi.fn((n) => ({ name: n })),
  }),
}))

import MyRequests from '../../views/my-requests.vue'
import { flattenFields } from '@data/form'
import { exportDataApi, getExportAvailableColumnsApi } from '@modules/ticket/ticket-api'
import { getEncryptedPassword } from '@utils/password'
import {
  transformBinaryQualForServer,
  buildRelationalQualificationStructure,
} from '@data/qualification'
import { getMyRequestsApi } from '../../support-portal-api'
import { usePersistedSearch } from '@/composables/usePersistedSearch'

describe('MyRequests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(usePersistedSearch).mockReturnValue({ type: 'FlatQualificationRest', quals: [] })
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  const mountComponent = (options = {}) => {
    return shallowMount(MyRequests, {
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoCrudContainer: {
            template:
              '<div><slot /><slot name="add-controls" :refreshList="() => {}" :items="[]" /><slot name="form" /><slot name="list-items" v-bind="{items: [], update: () => {}, activateItem: () => {}}" /></div>',
            props: ['fetchFn', 'asTable', 'columns'],
          },
          FlotoPageHeader: {
            template:
              '<div><slot /><slot name="title" /><slot name="title-append" /><slot name="after-title" /></div>',
          },
          FlotoScrollDropdown: { template: '<div><slot /><slot name="trigger" /></div>' },
          FlotoFixedView: { template: '<div><slot /></div>' },
          FlotoScrollView: { template: '<div><slot /></div>' },
          FlotoSearchBar: { name: 'FlotoSearchBar', template: '<div />' },
          FlotoLink: { template: '<a><slot /></a>', props: ['to'] },
          RequestListTable: { template: '<div />' },
          RequestTableRow: { template: '<div />' },
          ExportDrawer: { template: '<div><slot /><slot name="trigger" :open="() => {}" /></div>' },
          ColumnSelector: { template: '<div />' },
          MButton: { template: '<button><slot /></button>' },
          MRow: { template: '<div><slot /></div>', props: ['gutter'] },
          MCol: { template: '<div><slot /></div>', props: ['sm', 'size'] },
          MIcon: { template: '<i />', props: ['name', 'size'] },
          MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
        },
      },
      ...options,
    })
  }

  it('renders component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(MyRequests.name || MyRequests.__name).toBe('MyRequests')
  })

  it('renders page header with request title', () => {
    const wrapper = mountComponent()
    expect(wrapper.text()).toContain('request')
  })

  describe('getMyRequests', () => {
    it('sends an empty flat qualification when nothing is searched', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.getMyRequests(10, 0)
      expect(getMyRequestsApi).toHaveBeenCalledWith(
        { type: 'FlatQualificationRest', quals: [] },
        10,
        0
      )
    })

    it('returns a promise', async () => {
      const wrapper = mountComponent()
      const result = wrapper.vm.getMyRequests(10, 0)
      expect(result).toBeInstanceOf(Promise)
      await result
    })

    it('merges search criteria quals when searchCriteria is set', async () => {
      const wrapper = mountComponent()
      wrapper.vm.searchCriteria = { quals: [{ field: 'test' }], type: 'FlatQualificationRest' }
      const result = await wrapper.vm.getMyRequests(10, 0)
      // Should resolve without error since the mock returns { items: [], total: 0 }
      expect(result).toBeDefined()
    })
  })

  describe('handleViewDetail', () => {
    it('navigates to support-portal.view-request route', () => {
      const wrapper = mountComponent()
      wrapper.vm.handleViewDetail({ id: 42 })
      expect(mockPush).toHaveBeenCalledWith({
        name: 'support-portal.view-request',
        params: { id: 42 },
      })
    })

    it('passes the correct id from item', () => {
      const wrapper = mountComponent()
      wrapper.vm.handleViewDetail({ id: 100, name: 'Test' })
      expect(mockPush).toHaveBeenCalledWith(expect.objectContaining({ params: { id: 100 } }))
    })
  })

  describe('handleExportSubmit', () => {
    it('calls exportDataApi with formatted request data', async () => {
      const wrapper = mountComponent()
      const data = {
        exportFormat: 'csv',
        enabled: false,
        protectedPassword: '',
        columns: ['subject', 'statusId'],
      }
      await wrapper.vm.handleExportSubmit(data)
      expect(exportDataApi).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'request',
          exportFormat: 'csv',
          enabled: false,
          columns: [
            { propKey: 'subject', orderNumber: 1 },
            { propKey: 'statusId', orderNumber: 2 },
          ],
        })
      )
    })

    it('includes encrypted password when enabled with protectedPassword', async () => {
      const wrapper = mountComponent()
      const data = {
        exportFormat: 'csv',
        enabled: true,
        protectedPassword: 'secret',
        columns: ['subject'],
      }
      await wrapper.vm.handleExportSubmit(data)
      expect(getEncryptedPassword).toHaveBeenCalledWith('secret')
      expect(exportDataApi).toHaveBeenCalledWith(
        expect.objectContaining({
          attachmentPassword: 'secret',
        })
      )
    })

    it('uses empty attachmentPassword when not enabled', async () => {
      const wrapper = mountComponent()
      const data = {
        exportFormat: 'xlsx',
        enabled: false,
        protectedPassword: '',
        columns: ['subject'],
      }
      await wrapper.vm.handleExportSubmit(data)
      expect(exportDataApi).toHaveBeenCalledWith(
        expect.objectContaining({
          attachmentPassword: '',
        })
      )
    })
  })

  describe('getSupportedData', () => {
    it('calls getExportAvailableColumnsApi with REQUEST module', async () => {
      const wrapper = mountComponent()
      await wrapper.vm.getSupportedData()
      expect(getExportAvailableColumnsApi).toHaveBeenCalledWith('request', {})
    })
  })

  describe('buildSearchQualification', () => {
    it('returns empty array for all_requests', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedSearch = 'all_requests'
      const result = wrapper.vm.buildSearchQualification()
      expect(result).toEqual([])
    })

    it('returns empty array for default (all_request)', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedSearch = 'all_request'
      const result = wrapper.vm.buildSearchQualification()
      expect(result).toEqual([])
    })

    it('calls transformBinaryQualForServer for all_open_inprogress', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedSearch = 'all_open_inprogress'
      wrapper.vm.buildSearchQualification()
      expect(transformBinaryQualForServer).toHaveBeenCalled()
      expect(buildRelationalQualificationStructure).toHaveBeenCalled()
    })

    it('calls buildRelationalQualificationStructure for all_pending', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedSearch = 'all_pending'
      wrapper.vm.buildSearchQualification()
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'statusId',
        'in',
        'pending',
        'variable',
        'db'
      )
    })

    it('calls buildRelationalQualificationStructure for all_resolved_closed', () => {
      const wrapper = mountComponent()
      wrapper.vm.selectedSearch = 'all_resolved_closed'
      wrapper.vm.buildSearchQualification()
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'statusId',
        'in',
        [2, 3],
        'long',
        'db'
      )
    })
  })

  describe('handleKeyDown', () => {
    it('does not trigger click for non-space key', () => {
      const wrapper = mountComponent()
      const event = new KeyboardEvent('keydown', { key: 'Enter' })
      wrapper.vm.handleKeyDown(event)
      // Should return early without error
    })

    it('triggers click for space key', () => {
      const wrapper = mountComponent()
      const mockClick = vi.fn()
      wrapper.vm.trigger = { click: mockClick }
      const event = new KeyboardEvent('keydown', { key: ' ' })
      wrapper.vm.handleKeyDown(event)
      expect(mockClick).toHaveBeenCalled()
    })
  })

  describe('defaultSelectedColumns computed', () => {
    it('returns keys of current columns', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.defaultSelectedColumns).toEqual([])
    })
  })

  describe('getExcludedSearchParams computed', () => {
    it('always includes requesterId', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.getExcludedSearchParams).toContain('requesterId')
    })
  })

  describe('handleRefresh', () => {
    it('refetches portal config before refreshing the list', async () => {
      const wrapper = mountComponent()
      const refreshFn = vi.fn()
      fetchConfigsMock.mockClear()
      await wrapper.vm.handleRefresh(refreshFn)
      expect(fetchConfigsMock).toHaveBeenCalled()
      expect(refreshFn).toHaveBeenCalled()
    })

    it('still refreshes the list when the config fetch fails', async () => {
      const wrapper = mountComponent()
      const refreshFn = vi.fn()
      fetchConfigsMock.mockRejectedValueOnce(new Error('offline'))
      await wrapper.vm.handleRefresh(refreshFn)
      expect(refreshFn).toHaveBeenCalled()
    })
  })

  describe('updateColumnPreferences', () => {
    it('calls updateModulePreference and then refreshFn', async () => {
      const wrapper = mountComponent()
      const mockRefreshFn = vi.fn()
      const columns = [{ key: 'name' }, { key: 'status' }]
      await wrapper.vm.updateColumnPreferences(columns, mockRefreshFn)
      await vi.dynamicImportSettled()
      expect(mockRefreshFn).toHaveBeenCalled()
    })
  })

  describe('getAvailableAttachmentPassword', () => {
    it('returns encrypted protectedPassword when provided and enabled', () => {
      const wrapper = mountComponent()
      const result = wrapper.vm.getAvailableAttachmentPassword({
        protectedPassword: 'mypass',
        enabled: true,
      })
      expect(getEncryptedPassword).toHaveBeenCalledWith('mypass')
      expect(result).toBe('mypass')
    })

    it('returns empty string when not enabled', () => {
      const wrapper = mountComponent()
      const result = wrapper.vm.getAvailableAttachmentPassword({
        protectedPassword: 'mypass',
        enabled: false,
      })
      expect(result).toBe('')
    })

    it('falls back to attachmentPassword preference when no protectedPassword', () => {
      const wrapper = mountComponent()
      const result = wrapper.vm.getAvailableAttachmentPassword({
        protectedPassword: '',
        enabled: true,
      })
      expect(getEncryptedPassword).toHaveBeenCalledWith('')
      expect(result).toBe('')
    })
  })

  describe('handleExportSubmit with searchCriteria set', () => {
    it('merges searchCriteria quals with search qualifications', async () => {
      const wrapper = mountComponent()
      wrapper.vm.searchCriteria = { quals: [{ field: 'existing' }], type: 'FlatQualificationRest' }
      const data = {
        exportFormat: 'csv',
        enabled: false,
        protectedPassword: '',
        columns: ['subject'],
      }
      await wrapper.vm.handleExportSubmit(data)
      expect(exportDataApi).toHaveBeenCalledWith(
        expect.objectContaining({
          qualification: expect.objectContaining({
            type: 'FlatQualificationRest',
            quals: expect.arrayContaining([{ field: 'existing' }]),
          }),
        })
      )
    })
  })

  describe('handleKeyDown - trigger is null', () => {
    it('does not throw when trigger ref is null', () => {
      const wrapper = mountComponent()
      wrapper.vm.trigger = null
      const event = new KeyboardEvent('keydown', { key: ' ' })
      expect(() => wrapper.vm.handleKeyDown(event)).not.toThrow()
    })
  })

  describe('getAccessViolatedColumns', () => {
    it('always returns an array', () => {
      const wrapper = mountComponent()
      expect(Array.isArray(wrapper.vm.getAccessViolatedColumns)).toBe(true)
    })
  })

  describe('changeOrderedColumns', () => {
    it('sets orderedColumns and columns from preferences', () => {
      const wrapper = mountComponent()
      wrapper.vm.changeOrderedColumns()
      expect(wrapper.vm.orderedColumns).toBeDefined()
      expect(wrapper.vm.columns).toBeDefined()
    })
  })

  describe('prepareAvailableColumns', () => {
    it('sets allAvailableColumns', () => {
      const wrapper = mountComponent()
      wrapper.vm.prepareAvailableColumns()
      expect(wrapper.vm.allAvailableColumns).toBeDefined()
    })
  })

  describe('computed properties', () => {
    it('openStatusId returns Open status key', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.openStatusId).toBe(1)
    })

    it('resolvedStatusId returns Resolved status key', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.resolvedStatusId).toBe(2)
    })

    it('closedStatusId returns Closed status key', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.closedStatusId).toBe(3)
    })
  })

  describe('custom field columns', () => {
    // The portal filter output is re-flattened before it becomes columns, so the second
    // call is what the field-type filter actually produced.
    it('offers url and currency custom fields as columns', () => {
      flattenFields.mockReturnValueOnce([
        { type: 'url', paramName: 'portal', useOnPortal: true },
        { type: 'currency', paramName: 'budget', useOnPortal: true },
        { type: 'richtextarea', paramName: 'notes', useOnPortal: true },
      ])
      mountComponent()
      expect(flattenFields).toHaveBeenNthCalledWith(2, [
        { type: 'url', paramName: 'portal', useOnPortal: true },
        { type: 'currency', paramName: 'budget', useOnPortal: true },
      ])
    })
  })

  describe('search persistence', () => {
    const restored = { type: 'FlatQualificationRest', quals: [{ field: 'subject' }] }

    it('reads the saved search under its own support-portal key', () => {
      mountComponent()
      expect(usePersistedSearch).toHaveBeenCalledWith('request', { key: 'support_portal_request' })
    })

    // The FlotoCrudContainer stub never calls fetch-fn, so the fetch is invoked directly.
    it('fetches requests with the restored search', async () => {
      vi.mocked(usePersistedSearch).mockReturnValue(restored)
      const wrapper = mountComponent()
      await wrapper.vm.getMyRequests(10, 0)
      // The default `all_request` selector adds no quals of its own.
      expect(getMyRequestsApi).toHaveBeenCalledWith(restored, 10, 0)
    })

    it('asks the search bar to persist under the same key', () => {
      const bar = mountComponent().findComponent({ name: 'FlotoSearchBar' })
      expect(bar.attributes('persist-criteria')).toBe('true')
      expect(bar.attributes('persist-key')).toBe('support_portal_request')
    })
  })
})
