import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@data/value-type', () => ({
  transformValueType: vi.fn((v) => ({ valueType: 'string', value: 'mock-val' })),
  transformValueTypeForServer: vi.fn((type, val) => ({ value: { type, val } })),
}))
vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))
vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((val) => `enc_${val}`),
  getDecryptedPassword: vi.fn((val) => (val ? val.replace('enc_', '') : val)),
}))

import { isPortalLogin } from '@utils/auth'

import {
  transformPreference,
  transformModulePreference,
  transformPreferenceForServer,
  transformModulePreferenceForServer,
  transformTenantPreference,
  transformTenantPreferenceForServer,
} from '@data/preference'

describe('preference.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // =========================================================================
  // transformPreference
  // =========================================================================
  describe('transformPreference', () => {
    it('transforms preference with module preferences', () => {
      const result = transformPreference({
        moduleUserPreferences: [
          {
            model: 'request',
            columns: ['name'],
            defaultPageSize: 20,
            defaultPageLayout: 0,
            defaultQualification: 1,
          },
        ],
        globalDefaultPageSize: 25,
        theme: 'dark',
        isSetupCompleted: true,
        shortcutDisabled: false,
        showUiNotification: true,
        supportedRolesModule: {},
        attachmentPassword: 'enc_pass',
      })
      expect(result.modulePreferences.request).toBeDefined()
      expect(result.pageSize).toBe(25)
      expect(result.theme).toBe('dark')
      expect(result.shortcutEnabled).toBe(true)
      expect(result.attachmentPassword).toBe('pass')
    })

    it('handles empty attachment password', () => {
      const result = transformPreference({
        moduleUserPreferences: [],
        supportedRolesModule: {},
      })
      expect(result.attachmentPassword).toBe('')
    })

    it('maps asset/CMDB task permission enums to frontend permission strings (TFS-42626)', () => {
      const result = transformPreference({
        moduleUserPreferences: [],
        supportedRolesModule: {
          asset_hardware: [{ permission: 'hw_sw_asset_task_can_view' }],
          asset_non_it: [{ permission: 'non_it_asset_task_can_create' }],
          asset_consumable: [{ permission: 'consumable_asset_task_can_update' }],
          cmdb: [{ permission: 'cmdb_task_can_assign' }],
        },
      })
      expect(result.myAllowedModules).toEqual(
        expect.arrayContaining([
          'asset_hardware.task.view',
          'asset_non_it.task.create',
          'asset_consumable.task.update',
          'cmdb.task.assign',
        ])
      )
    })

    it('grants the Access Scope page from the server permission can_manage_access_scope', () => {
      const allowed = (permission) =>
        transformPreference({
          moduleUserPreferences: [],
          supportedRolesModule: { admin: [{ permission }] },
        }).myAllowedModules

      expect(allowed('can_manage_access_scope')).toContain('admin.user.access_scope')
      // The server no longer sends the old name.
      expect(allowed('can_manage_custom_scope')).not.toContain('admin.user.access_scope')
    })

    it('transforms shortcutEnabled from shortcutDisabled', () => {
      const result = transformPreference({
        moduleUserPreferences: [],
        shortcutDisabled: true,
        supportedRolesModule: {},
      })
      expect(result.shortcutEnabled).toBe(false)
    })

    it('includes dashboardPreferenceForUser', () => {
      const result = transformPreference({
        moduleUserPreferences: [],
        supportedRolesModule: {},
        dashboardPreferenceForUser: { layout: 'grid' },
      })
      expect(result.dashboardPreferenceForUser).toEqual({ layout: 'grid' })
    })

    it('includes webNotificationPrefs', () => {
      const result = transformPreference({
        moduleUserPreferences: [],
        supportedRolesModule: {},
        webNotificationPrefs: { email: true },
      })
      expect(result.webNotificationPrefs).toEqual({ email: true })
    })

    it('includes supportChat', () => {
      const result = transformPreference({
        moduleUserPreferences: [],
        supportedRolesModule: {},
        supportChat: true,
      })
      expect(result.supportChat).toBe(true)
    })

    it('uses supportedRolesModuleForRequester when portal login', () => {
      isPortalLogin.mockReturnValue(true)
      const result = transformPreference({
        moduleUserPreferences: [],
        supportedRolesModule: { admin: [{ permission: 'can_manage_users' }] },
        supportedRolesModuleForRequester: {
          portal: [{ permission: 'request_can_create_requester' }],
        },
      })
      expect(result.myAllowedModules).toContain('portal')
    })

    it('uses supportedRolesModule when not portal login', () => {
      isPortalLogin.mockReturnValue(false)
      const result = transformPreference({
        moduleUserPreferences: [],
        supportedRolesModule: { admin: [{ permission: 'can_manage_users' }] },
        supportedRolesModuleForRequester: { portal: [] },
      })
      expect(result.myAllowedModules).toContain('admin')
      expect(result.myAllowedModules).toContain('admin.users')
    })

    it('maps conversation and note permissions for every gated module', () => {
      isPortalLogin.mockReturnValue(false)
      const modules = ['request', 'problem', 'change', 'release', 'project']
      // Conversations have no Update permission; notes do.
      const actions = {
        conversations: ['manage', 'create', 'delete'],
        notes: ['manage', 'create', 'update', 'delete'],
      }
      const supportedRolesModule = {}
      modules.forEach((m) => {
        supportedRolesModule[m] = Object.entries(actions).flatMap(([group, groupActions]) =>
          groupActions.map((action) => ({ permission: `${m}_can_${action}_${group}` }))
        )
      })
      const result = transformPreference({ moduleUserPreferences: [], supportedRolesModule })
      modules.forEach((m) => {
        Object.entries(actions).forEach(([group, groupActions]) => {
          groupActions.forEach((action) => {
            expect(result.myAllowedModules).toContain(`${m}.${group}.${action}`)
          })
        })
      })
    })

    it('does not map an update permission for conversations', () => {
      isPortalLogin.mockReturnValue(false)
      const result = transformPreference({
        moduleUserPreferences: [],
        supportedRolesModule: { request: [{ permission: 'request_can_update_conversations' }] },
      })
      expect(result.myAllowedModules).not.toContain('request.conversations.update')
    })

    it('maps multiple module preferences', () => {
      const result = transformPreference({
        moduleUserPreferences: [
          { model: 'request', defaultPageLayout: 0 },
          { model: 'problem', defaultPageLayout: 1 },
        ],
        supportedRolesModule: {},
      })
      expect(result.modulePreferences.request).toBeDefined()
      expect(result.modulePreferences.problem).toBeDefined()
    })

    it('reads both tour-guide flags, defaulting a missing one to false', () => {
      const result = transformPreference({ isDetailTourGuideCompleted: true })
      expect(result.isDetailTourGuideCompleted).toBe(true)
      expect(result.isAdminTourGuideCompleted).toBe(false)
      expect(transformPreference({}).isDetailTourGuideCompleted).toBe(false)
    })
  })

  // =========================================================================
  // transformModulePreference
  // =========================================================================
  describe('transformModulePreference', () => {
    it('transforms module preference', () => {
      const result = transformModulePreference({
        columns: ['name', 'status'],
        columnsForSupportPortal: ['name'],
        kanbanStatusColumns: ['open'],
        defaultPageLayout: 0,
        defaultPageSize: 20,
        defaultQualification: 1,
        model: 'request',
        favouriteItems: [1, 2],
        autoRefreshIntervalTime: 30,
        sections: [{ view: 'key_information', order: 1 }],
        pinnedFields: ['status', '12'],
        graphViewSetting: { locked: false, nodeDistance: 120 },
      })
      expect(result.sections).toEqual([{ view: 'key_information', order: 1 }])
      expect(result.pinnedFields).toEqual(['status', '12'])
      expect(result.graphViewSetting).toEqual({ locked: false, nodeDistance: 120 })
      expect(result.defaultLayout).toBe('list')
      expect(result.pageSize).toBe(20)
      expect(result.defaultSearchId).toBe(1)
      expect(result.moduleName).toBe('request')
      expect(result.columns).toEqual(['name', 'status'])
      expect(result.columnsForSupportPortal).toEqual(['name'])
      expect(result.kanbanStatusColumns).toEqual(['open'])
      expect(result.favouriteItems).toEqual([1, 2])
      expect(result.autoRefreshIntervalTime).toBe(30)
    })

    // Task 49559: picker drawer column selection is stored separately from listing columns
    it('maps columnsForPickerSelection from the server', () => {
      const result = transformModulePreference({
        model: 'requester',
        columns: ['name', 'email'],
        columnsForPickerSelection: ['name', 'email', 'vip', '101'],
      })
      expect(result.columnsForPickerSelection).toEqual(['name', 'email', 'vip', '101'])
      expect(result.columns).toEqual(['name', 'email'])
    })

    it('maps defaultPageLayout 0 to list', () => {
      const result = transformModulePreference({ defaultPageLayout: 0 })
      expect(result.defaultLayout).toBe('list')
    })

    it('maps defaultPageLayout 1 to split', () => {
      const result = transformModulePreference({ defaultPageLayout: 1 })
      expect(result.defaultLayout).toBe('split')
    })

    it('maps any non-zero defaultPageLayout to split', () => {
      const result = transformModulePreference({ defaultPageLayout: 2 })
      expect(result.defaultLayout).toBe('split')
    })
  })

  // =========================================================================
  // transformPreferenceForServer
  // =========================================================================
  describe('transformPreferenceForServer', () => {
    it('transforms for server', () => {
      const result = transformPreferenceForServer({
        modulePreferences: {
          request: {
            columns: ['name'],
            pageSize: 20,
            defaultLayout: 'list',
            moduleName: 'request',
          },
        },
        pageSize: 25,
        shortcutEnabled: true,
        theme: 'dark',
        attachmentPassword: 'pass',
      })
      expect(result.globalDefaultPageSize).toBe(25)
      expect(result.shortcutDisabled).toBe(false)
      expect(result.attachmentPassword).toBe('enc_pass')
      expect(result.moduleUserPreferences).toHaveLength(1)
    })

    it('handles disabled shortcuts', () => {
      const result = transformPreferenceForServer({
        modulePreferences: {},
        shortcutEnabled: false,
      })
      expect(result.shortcutDisabled).toBe(true)
    })

    it('handles empty attachment password', () => {
      const result = transformPreferenceForServer({
        modulePreferences: {},
        attachmentPassword: '',
      })
      expect(result.attachmentPassword).toBe('')
    })

    it('includes showUiNotification', () => {
      const result = transformPreferenceForServer({
        modulePreferences: {},
        showUiNotification: true,
      })
      expect(result.showUiNotification).toBe(true)
    })

    it('includes webNotificationPrefs', () => {
      const prefs = { email: true, sms: false }
      const result = transformPreferenceForServer({
        modulePreferences: {},
        webNotificationPrefs: prefs,
      })
      expect(result.webNotificationPrefs).toEqual(prefs)
    })

    it('includes isSetupCompleted', () => {
      const result = transformPreferenceForServer({
        modulePreferences: {},
        isSetupCompleted: true,
      })
      expect(result.isSetupCompleted).toBe(true)
    })

    it('includes dashboardPreferenceForUser', () => {
      const result = transformPreferenceForServer({
        modulePreferences: {},
        dashboardPreferenceForUser: { layout: 'grid' },
      })
      expect(result.dashboardPreferenceForUser).toEqual({ layout: 'grid' })
    })

    it('maps multiple module preferences', () => {
      const result = transformPreferenceForServer({
        modulePreferences: {
          request: { moduleName: 'request', defaultLayout: 'list' },
          problem: { moduleName: 'problem', defaultLayout: 'split' },
        },
      })
      expect(result.moduleUserPreferences).toHaveLength(2)
    })

    it('sends both tour-guide flags to the server', () => {
      const result = transformPreferenceForServer({
        modulePreferences: {},
        isAdminTourGuideCompleted: true,
        isDetailTourGuideCompleted: true,
      })
      expect(result.isAdminTourGuideCompleted).toBe(true)
      expect(result.isDetailTourGuideCompleted).toBe(true)
    })
  })

  // =========================================================================
  // transformModulePreferenceForServer
  // =========================================================================
  describe('transformModulePreferenceForServer', () => {
    it('sends columnsForPickerSelection to the server', () => {
      const result = transformModulePreferenceForServer({
        moduleName: 'technician',
        columns: ['name'],
        columnsForPickerSelection: ['name', 'email', 'usersupportLevel'],
      })
      expect(result.columnsForPickerSelection).toEqual(['name', 'email', 'usersupportLevel'])
      expect(result.columns).toEqual(['name'])
    })

    it('transforms module preference for server', () => {
      const result = transformModulePreferenceForServer({
        columns: ['name'],
        columnsForSupportPortal: ['name'],
        kanbanStatusColumns: ['open'],
        pageSize: 20,
        defaultSearchId: 1,
        defaultLayout: 'list',
        moduleName: 'request',
        theme: 'dark',
        favouriteItems: [1],
        autoRefreshIntervalTime: 60,
        sections: [{ view: 'key_information', order: 1 }],
        pinnedFields: ['status', '12'],
        graphViewSetting: { locked: false, nodeDistance: 120 },
      })
      expect(result.sections).toEqual([{ view: 'key_information', order: 1 }])
      expect(result.pinnedFields).toEqual(['status', '12'])
      expect(result.graphViewSetting).toEqual({ locked: false, nodeDistance: 120 })
      expect(result.defaultPageSize).toBe(20)
      expect(result.defaultQualification).toBe(1)
      expect(result.defaultPageLayout).toBe(0)
      expect(result.model).toBe('request')
      expect(result.columns).toEqual(['name'])
      expect(result.theme).toBe('dark')
      expect(result.favouriteItems).toEqual([1])
      expect(result.autoRefreshIntervalTime).toBe(60)
    })

    it('maps list layout to 0', () => {
      const result = transformModulePreferenceForServer({ defaultLayout: 'list' })
      expect(result.defaultPageLayout).toBe(0)
    })

    it('maps split layout to 1', () => {
      const result = transformModulePreferenceForServer({ defaultLayout: 'split' })
      expect(result.defaultPageLayout).toBe(1)
    })

    it('maps unknown layout to 1 (non-list)', () => {
      const result = transformModulePreferenceForServer({ defaultLayout: 'grid' })
      expect(result.defaultPageLayout).toBe(1)
    })
  })

  // =========================================================================
  // transformTenantPreference
  // =========================================================================
  describe('transformTenantPreference', () => {
    it('transforms tenant preference', () => {
      const result = transformTenantPreference({
        preferences: [{ propertyKey: 'key1', valueRest: { type: 'string' } }],
        userActivationMethod: 'password',
        qrCodeSupport: true,
        enableAutoUnistalltionSoftware: false,
        qrCodeMandatoryPropKeys: ['name'],
        qrCodeCustomfieldKeys: ['cf1'],
      })
      expect(result.key1).toBeDefined()
      expect(result.showPassword).toBe(true)
      expect(result.qrCodeSupport).toBe(true)
      expect(result.enableAutoUnistalltionSoftware).toBe(false)
      expect(result.qrCodeMandatoryPropKeys).toEqual(['name'])
      expect(result.qrCodeCustomfieldKeys).toEqual(['cf1'])
    })

    it('showPassword is false for non-password activation', () => {
      const result = transformTenantPreference({
        preferences: [],
        userActivationMethod: 'link',
      })
      expect(result.showPassword).toBe(false)
    })

    it('handles empty preferences array', () => {
      const result = transformTenantPreference({ preferences: [] })
      // userActivationMethod is undefined, so 'password' === undefined is false
      expect(result.showPassword).toBe(false)
    })

    it('handles missing preferences key', () => {
      const result = transformTenantPreference({})
      // userActivationMethod is undefined, so 'password' === undefined is false
      expect(result.showPassword).toBe(false)
    })

    it('maps multiple preferences by propertyKey', () => {
      const result = transformTenantPreference({
        preferences: [
          { propertyKey: 'a', valueRest: {} },
          { propertyKey: 'b', valueRest: {} },
        ],
      })
      expect(result.a).toBeDefined()
      expect(result.b).toBeDefined()
      expect(result.a.propertyKey).toBe('a')
      expect(result.b.propertyKey).toBe('b')
    })
  })

  describe('transformTenantPreferenceForServer', () => {
    it('transforms tenant preference for server', () => {
      const result = transformTenantPreferenceForServer({
        propertyKey: 'key1',
        valueType: 'string',
        value: 'val',
      })
      expect(result.preferences).toHaveLength(1)
      expect(result.preferences[0].propertyKey).toBe('key1')
      expect(result.preferences[0].valueRest).toBeDefined()
    })
  })
})
