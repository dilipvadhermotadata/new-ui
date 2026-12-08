import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

const mockGetPreferenceApi = vi.fn().mockResolvedValue({})
const mockGetTenantPreferenceApi = vi.fn().mockResolvedValue({})
const mockUpdatePreferenceApi = vi.fn().mockResolvedValue({})
const mockUpdateTenantPreferenceApi = vi.fn().mockResolvedValue({})
const mockUpdateAdminTourGuideApi = vi.fn().mockResolvedValue({})

vi.mock('../api.js', () => ({
  getPreferenceApi: (...args) => mockGetPreferenceApi(...args),
  getTenantPreferenceApi: (...args) => mockGetTenantPreferenceApi(...args),
  updatePreferenceApi: (...args) => mockUpdatePreferenceApi(...args),
  updateTenantPreferenceApi: (...args) => mockUpdateTenantPreferenceApi(...args),
  updateAdminTourGuideApi: (...args) => mockUpdateAdminTourGuideApi(...args),
}))

import { isLoggedIn } from '@utils/auth'
import { usePreferenceStore } from '../preferenceStore.js'

describe('usePreferenceStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    window.localStorage.clear()
    isLoggedIn.mockReturnValue(true)
    mockGetPreferenceApi.mockResolvedValue({})
    mockGetTenantPreferenceApi.mockResolvedValue({})
    mockUpdatePreferenceApi.mockResolvedValue({})
    mockUpdateTenantPreferenceApi.mockResolvedValue({})
    const pinia = createPinia()
    setActivePinia(pinia)
    store = usePreferenceStore()
  })

  describe('initial state', () => {
    it('has preference object with default shape', () => {
      expect(store.preference).toBeDefined()
      expect(store.preference.loading).toBe(false)
      expect(store.preference.modulePreferences).toEqual({})
      expect(store.preference.tenantPreferences).toEqual({})
      expect(store.preference.myAllowedModules).toEqual([])
    })

    it('has appliedTheme defined', () => {
      expect(['black', 'white']).toContain(store.appliedTheme)
    })
  })

  describe('getters', () => {
    it('loading returns false by default', () => {
      expect(store.loading).toBe(false)
    })

    it('preferences returns the preference object', () => {
      expect(store.preferences).toBeDefined()
      expect(typeof store.preferences).toBe('object')
    })

    it('myAllowedModules returns empty array by default', () => {
      expect(store.myAllowedModules).toEqual([])
    })

    it('myAllowedModules returns set values', () => {
      store.$patch({
        preference: { ...store.preference, myAllowedModules: ['request', 'problem'] },
      })
      expect(store.myAllowedModules).toEqual(['request', 'problem'])
    })

    it('defaultLayout returns "list" when no modulePreferences set', () => {
      expect(store.defaultLayout('request')).toBe('list')
    })

    it('defaultLayout returns stored value', () => {
      store.$patch({
        preference: {
          ...store.preference,
          modulePreferences: { request: { defaultLayout: 'kanban' } },
        },
      })
      expect(store.defaultLayout('request')).toBe('kanban')
    })

    it('pageSize returns 20 by default when no moduleName', () => {
      expect(store.pageSize()).toBe(20)
    })

    it('pageSize returns module-specific page size', () => {
      store.$patch({
        preference: {
          ...store.preference,
          modulePreferences: { request: { pageSize: 50 } },
        },
      })
      expect(store.pageSize('request')).toBe(50)
    })

    it('pageSize falls back to global pageSize when module has none', () => {
      store.$patch({
        preference: {
          ...store.preference,
          pageSize: 30,
          modulePreferences: { request: {} },
        },
      })
      expect(store.pageSize('request')).toBe(30)
    })

    it('defaultSearchId returns null by default', () => {
      expect(store.defaultSearchId('request')).toBeNull()
    })

    it('defaultListingColumns returns empty array by default', () => {
      expect(store.defaultListingColumns('request')).toEqual([])
    })

    it('defaultKanbanStatusColumns returns empty array by default', () => {
      expect(store.defaultKanbanStatusColumns('request')).toEqual([])
    })

    it('tenantPrefrences returns empty object by default', () => {
      expect(store.tenantPrefrences).toEqual({})
    })

    it('getSingleTenantPrefrence returns null for missing key', () => {
      expect(store.getSingleTenantPrefrence('maxFileSize')).toBeNull()
    })

    it('getSingleTenantPrefrence returns value for existing key', () => {
      store.$patch({
        preference: {
          ...store.preference,
          tenantPreferences: { maxFileSize: { value: 10 } },
        },
      })
      expect(store.getSingleTenantPrefrence('maxFileSize')).toBe(10)
    })

    it('maxAllowedFileSize returns undefined when not set', () => {
      expect(store.maxAllowedFileSize).toBeUndefined()
    })

    it('maxAllowedFileSize returns value when set', () => {
      store.$patch({
        preference: {
          ...store.preference,
          tenantPreferences: { maxFileSize: { value: 25 } },
        },
      })
      expect(store.maxAllowedFileSize).toBe(25)
    })

    it('shortcutEnabled returns false by default', () => {
      expect(store.shortcutEnabled).toBe(false)
    })

    it('chatEnabled returns false by default', () => {
      expect(store.chatEnabled).toBe(false)
    })

    it('theme returns "auto" by default', () => {
      expect(store.theme).toBe('auto')
    })

    it('isSetupCompleted returns false by default', () => {
      expect(store.isSetupCompleted).toBe(false)
    })

    it('attachmentPassword returns empty string by default', () => {
      expect(store.attachmentPassword).toBe('')
    })

    it('allowConversationSaveInDraft returns false by default', () => {
      expect(store.allowConversationSaveInDraft).toBe(false)
    })

    it('favouriteItems returns empty array for module', () => {
      expect(store.favouriteItems('request')).toEqual([])
    })

    it('favouriteItems returns stored values', () => {
      store.$patch({
        preference: {
          ...store.preference,
          modulePreferences: { request: { favouriteItems: [1, 2, 3] } },
        },
      })
      expect(store.favouriteItems('request')).toEqual([1, 2, 3])
    })

    it('autoRefreshIntervalTime returns 0 by default', () => {
      expect(store.autoRefreshIntervalTime('request')).toBe(0)
    })

    it('autoRefreshIntervalTime returns stored value for module', () => {
      store.$patch({
        preference: {
          ...store.preference,
          modulePreferences: { request: { autoRefreshIntervalTime: 30 } },
        },
      })
      expect(store.autoRefreshIntervalTime('request')).toBe(30)
    })

    it('defaultListingColumnsForSupportPortal returns empty array by default', () => {
      expect(store.defaultListingColumnsForSupportPortal('request')).toEqual([])
    })

    it('defaultListingColumnsForSupportPortal returns stored columns', () => {
      store.$patch({
        preference: {
          ...store.preference,
          modulePreferences: {
            request: { columnsForSupportPortal: ['col1', 'col2'] },
          },
        },
      })
      expect(store.defaultListingColumnsForSupportPortal('request')).toEqual(['col1', 'col2'])
    })

    it('defaultKanbanStatusColumns returns stored columns', () => {
      store.$patch({
        preference: {
          ...store.preference,
          modulePreferences: {
            request: { kanbanStatusColumns: ['open', 'closed'] },
          },
        },
      })
      expect(store.defaultKanbanStatusColumns('request')).toEqual(['open', 'closed'])
    })

    it('defaultListingColumns returns stored columns', () => {
      store.$patch({
        preference: {
          ...store.preference,
          modulePreferences: {
            request: { columns: ['name', 'status', 'priority'] },
          },
        },
      })
      expect(store.defaultListingColumns('request')).toEqual(['name', 'status', 'priority'])
    })

    it('shortcutEnabled returns true when set', () => {
      store.$patch({
        preference: { ...store.preference, shortcutEnabled: true },
      })
      expect(store.shortcutEnabled).toBe(true)
    })

    it('webNotificationPrefs returns empty object by default', () => {
      expect(store.webNotificationPrefs).toEqual({})
    })

    it('webNotificationPrefs returns stored value', () => {
      store.$patch({
        preference: {
          ...store.preference,
          webNotificationPrefs: { request: true, problem: false },
        },
      })
      expect(store.webNotificationPrefs).toEqual({ request: true, problem: false })
    })

    it('showUiNotification returns false by default', () => {
      expect(store.showUiNotification).toBe(false)
    })

    it('showUiNotification returns true when set', () => {
      store.$patch({
        preference: { ...store.preference, showUiNotification: true },
      })
      expect(store.showUiNotification).toBe(true)
    })

    it('rawTheme returns "auto" by default', () => {
      expect(store.rawTheme).toBe('auto')
    })

    it('rawTheme returns stored theme value', () => {
      store.$patch({
        preference: { ...store.preference, theme: 'black' },
      })
      expect(store.rawTheme).toBe('black')
    })

    it('dashboardPreferenceForUser returns empty object by default', () => {
      expect(store.dashboardPreferenceForUser).toEqual({})
    })

    it('dashboardPreferenceForUser returns stored value', () => {
      const dashPref = { layout: 'grid', widgets: ['chart1'] }
      store.$patch({
        preference: { ...store.preference, dashboardPreferenceForUser: dashPref },
      })
      expect(store.dashboardPreferenceForUser).toEqual(dashPref)
    })

    it('fileExtensionsNames returns empty string by default', () => {
      expect(store.fileExtensionsNames).toBe('')
    })

    it('fileExtensionsNames returns stored value', () => {
      store.$patch({
        preference: {
          ...store.preference,
          tenantPreferences: { fileExtensionNames: { value: '.pdf,.doc,.xlsx' } },
        },
      })
      expect(store.fileExtensionsNames).toBe('.pdf,.doc,.xlsx')
    })

    it('fileExtensionMode returns empty string by default', () => {
      expect(store.fileExtensionMode).toBe('')
    })

    it('fileExtensionMode returns stored value', () => {
      store.$patch({
        preference: {
          ...store.preference,
          tenantPreferences: { fileExtensionAccessMode: { value: 'whitelist' } },
        },
      })
      expect(store.fileExtensionMode).toBe('whitelist')
    })

    it('mimeTypeNames returns empty string by default', () => {
      expect(store.mimeTypeNames).toBe('')
    })

    it('mimeTypeNames returns stored value', () => {
      store.$patch({
        preference: {
          ...store.preference,
          tenantPreferences: { mimeTypeNames: { value: 'application/pdf,image/png' } },
        },
      })
      expect(store.mimeTypeNames).toBe('application/pdf,image/png')
    })

    it('mimeTypeAccessMode returns empty string by default', () => {
      expect(store.mimeTypeAccessMode).toBe('')
    })

    it('mimeTypeAccessMode returns stored value', () => {
      store.$patch({
        preference: {
          ...store.preference,
          tenantPreferences: { mimeTypeAccessMode: { value: 'blacklist' } },
        },
      })
      expect(store.mimeTypeAccessMode).toBe('blacklist')
    })

    it('attachmentPassword returns stored value', () => {
      store.$patch({
        preference: { ...store.preference, attachmentPassword: 'secret123' },
      })
      expect(store.attachmentPassword).toBe('secret123')
    })

    it('allowConversationSaveInDraft returns true when set', () => {
      store.$patch({
        preference: {
          ...store.preference,
          tenantPreferences: { saveRepliesConversationInDraft: { value: true } },
        },
      })
      expect(store.allowConversationSaveInDraft).toBe(true)
    })

    it('allowUserToSelectFromEmail returns false by default', () => {
      expect(store.allowUserToSelectFromEmail).toBe(false)
    })

    it('allowUserToSelectFromEmail returns true when set', () => {
      store.$patch({
        preference: {
          ...store.preference,
          tenantPreferences: { allowUserToSelectFromEmail: { value: true } },
        },
      })
      expect(store.allowUserToSelectFromEmail).toBe(true)
    })

    it('allowUserToReopenClosedTasks returns false by default', () => {
      expect(store.allowUserToReopenClosedTasks).toBe(false)
    })

    it('allowUserToReopenClosedTasks returns true when set', () => {
      store.$patch({
        preference: {
          ...store.preference,
          tenantPreferences: { allowUserToReopenClosedTasks: { value: true } },
        },
      })
      expect(store.allowUserToReopenClosedTasks).toBe(true)
    })

    it('allowUserToDeleteTasks returns false by default', () => {
      expect(store.allowUserToDeleteTasks).toBe(false)
    })

    it('allowUserToDeleteTasks returns true when set', () => {
      store.$patch({
        preference: {
          ...store.preference,
          tenantPreferences: { allowUserToDeleteTasks: { value: true } },
        },
      })
      expect(store.allowUserToDeleteTasks).toBe(true)
    })

    it('enabledGdprCompliance returns false by default', () => {
      expect(store.enabledGdprCompliance).toBe(false)
    })

    it('enabledGdprCompliance returns true when set', () => {
      store.$patch({
        preference: {
          ...store.preference,
          tenantPreferences: { gdprCompliance: { value: true } },
        },
      })
      expect(store.enabledGdprCompliance).toBe(true)
    })

    it('thresholdLeaveBalance returns undefined when not set', () => {
      expect(store.thresholdLeaveBalance).toBeUndefined()
    })

    it('thresholdLeaveBalance returns stored value', () => {
      store.$patch({
        preference: {
          ...store.preference,
          tenantPreferences: { thresholdLeaveBalance: { value: 5 } },
        },
      })
      expect(store.thresholdLeaveBalance).toBe(5)
    })

    it('chatEnabled returns true when supportChat is true', () => {
      store.$patch({
        preference: { ...store.preference, supportChat: true },
      })
      expect(store.chatEnabled).toBe(true)
    })

    it('isSetupCompleted returns true when set', () => {
      store.$patch({
        preference: { ...store.preference, isSetupCompleted: true },
      })
      expect(store.isSetupCompleted).toBe(true)
    })

    it('defaultSearchId returns stored value', () => {
      store.$patch({
        preference: {
          ...store.preference,
          modulePreferences: { request: { defaultSearchId: 42 } },
        },
      })
      expect(store.defaultSearchId('request')).toBe(42)
    })

    it('getter functions return defaults for unknown modules', () => {
      expect(store.defaultLayout('nonexistent')).toBe('list')
      expect(store.pageSize('nonexistent')).toBe(20)
      expect(store.defaultSearchId('nonexistent')).toBeNull()
      expect(store.defaultListingColumns('nonexistent')).toEqual([])
      expect(store.defaultListingColumnsForSupportPortal('nonexistent')).toEqual([])
      expect(store.defaultKanbanStatusColumns('nonexistent')).toEqual([])
      expect(store.favouriteItems('nonexistent')).toEqual([])
      expect(store.autoRefreshIntervalTime('nonexistent')).toBe(0)
    })
  })

  describe('fetch action', () => {
    it('calls getPreferenceApi and updates preference', async () => {
      const mockData = { myAllowedModules: ['request'], pageSize: 20 }
      mockGetPreferenceApi.mockResolvedValueOnce(mockData)
      await store.fetch()
      expect(mockGetPreferenceApi).toHaveBeenCalled()
      expect(store.preference.myAllowedModules).toEqual(['request'])
    })

    it('preserves existing tenantPreferences when fetch is called', async () => {
      store.$patch({
        preference: {
          ...store.preference,
          tenantPreferences: { maxFileSize: { value: 10 } },
        },
      })
      mockGetPreferenceApi.mockResolvedValueOnce({ myAllowedModules: ['request'] })
      await store.fetch()
      expect(store.preference.tenantPreferences).toEqual({ maxFileSize: { value: 10 } })
    })

    it('returns fetched data', async () => {
      const mockData = { pageSize: 25 }
      mockGetPreferenceApi.mockResolvedValueOnce(mockData)
      const result = await store.fetch()
      expect(result).toEqual(mockData)
    })
  })

  describe('loading flag after logout', () => {
    it('fetch clears the loading flag set by destroy', async () => {
      store.destroy()
      expect(store.loading).toBe(true)
      mockGetPreferenceApi.mockResolvedValueOnce({ pageSize: 20 })
      await store.fetch()
      expect(store.loading).toBe(false)
    })

    it('updatePreference clears the loading flag set by destroy', async () => {
      store.destroy()
      mockUpdatePreferenceApi.mockResolvedValueOnce({ pageSize: 20 })
      await store.updatePreference({ pageSize: 20 })
      expect(store.loading).toBe(false)
    })
  })

  describe('fetchTenantPreference action', () => {
    it('calls getTenantPreferenceApi and updates tenantPreferences', async () => {
      const mockData = { maxFileSize: { value: 20 } }
      mockGetTenantPreferenceApi.mockResolvedValueOnce(mockData)
      await store.fetchTenantPreference()
      expect(mockGetTenantPreferenceApi).toHaveBeenCalled()
      expect(store.preference.tenantPreferences.maxFileSize).toEqual({ value: 20 })
    })

    it('merges new tenant preferences with existing', async () => {
      store.$patch({
        preference: {
          ...store.preference,
          tenantPreferences: { existingKey: { value: 'x' } },
        },
      })
      mockGetTenantPreferenceApi.mockResolvedValueOnce({ newKey: { value: 'y' } })
      await store.fetchTenantPreference()
      expect(store.preference.tenantPreferences.existingKey).toEqual({ value: 'x' })
      expect(store.preference.tenantPreferences.newKey).toEqual({ value: 'y' })
    })

    it('always calls API on every invocation (tenant caching removed)', async () => {
      mockGetTenantPreferenceApi.mockResolvedValue({ key1: { value: 'a' } })
      await store.fetchTenantPreference()
      expect(mockGetTenantPreferenceApi).toHaveBeenCalledTimes(1)
      await store.fetchTenantPreference()
      expect(mockGetTenantPreferenceApi).toHaveBeenCalledTimes(2)
    })
  })

  describe('tour guide flags', () => {
    it.each([
      ['markAdminTourGuideSeen', 'isAdminTourGuideCompleted'],
      ['markDetailTourGuideSeen', 'isDetailTourGuideCompleted'],
    ])('%s sets %s optimistically and PATCHes once', async (action, flag) => {
      mockUpdateAdminTourGuideApi.mockResolvedValueOnce({ [flag]: true, theme: 'dark' })
      store.preferenceFetched = true
      expect(store[flag]).toBe(false)
      const pending = store[action]()
      // Guard flips before the request resolves so a concurrent call is a no-op.
      expect(store.preference[flag]).toBe(true)
      await pending
      expect(mockUpdateAdminTourGuideApi).toHaveBeenCalledTimes(1)
      expect(mockUpdateAdminTourGuideApi.mock.calls[0][0][flag]).toBe(true)
      expect(store[flag]).toBe(true)
      expect(store.preference.theme).toBe('dark')
    })

    it('does not PATCH again once the flag is set', async () => {
      store.$patch({ preference: { ...store.preference, isDetailTourGuideCompleted: true } })
      await store.markDetailTourGuideSeen()
      expect(mockUpdateAdminTourGuideApi).not.toHaveBeenCalled()
    })

    it('keeps the two flags independent', async () => {
      await store.markDetailTourGuideSeen()
      expect(store.isDetailTourGuideCompleted).toBe(true)
      expect(store.isAdminTourGuideCompleted).toBe(false)
    })
  })

  describe('updatePreference action', () => {
    it('calls updatePreferenceApi with merged data', async () => {
      mockUpdatePreferenceApi.mockResolvedValueOnce({ pageSize: 30 })
      await store.updatePreference({ pageSize: 30 })
      expect(mockUpdatePreferenceApi).toHaveBeenCalled()
    })

    it('updates preference state after update', async () => {
      mockUpdatePreferenceApi.mockResolvedValueOnce({ pageSize: 30 })
      await store.updatePreference({ pageSize: 30 })
      expect(store.preference.pageSize).toBe(30)
    })

    it('preserves tenantPreferences after updatePreference', async () => {
      store.$patch({
        preference: {
          ...store.preference,
          tenantPreferences: { maxFileSize: { value: 10 } },
        },
      })
      mockUpdatePreferenceApi.mockResolvedValueOnce({ pageSize: 20 })
      await store.updatePreference({ pageSize: 20 })
      expect(store.preference.tenantPreferences.maxFileSize).toEqual({ value: 10 })
    })
  })

  describe('TFS-50932 — no PATCH before preferences are fetched', () => {
    it('waits for the pending fetch and sends the fetched modulePreferences, not an empty set', async () => {
      let resolveGet
      mockGetPreferenceApi.mockImplementationOnce(() => new Promise((r) => (resolveGet = r)))
      const fetching = store.fetch()
      const saving = store.updatePreference({ theme: 'dark_theme' })
      await Promise.resolve()
      expect(mockUpdatePreferenceApi).not.toHaveBeenCalled()
      resolveGet({ modulePreferences: { REQUEST: { columns: ['a'] } } })
      await Promise.all([fetching, saving])
      const sent = mockUpdatePreferenceApi.mock.calls[0][0]
      expect(sent.modulePreferences.REQUEST.columns).toEqual(['a'])
      expect(sent.theme).toBe('dark_theme')
    })

    it('fetches first when nothing is in flight', async () => {
      mockGetPreferenceApi.mockResolvedValueOnce({
        modulePreferences: { REQUEST: { columns: ['a'] } },
      })
      await store.updatePreference({ pageSize: 10 })
      expect(mockGetPreferenceApi).toHaveBeenCalledTimes(1)
      expect(mockUpdatePreferenceApi.mock.calls[0][0].modulePreferences.REQUEST).toBeDefined()
    })

    it('does not PATCH when the preference fetch fails', async () => {
      mockGetPreferenceApi.mockRejectedValueOnce(new Error('500'))
      await expect(store.updatePreference({ pageSize: 10 })).rejects.toThrow('500')
      expect(mockUpdatePreferenceApi).not.toHaveBeenCalled()
    })

    it('requires a fresh fetch after logout (destroy)', async () => {
      await store.fetch()
      store.destroy()
      await store.updatePreference({ pageSize: 10 })
      expect(mockGetPreferenceApi).toHaveBeenCalledTimes(2)
    })
  })

  describe('updateTenantPreference action', () => {
    it('calls updateTenantPreferenceApi with merged data', async () => {
      mockUpdateTenantPreferenceApi.mockResolvedValueOnce({ maxFileSize: { value: 25 } })
      await store.updateTenantPreference({ maxFileSize: { value: 25 } })
      expect(mockUpdateTenantPreferenceApi).toHaveBeenCalled()
    })

    it('updates tenantPreferences in state', async () => {
      mockUpdateTenantPreferenceApi.mockResolvedValueOnce({ maxFileSize: { value: 25 } })
      await store.updateTenantPreference({ maxFileSize: { value: 25 } })
      expect(store.preference.tenantPreferences.maxFileSize).toEqual({ value: 25 })
    })
  })

  describe('updateModulePreference action', () => {
    it('throws when moduleName is missing', async () => {
      await expect(store.updateModulePreference({})).rejects.toThrow('Module name is required')
    })

    it('calls updatePreference with module-specific key', async () => {
      mockUpdatePreferenceApi.mockResolvedValueOnce({
        modulePreferences: { request: { pageSize: 15 } },
      })
      await store.updateModulePreference({ moduleName: 'request', pageSize: 15 })
      expect(mockUpdatePreferenceApi).toHaveBeenCalled()
    })

    it('keeps moduleName on the entry and forwards options to the api', async () => {
      await store.updateModulePreference(
        { moduleName: 'cve', pinnedFields: ['severity', '4'] },
        { silent: true }
      )
      const [merged, options] = mockUpdatePreferenceApi.mock.calls[0]
      expect(merged.modulePreferences.cve).toEqual({
        moduleName: 'cve',
        pinnedFields: ['severity', '4'],
      })
      expect(options).toEqual({ silent: true })
    })
  })

  describe('detailSections getter', () => {
    it('returns [] until the module has saved sections', () => {
      expect(store.detailSections('request')).toEqual([])
      store.$patch((state) => {
        state.preference = {
          ...state.preference,
          modulePreferences: { request: { sections: [{ view: 'key_information', order: 1 }] } },
        }
      })
      expect(store.detailSections('request')).toEqual([{ view: 'key_information', order: 1 }])
    })
  })

  describe('pinnedFields getter', () => {
    it('is undefined until the module has a saved pin set', () => {
      expect(store.pinnedFields('request')).toBeUndefined()
      store.$patch((state) => {
        state.preference = {
          ...state.preference,
          modulePreferences: { request: { pinnedFields: [] } },
        }
      })
      expect(store.pinnedFields('request')).toEqual([])
    })
  })

  describe('setAppliedTheme action', () => {
    it('updates appliedTheme in state', () => {
      store.setAppliedTheme('black')
      expect(store.appliedTheme).toBe('black')
    })

    it('saves theme to localStorage', () => {
      store.setAppliedTheme('white')
      expect(window.localStorage.getItem('applied.theme')).not.toBeNull()
    })
  })

  describe('destroy action', () => {
    it('clears modulePreferences and sets loading to true', () => {
      store.$patch({
        preference: {
          ...store.preference,
          modulePreferences: { request: { pageSize: 50 } },
          loading: false,
        },
      })
      store.destroy()
      expect(store.preference.modulePreferences).toEqual({})
      expect(store.preference.loading).toBe(true)
    })

    it('preserves other preference fields like theme', () => {
      store.$patch({
        preference: {
          ...store.preference,
          theme: 'black',
          pageSize: 30,
        },
      })
      store.destroy()
      expect(store.preference.theme).toBe('black')
      expect(store.preference.pageSize).toBe(30)
    })
  })

  describe('fetch action - always fetches (caching removed)', () => {
    it('calls API even when theme is already defined', async () => {
      store.$patch({
        preference: { ...store.preference, theme: 'white' },
      })
      mockGetPreferenceApi.mockResolvedValueOnce({ theme: 'black' })
      await store.fetch()
      expect(mockGetPreferenceApi).toHaveBeenCalled()
    })
  })

  describe('error handling', () => {
    it('fetch rejects when API throws', async () => {
      mockGetPreferenceApi.mockRejectedValueOnce(new Error('Network error'))
      await expect(store.fetch()).rejects.toThrow('Network error')
    })

    it('fetchTenantPreference rejects when API throws', async () => {
      mockGetTenantPreferenceApi.mockRejectedValueOnce(new Error('Server error'))
      await expect(store.fetchTenantPreference()).rejects.toThrow('Server error')
    })

    it('updatePreference rejects when API throws', async () => {
      mockUpdatePreferenceApi.mockRejectedValueOnce(new Error('Update failed'))
      await expect(store.updatePreference({ pageSize: 10 })).rejects.toThrow('Update failed')
    })

    it('updateTenantPreference rejects when API throws', async () => {
      mockUpdateTenantPreferenceApi.mockRejectedValueOnce(new Error('Tenant update failed'))
      await expect(store.updateTenantPreference({ maxFileSize: { value: 50 } })).rejects.toThrow(
        'Tenant update failed'
      )
    })
  })

  describe('init action', () => {
    it('calls fetch and fetchTenantPreference when user is logged in', async () => {
      isLoggedIn.mockReturnValue(true)
      mockGetPreferenceApi.mockResolvedValueOnce({ theme: 'white' })
      mockGetTenantPreferenceApi.mockResolvedValueOnce({ maxFileSize: { value: 10 } })
      await store.init()
      expect(mockGetPreferenceApi).toHaveBeenCalled()
      expect(mockGetTenantPreferenceApi).toHaveBeenCalled()
    })

    it('does not fetch when user is not logged in', async () => {
      isLoggedIn.mockReturnValue(false)
      await store.init()
      expect(mockGetPreferenceApi).not.toHaveBeenCalled()
      expect(mockGetTenantPreferenceApi).not.toHaveBeenCalled()
    })

    it('does not throw when fetch fails during init', async () => {
      isLoggedIn.mockReturnValue(true)
      mockGetPreferenceApi.mockRejectedValueOnce(new Error('fail'))
      await expect(store.init()).resolves.not.toThrow()
    })

    it('sets appliedTheme based on system theme when preference is auto', async () => {
      isLoggedIn.mockReturnValue(false)
      store.$patch({
        preference: { ...store.preference, theme: 'auto' },
      })
      await store.init()
      expect(['black', 'white']).toContain(store.appliedTheme)
    })
  })

  describe('theme system', () => {
    it('setAppliedTheme persists to localStorage as JSON', () => {
      store.setAppliedTheme('black')
      const saved = JSON.parse(window.localStorage.getItem('applied.theme'))
      expect(saved).toBe('black')
    })

    it('appliedTheme initializes from localStorage', () => {
      window.localStorage.setItem('applied.theme', JSON.stringify('black'))
      const pinia = createPinia()
      setActivePinia(pinia)
      const freshStore = usePreferenceStore()
      expect(freshStore.appliedTheme).toBe('black')
    })

    it('appliedTheme defaults to system preference when localStorage is empty', () => {
      window.localStorage.removeItem('applied.theme')
      const pinia = createPinia()
      setActivePinia(pinia)
      const freshStore = usePreferenceStore()
      expect(['black', 'white']).toContain(freshStore.appliedTheme)
    })

    it('appliedTheme normalizes object format from localStorage', () => {
      window.localStorage.setItem('applied.theme', JSON.stringify({ appliedTheme: 'black' }))
      const pinia = createPinia()
      setActivePinia(pinia)
      const freshStore = usePreferenceStore()
      expect(freshStore.appliedTheme).toBe('black')
    })

    it('appliedTheme normalizes invalid string to white', () => {
      window.localStorage.setItem('applied.theme', JSON.stringify('invalid'))
      const pinia = createPinia()
      setActivePinia(pinia)
      const freshStore = usePreferenceStore()
      expect(freshStore.appliedTheme).toBe('white')
    })
  })

  describe('fallback values when API returns missing properties', () => {
    it('handles API returning empty object for fetch', async () => {
      mockGetPreferenceApi.mockResolvedValueOnce({})
      await store.fetch()
      expect(store.loading).toBe(false)
      expect(store.myAllowedModules).toEqual([])
      expect(store.theme).toBe('auto')
      expect(store.shortcutEnabled).toBe(false)
      expect(store.attachmentPassword).toBe('')
    })

    it('handles API returning partial data for fetch', async () => {
      mockGetPreferenceApi.mockResolvedValueOnce({ pageSize: 50 })
      await store.fetch()
      expect(store.pageSize()).toBe(50)
      expect(store.myAllowedModules).toEqual([])
      expect(store.theme).toBe('auto')
    })

    it('handles API returning empty object for tenant preference', async () => {
      mockGetTenantPreferenceApi.mockResolvedValueOnce({})
      await store.fetchTenantPreference()
      expect(store.fileExtensionsNames).toBe('')
      expect(store.fileExtensionMode).toBe('')
      expect(store.mimeTypeNames).toBe('')
      expect(store.mimeTypeAccessMode).toBe('')
      expect(store.allowConversationSaveInDraft).toBe(false)
      expect(store.allowUserToSelectFromEmail).toBe(false)
      expect(store.enabledGdprCompliance).toBe(false)
    })

    it('tenant preference getters handle missing nested value property', () => {
      store.$patch({
        preference: {
          ...store.preference,
          tenantPreferences: {
            fileExtensionNames: {},
            mimeTypeNames: {},
            gdprCompliance: {},
          },
        },
      })
      expect(store.fileExtensionsNames).toBe('')
      expect(store.mimeTypeNames).toBe('')
      expect(store.enabledGdprCompliance).toBe(false)
    })
  })

  describe('updatePreference - array merging', () => {
    it('replaces arrays instead of merging them', async () => {
      store.$patch({
        preference: {
          ...store.preference,
          modulePreferences: {
            request: { columns: ['col1', 'col2'] },
          },
        },
      })
      mockUpdatePreferenceApi.mockImplementation((data) => Promise.resolve(data))
      await store.updatePreference({
        modulePreferences: { request: { columns: ['col3'] } },
      })
      const callArg = mockUpdatePreferenceApi.mock.calls[0][0]
      expect(callArg.modulePreferences.request.columns).toEqual(['col3'])
    })
  })

  describe('updateModulePreference', () => {
    it('keeps moduleName on the module entry sent to API', async () => {
      mockUpdatePreferenceApi.mockImplementation((data) => Promise.resolve(data))
      await store.updateModulePreference({
        moduleName: 'request',
        pageSize: 25,
        defaultLayout: 'kanban',
      })
      const callArg = mockUpdatePreferenceApi.mock.calls[0][0]
      // moduleName is what transformModulePreferenceForServer turns into `model`
      expect(callArg.modulePreferences.request.moduleName).toBe('request')
      expect(callArg.modulePreferences.request.pageSize).toBe(25)
      expect(callArg.modulePreferences.request.defaultLayout).toBe('kanban')
    })
  })
})
