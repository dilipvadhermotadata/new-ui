import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref, nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'

const {
  mockIsPortalLogin,
  mockAllowedModules,
  mockCanViewTask,
  mockFindStatusFromId,
  mockSearchSignaturesApi,
  mockLoadModuleTranslations,
  mockAvailableModules,
  mockPortalConfig,
  mockGetServiceCatalogApi,
  mockCheckRecordAccessApi,
} = vi.hoisted(() => ({
  mockIsPortalLogin: { value: false },
  mockAllowedModules: { value: [] },
  mockCanViewTask: vi.fn(),
  mockFindStatusFromId: vi.fn(),
  mockSearchSignaturesApi: vi.fn(),
  mockLoadModuleTranslations: vi.fn(),
  mockAvailableModules: { value: [] },
  mockPortalConfig: {},
  mockGetServiceCatalogApi: vi.fn(),
  mockCheckRecordAccessApi: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key, tc: (key) => key }),
}))
vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: mockIsPortalLogin, user: { value: { id: 10 } } }),
}))
vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: mockAvailableModules }),
}))
vi.mock('@state/support-portal-config/helpers', () => ({
  useSupportPortalConfigComputed: () => mockPortalConfig,
}))
vi.mock('@modules/service-catalog/service-catalog-api', () => ({
  getServiceCatalogApi: mockGetServiceCatalogApi,
}))
vi.mock('../../my-approval-api', () => ({ checkRecordAccessApi: mockCheckRecordAccessApi }))
vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: mockAllowedModules }),
}))
vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({ canViewTask: mockCanViewTask }),
}))
vi.mock('@state/status/helpers', () => ({
  useStatusMethods: () => ({ findStatusFromId: mockFindStatusFromId }),
}))
vi.mock('@modules/digital-signature/digital-signature-api', () => ({
  searchResourceDigitalSignaturesApi: mockSearchSignaturesApi,
}))
vi.mock('@/i18n', () => ({ loadModuleTranslations: mockLoadModuleTranslations }))
vi.mock('@modules/purchase/config', () => ({ default: { translationKey: 'purchase-module' } }))

const { stub } = vi.hoisted(() => ({
  stub: (name) => ({ default: { name, template: '<div />' } }),
}))
vi.mock('@components/task/task-container.vue', () => stub('TaskContainer'))
vi.mock('@components/worklog/worklog-container.vue', () => stub('WorkLogContainer'))
vi.mock('@components/audit/audit-container.vue', () => stub('AuditContainer'))
vi.mock('@components/email-notification/email-notification-container.vue', () =>
  stub('EmailNotificationContainer')
)
vi.mock('@components/signature/signature-container.vue', () => stub('SignatureContainer'))
vi.mock('@components/integration/integration-container.vue', () => stub('IntegrationContainer'))
vi.mock('@/modules/purchase/components/settlement-tab/settlements-tab.vue', () =>
  stub('SettlementsTab')
)
vi.mock('@components/notes/notes-container.vue', () => stub('NoteContainer'))
vi.mock(
  '@/modules/asset-management/components/asset-movement-detail/asset-movement-tabs/vendor-tab.vue',
  () => stub('VendorTab')
)
vi.mock('@components/approval/approval-container.vue', () => stub('ApprovalContainer'))
vi.mock('@components/approval/components/approval-asset-update-data.vue', () =>
  stub('ApprovalAssetUpdateData')
)
vi.mock('@components/relation/relation-container.vue', () => stub('RelationContainer'))
vi.mock('@modules/ticket/components/request-information-tab.vue', () =>
  stub('RequestInformationTab')
)
vi.mock('@modules/ticket/components/problem-analysis-tab.vue', () => stub('ProblemAnalysisTab'))
vi.mock('@modules/ticket/components/detail/resolution-tab.vue', () => stub('ResolutionTab'))
vi.mock('@modules/ticket/components/change-activity-tab.vue', () => stub('ChangeActivityTab'))
vi.mock('@/modules/asset-management/components/asset-movement/asset-list.vue', () =>
  stub('AssetTab')
)
vi.mock('@/modules/purchase/components/purchase-detail-tab.vue', () => stub('PurchaseDetailTab'))
vi.mock('@modules/support-portal/components/linked-asset-tab/relation-container.vue', () =>
  stub('LinkedAssetTab')
)

import { useApprovalDetailTabs } from '../useApprovalDetailTabs'

const ids = (tabs) => tabs.map((tab) => tab.id)

// View permissions for every module the approval screen mirrors.
const MODULE_VIEW_PERMISSIONS = [
  'request',
  'problem',
  'change',
  'release',
  'purchase',
  'cmdb',
  'asset.hardware_software_asset',
  'asset.non_it_asset',
]

const PORTAL_FLAGS = [
  'allowReqToAccessMyChanges',
  'allowRequesterToAccestTicketSignatureTab',
  'allowRequesterToViewAuditTrail',
  'allowToLinkAsset',
  'allowToLinkOthersAsset',
  'allowToLinkCi',
  'allowToLinkOthersCi',
]
const setPortalFlags = (enabled = {}) =>
  PORTAL_FLAGS.forEach((flag) => {
    mockPortalConfig[flag] = { value: Boolean(enabled[flag]) }
  })

const setup = ({
  resource = {},
  moduleName = 'request',
  activeTab = 'work',
  ownTabs = [{ id: 'work' }, { id: 'approval' }, { id: 'relation' }],
  assetTabState = {},
  ruleHiddenTabIds = [],
} = {}) => {
  const refs = {
    resource: ref(resource),
    parentModuleName: ref(moduleName),
    activeTabKey: ref(activeTab),
    ownTabs: ref(ownTabs),
    assetTabState: ref(assetTabState),
    ruleHiddenTabIds: ref(ruleHiddenTabIds),
  }
  return { ...refs, ...useApprovalDetailTabs(refs) }
}

// The watcher is lazy, so the record id must change after setup to trigger loading.
const loadRecord = async (state, record) => {
  state.resource.value = record
  await nextTick()
  await flushPromises()
}

describe('useApprovalDetailTabs', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockIsPortalLogin.value = false
    mockAllowedModules.value = [...MODULE_VIEW_PERMISSIONS]
    mockCanViewTask.mockReturnValue(true)
    mockFindStatusFromId.mockReturnValue(undefined)
    mockSearchSignaturesApi.mockResolvedValue({ items: [] })
    mockAvailableModules.value = ['asset', 'cmdb']
    mockGetServiceCatalogApi.mockResolvedValue({})
    mockCheckRecordAccessApi.mockResolvedValue(true)
    setPortalFlags()
    mockPortalConfig.allowRequesterToAccestTicketApprovalTab = { value: true }
  })

  it('keeps the approval tab for technicians regardless of the portal approvals flag', () => {
    mockPortalConfig.allowRequesterToAccestTicketApprovalTab = { value: false }
    expect(ids(setup().tabs.value)).toContain('approval')
  })

  describe('mirroring', () => {
    it('shows only screen tabs before the record loads', () => {
      const { tabs } = setup()
      expect(ids(tabs.value)).toEqual(['work', 'approval', 'relation'])
    })

    it('merges mirrored ticket tabs in details-screen order', async () => {
      const state = setup()
      await loadRecord(state, { id: 1 })
      expect(ids(state.tabs.value)).toEqual([
        'work',
        'ticket_work',
        'task',
        'approval',
        'relation',
        'activity',
        'resolution',
      ])
      expect(mockCanViewTask).toHaveBeenCalledWith('request')
    })

    it('does not mirror modules without a tab group', () => {
      const { tabs } = setup({ resource: { id: 1 }, moduleName: 'knowledge' })
      expect(ids(tabs.value)).toEqual(['work', 'approval'])
    })

    it.each(['asset_consumable', 'asset_field_transition_history'])(
      'does not mirror %s approvals',
      (moduleName) => {
        const { tabs } = setup({
          resource: { id: 1 },
          moduleName,
          assetTabState: { tabs: [{ id: 'property', name: 'Property' }] },
        })
        expect(ids(tabs.value)).toEqual(['work', 'approval', 'relation'])
      }
    )

    it('mirrors asset tabs reported by the asset screen', async () => {
      const state = setup({
        moduleName: 'asset_hardware',
        assetTabState: {
          tabs: [
            { id: 'property', name: 'Property' },
            { id: 'linked_events', name: 'Linked Events' },
          ],
        },
      })
      await loadRecord(state, { id: 1 })
      expect(ids(state.tabs.value)).toEqual(['work', 'property', 'relation', 'approval'])
    })

    // Notes were a mirrored tab before the asset screen moved them into its sidebar.
    it('opens the asset Notes panel only when the asset is mirrored', async () => {
      const mirrored = setup({ moduleName: 'asset_hardware' })
      await loadRecord(mirrored, { id: 1 })
      expect(mirrored.sidebarAccess.value).toEqual({
        panels: ['properties', 'notes', 'attachments'],
      })

      mockCheckRecordAccessApi.mockResolvedValue(false)
      const blocked = setup({ moduleName: 'asset_hardware' })
      await loadRecord(blocked, { id: 1 })
      expect(blocked.sidebarAccess.value).toEqual({ panels: ['properties', 'attachments'] })
    })

    it('shows settlements only for settled purchase statuses', () => {
      mockFindStatusFromId.mockReturnValue({ systemName: 'Ordered' })
      const settled = setup({ resource: { id: 1, statusId: 5 }, moduleName: 'purchase' })
      expect(ids(settled.tabs.value)).toContain('settlements')
      expect(mockFindStatusFromId).toHaveBeenCalledWith('purchase', 5)

      mockFindStatusFromId.mockReturnValue({ systemName: 'Approved' })
      const open = setup({ resource: { id: 1, statusId: 2 }, moduleName: 'purchase' })
      expect(ids(open.tabs.value)).not.toContain('settlements')
    })

    it('resolves the active tab from the active key', async () => {
      const state = setup({ activeTab: 'task' })
      await loadRecord(state, { id: 1 })
      expect(state.activeTab.value.id).toBe('task')
      state.activeTabKey.value = 'missing'
      expect(state.activeTab.value).toBeUndefined()
    })
  })

  describe('loading mirror config', () => {
    it('does nothing when mirroring is not allowed', async () => {
      const state = setup({ moduleName: 'knowledge' })
      await loadRecord(state, { id: 1 })
      expect(mockSearchSignaturesApi).not.toHaveBeenCalled()
      expect(mockLoadModuleTranslations).not.toHaveBeenCalled()
    })

    it('loads purchase translations for purchase approvals', async () => {
      const state = setup({ moduleName: 'purchase' })
      await loadRecord(state, { id: 1 })
      expect(mockLoadModuleTranslations).toHaveBeenCalledWith('purchase-module')
    })

    it('skips the signature lookup without signature permission', async () => {
      const state = setup()
      await loadRecord(state, { id: 1 })
      expect(mockSearchSignaturesApi).not.toHaveBeenCalled()
    })

    it('shows the signature tab when the record has signatures', async () => {
      mockAllowedModules.value = [...MODULE_VIEW_PERMISSIONS, 'request.digital_signature.view']
      mockSearchSignaturesApi.mockResolvedValue({ items: [{ id: 1 }] })
      const state = setup()
      await loadRecord(state, { id: 1 })
      expect(mockSearchSignaturesApi).toHaveBeenCalledWith('request', 1, undefined, 1, 0)
      expect(ids(state.tabs.value)).toContain('signature')
    })

    it('looks up service catalog signatures for catalog requests', async () => {
      mockAllowedModules.value = [...MODULE_VIEW_PERMISSIONS, 'request.digital_signature.manage']
      const state = setup()
      await loadRecord(state, { id: 1, serviceCatalogId: 4 })
      expect(mockSearchSignaturesApi).toHaveBeenCalledWith('service_catalog', 1, undefined, 1, 0)
    })

    it('hides the signature tab when the record has none or the lookup fails', async () => {
      mockAllowedModules.value = [...MODULE_VIEW_PERMISSIONS, 'request.digital_signature.view']
      const empty = setup()
      await loadRecord(empty, { id: 1 })
      expect(ids(empty.tabs.value)).not.toContain('signature')

      mockSearchSignaturesApi.mockRejectedValue(new Error('fail'))
      const failed = setup()
      await loadRecord(failed, { id: 1 })
      expect(ids(failed.tabs.value)).not.toContain('signature')
    })

    it.each([
      ['asset_movement', 'asset_movement'],
      ['asset_hardware', 'asset_hardware'],
    ])('skips the signature lookup for %s approvals', async (moduleName) => {
      mockAllowedModules.value = [
        ...MODULE_VIEW_PERMISSIONS,
        `${moduleName}.digital_signature.view`,
      ]
      const state = setup({ moduleName })
      await loadRecord(state, { id: 1 })
      expect(mockSearchSignaturesApi).not.toHaveBeenCalled()
    })
  })

  describe('ticket scope access', () => {
    const ownTabIds = ['work', 'approval', 'relation']

    it('checks access through the record endpoint of the approver', async () => {
      const state = setup()
      await loadRecord(state, { id: 7 })
      expect(mockCheckRecordAccessApi).toHaveBeenCalledWith('request', 7, false)
    })

    it('keeps only the screen tabs when the approver is outside the ticket scope', async () => {
      mockCheckRecordAccessApi.mockResolvedValue(false)
      mockAllowedModules.value = [...MODULE_VIEW_PERMISSIONS, 'request.digital_signature.view']
      const state = setup()
      await loadRecord(state, { id: 1 })
      expect(ids(state.tabs.value)).toEqual(ownTabIds)
      expect(mockSearchSignaturesApi).not.toHaveBeenCalled()
    })

    it.each(['problem', 'change', 'release'])(
      'keeps only the screen tabs for out-of-scope %s approvals',
      async (moduleName) => {
        mockCheckRecordAccessApi.mockResolvedValue(false)
        const state = setup({ moduleName })
        await loadRecord(state, { id: 1 })
        expect(ids(state.tabs.value)).toEqual(ownTabIds)
      }
    )

    it('mirrors nothing while the access check is pending', async () => {
      mockCheckRecordAccessApi.mockReturnValue(new Promise(() => {}))
      const state = setup()
      await loadRecord(state, { id: 1 })
      expect(ids(state.tabs.value)).toEqual(ownTabIds)
    })

    it('drops mirrored tabs and sidebar panels when switching to a record outside the scope', async () => {
      const state = setup()
      await loadRecord(state, { id: 1 })
      expect(ids(state.tabs.value)).toContain('activity')
      expect(state.sidebarAccess.value).toEqual({
        panels: ['properties', 'activity', 'ai', 'notifications'],
        slaHistory: true,
      })

      mockCheckRecordAccessApi.mockResolvedValue(false)
      await loadRecord(state, { id: 2 })
      expect(ids(state.tabs.value)).toEqual(ownTabIds)
      expect(state.sidebarAccess.value).toEqual({ panels: ['properties'], slaHistory: false })
    })

    it('ignores an access result for a record that is no longer shown', async () => {
      let resolveFirst
      mockCheckRecordAccessApi
        .mockReturnValueOnce(new Promise((resolve) => (resolveFirst = resolve)))
        .mockResolvedValueOnce(false)
      const state = setup()
      state.resource.value = { id: 1 }
      await nextTick()
      await loadRecord(state, { id: 2 })
      resolveFirst(true)
      await flushPromises()
      expect(ids(state.tabs.value)).toEqual(ownTabIds)
    })

    const assetTabState = {
      tabs: [
        { id: 'property', name: 'Property' },
        { id: 'linked_events', name: 'Linked Events' },
      ],
    }

    it.each(['asset_hardware', 'asset_non_it', 'cmdb'])(
      'keeps only the screen tabs for out-of-scope %s approvals',
      async (moduleName) => {
        mockCheckRecordAccessApi.mockResolvedValue(false)
        const state = setup({ moduleName, assetTabState })
        await loadRecord(state, { id: 3 })
        expect(mockCheckRecordAccessApi).toHaveBeenCalledWith(moduleName, 3, false)
        expect(ids(state.tabs.value)).toEqual(ownTabIds)
      }
    )

    it('mirrors asset tabs once the approver has scope access', async () => {
      const state = setup({ moduleName: 'cmdb', assetTabState })
      await loadRecord(state, { id: 3 })
      expect(ids(state.tabs.value)).toContain('property')
    })

    it.each(['asset_consumable', 'asset_field_transition_history'])(
      'does not check access for %s approvals, which mirror nothing',
      async (moduleName) => {
        const state = setup({ moduleName, assetTabState })
        await loadRecord(state, { id: 3 })
        expect(mockCheckRecordAccessApi).not.toHaveBeenCalled()
      }
    )

    it.each([
      ['problem', {}],
      ['release', {}],
      ['change', { allowReqToAccessMyChanges: false }],
    ])(
      'does not check access for portal %s approvals, which mirror nothing',
      async (moduleName, flags) => {
        mockIsPortalLogin.value = true
        setPortalFlags(flags)
        const state = setup({ moduleName })
        await loadRecord(state, { id: 1 })
        expect(mockCheckRecordAccessApi).not.toHaveBeenCalled()
      }
    )

    it('checks portal change access when requesters may access their changes', async () => {
      mockIsPortalLogin.value = true
      setPortalFlags({ allowReqToAccessMyChanges: true })
      mockCheckRecordAccessApi.mockResolvedValue(false)
      const state = setup({ moduleName: 'change' })
      await loadRecord(state, { id: 1 })
      expect(mockCheckRecordAccessApi).toHaveBeenCalledWith('change', 1, true)
      expect(ids(state.tabs.value)).toEqual(ownTabIds)
    })

    it('does not check access for non-ticket approvals', async () => {
      const state = setup({ moduleName: 'purchase' })
      await loadRecord(state, { id: 1 })
      expect(mockCheckRecordAccessApi).not.toHaveBeenCalled()
      expect(ids(state.tabs.value)).toContain('ticket_work')
    })

    it('hides portal requester tabs for requests outside their scope', async () => {
      mockIsPortalLogin.value = true
      mockCheckRecordAccessApi.mockResolvedValue(false)
      setPortalFlags(Object.fromEntries(PORTAL_FLAGS.map((flag) => [flag, true])))
      const state = setup()
      await loadRecord(state, { id: 1, requestType: 'incident', requesterId: 99 })
      expect(mockCheckRecordAccessApi).toHaveBeenCalledWith('request', 1, true)
      expect(ids(state.tabs.value)).toEqual(ownTabIds)
    })
  })

  describe('module view permission', () => {
    const withoutPermission = (key) => {
      mockAllowedModules.value = MODULE_VIEW_PERMISSIONS.filter((permission) => permission !== key)
    }

    it.each(['request', 'problem', 'change', 'release'])(
      'keeps only the screen tabs without %s view permission',
      async (moduleName) => {
        withoutPermission(moduleName)
        const state = setup({ moduleName })
        await loadRecord(state, { id: 1 })
        expect(ids(state.tabs.value)).toEqual(['work', 'approval', 'relation'])
        expect(mockCheckRecordAccessApi).not.toHaveBeenCalled()
      }
    )

    it.each([
      ['asset_hardware', 'asset.hardware_software_asset'],
      ['asset_non_it', 'asset.non_it_asset'],
      ['cmdb', 'cmdb'],
    ])('keeps only the screen tabs for %s without %s', async (moduleName, key) => {
      withoutPermission(key)
      const state = setup({
        moduleName,
        assetTabState: { tabs: [{ id: 'property', name: 'Property' }] },
      })
      await loadRecord(state, { id: 1 })
      expect(ids(state.tabs.value)).toEqual(['work', 'approval', 'relation'])
      expect(mockCheckRecordAccessApi).not.toHaveBeenCalled()
    })

    it('keeps only the screen tabs for purchases without purchase view permission', async () => {
      withoutPermission('purchase')
      const state = setup({ moduleName: 'purchase' })
      await loadRecord(state, { id: 1 })
      expect(ids(state.tabs.value)).toEqual(['work', 'approval', 'relation'])
      expect(mockLoadModuleTranslations).not.toHaveBeenCalled()
    })

    it('still mirrors when only another module permission is missing', async () => {
      withoutPermission('problem')
      const state = setup()
      await loadRecord(state, { id: 1 })
      expect(ids(state.tabs.value)).toContain('activity')
    })

    it('limits no sidebar outside tickets, which have no panel sidebar', async () => {
      const state = setup({ moduleName: 'purchase' })
      await loadRecord(state, { id: 1 })
      expect(state.sidebarAccess.value).toBeUndefined()
    })

    it('mirrors asset movement tabs, which have no view permission key', async () => {
      mockAllowedModules.value = []
      const state = setup({ moduleName: 'asset_movement' })
      await loadRecord(state, { id: 1 })
      expect(ids(state.tabs.value)).toContain('vendor')
    })

    it('does not apply technician permissions to portal requesters', async () => {
      mockAllowedModules.value = []
      mockIsPortalLogin.value = true
      setPortalFlags({ allowRequesterToViewAuditTrail: true })
      const state = setup()
      await loadRecord(state, { id: 1, requestType: 'incident', requesterId: 10 })
      expect(ids(state.tabs.value)).toContain('activity')
    })
  })

  describe('support portal requester', () => {
    const incident = { id: 1, requestType: 'incident', requesterId: 10 }

    beforeEach(() => {
      mockIsPortalLogin.value = true
    })

    it.each(['request', 'change', 'problem', 'release', 'purchase', 'asset_hardware'])(
      'hides the %s approval tab when the portal approvals flag is off',
      async (moduleName) => {
        mockPortalConfig.allowRequesterToAccestTicketApprovalTab = { value: false }
        const state = setup({ moduleName })
        await loadRecord(state, { ...incident, id: 2 })
        expect(ids(state.tabs.value)).toEqual(['work', 'relation'])
      }
    )

    it('has no active tab content when the hidden approval tab is the selected key', () => {
      mockPortalConfig.allowRequesterToAccestTicketApprovalTab = { value: false }
      const { activeTab } = setup({ activeTab: 'approval' })
      expect(activeTab.value).toBeUndefined()
    })

    it('mirrors no request tabs when every portal flag is off', async () => {
      const state = setup()
      await loadRecord(state, incident)
      expect(ids(state.tabs.value)).toEqual(['work', 'approval', 'relation'])
      expect(mockSearchSignaturesApi).not.toHaveBeenCalled()
    })

    it('mirrors request tabs enabled by the portal flags in details-screen order', async () => {
      setPortalFlags({
        allowRequesterToAccestTicketSignatureTab: true,
        allowRequesterToViewAuditTrail: true,
        allowToLinkAsset: true,
        allowToLinkCi: true,
      })
      mockSearchSignaturesApi.mockResolvedValue({ items: [{ id: 1 }] })
      const state = setup()
      await loadRecord(state, incident)
      expect(mockSearchSignaturesApi).toHaveBeenCalledWith('request', 1, undefined, 1, 0)
      expect(ids(state.tabs.value)).toEqual([
        'work',
        'linked_asset',
        'linked_ci',
        'approval',
        'signature',
        'relation',
        'activity',
      ])
    })

    it('uses the portal signature flag instead of technician signature rights', async () => {
      mockAllowedModules.value = [...MODULE_VIEW_PERMISSIONS, 'request.digital_signature.view']
      mockSearchSignaturesApi.mockResolvedValue({ items: [{ id: 1 }] })
      const state = setup()
      await loadRecord(state, incident)
      expect(mockSearchSignaturesApi).not.toHaveBeenCalled()
      expect(ids(state.tabs.value)).not.toContain('signature')
    })

    it('needs the "others" link flags for incidents raised by someone else', async () => {
      setPortalFlags({ allowToLinkAsset: true, allowToLinkCi: true, allowToLinkOthersCi: true })
      const state = setup()
      await loadRecord(state, { ...incident, requesterId: 99 })
      expect(ids(state.tabs.value)).not.toContain('linked_asset')
      expect(ids(state.tabs.value)).toContain('linked_ci')
    })

    it('hides linked tabs for unlicensed modules', async () => {
      setPortalFlags({ allowToLinkAsset: true, allowToLinkCi: true })
      mockAvailableModules.value = []
      const state = setup()
      await loadRecord(state, incident)
      expect(ids(state.tabs.value)).not.toContain('linked_asset')
      expect(ids(state.tabs.value)).not.toContain('linked_ci')
    })

    it('takes service request link permissions from the service catalog', async () => {
      setPortalFlags({ allowToLinkAsset: true })
      mockGetServiceCatalogApi.mockResolvedValue({
        allowRequesterToLinkMyAsset: false,
        allowRequesterToLinkMyCi: true,
      })
      const state = setup()
      await loadRecord(state, {
        id: 1,
        requestType: 'service_request',
        requesterId: 10,
        serviceCatalogId: 4,
      })
      expect(mockGetServiceCatalogApi).toHaveBeenCalledWith(
        4,
        { archived: true, skipValidate: true },
        true
      )
      expect(ids(state.tabs.value)).not.toContain('linked_asset')
      expect(ids(state.tabs.value)).toContain('linked_ci')
    })

    it('hides service request linked tabs when the catalog lookup fails', async () => {
      mockGetServiceCatalogApi.mockRejectedValue(new Error('fail'))
      const state = setup()
      await loadRecord(state, { id: 1, requestType: 'service_request', serviceCatalogId: 4 })
      expect(ids(state.tabs.value)).not.toContain('linked_asset')
      expect(ids(state.tabs.value)).not.toContain('linked_ci')
    })

    it('mirrors change tabs only when requesters may access their changes', async () => {
      const ownTabs = [{ id: 'work' }, { id: 'planning' }, { id: 'approval' }, { id: 'relation' }]
      const blocked = setup({ moduleName: 'change', ownTabs })
      await loadRecord(blocked, { id: 1 })
      expect(ids(blocked.tabs.value)).toEqual(['work', 'planning', 'approval', 'relation'])

      setPortalFlags({ allowReqToAccessMyChanges: true })
      const allowed = setup({ moduleName: 'change', ownTabs })
      await loadRecord(allowed, { id: 1 })
      expect(ids(allowed.tabs.value)).toEqual([
        'work',
        'planning',
        'ticket_work',
        'task',
        'approval',
        'relation',
      ])
    })

    it('shows the change signature tab when the portal flag is on and signatures exist', async () => {
      setPortalFlags({
        allowReqToAccessMyChanges: true,
        allowRequesterToAccestTicketSignatureTab: true,
      })
      mockSearchSignaturesApi.mockResolvedValue({ items: [{ id: 1 }] })
      const state = setup({ moduleName: 'change' })
      await loadRecord(state, { id: 1 })
      expect(mockSearchSignaturesApi).toHaveBeenCalledWith('change', 1, undefined, 1, 0)
      expect(ids(state.tabs.value)).toContain('signature')
    })

    it.each(['problem', 'release', 'purchase', 'asset_hardware'])(
      'does not mirror %s approvals',
      async (moduleName) => {
        setPortalFlags(Object.fromEntries(PORTAL_FLAGS.map((flag) => [flag, true])))
        const state = setup({ moduleName })
        await loadRecord(state, { id: 1 })
        expect(ids(state.tabs.value)).toEqual(['work', 'approval', 'relation'])
      }
    )

    it('keeps requesters out of the asset Notes panel', async () => {
      const state = setup({ moduleName: 'asset_hardware' })
      await loadRecord(state, { id: 1 })
      expect(state.sidebarAccess.value).toEqual({ panels: ['properties', 'attachments'] })
    })
  })

  describe('form rule hidden tabs', () => {
    it('hides the tabs a form rule hides on the request details screen', async () => {
      const state = setup({ ruleHiddenTabIds: ['work', 'approval', 'relation', 'activity'] })
      await loadRecord(state, { id: 1 })
      expect(ids(state.tabs.value)).toEqual(['work', 'task', 'resolution'])
    })

    it('applies rule changes reported after the record loads', async () => {
      const state = setup()
      await loadRecord(state, { id: 1 })
      expect(ids(state.tabs.value)).toContain('task')
      state.ruleHiddenTabIds.value = ['task']
      expect(ids(state.tabs.value)).not.toContain('task')
      state.ruleHiddenTabIds.value = []
      expect(ids(state.tabs.value)).toContain('task')
    })

    it('hides the portal Linked Asset / Linked CI tabs when the Relation tab is hidden', async () => {
      mockIsPortalLogin.value = true
      setPortalFlags({ allowToLinkAsset: true, allowToLinkCi: true })
      const state = setup({ ruleHiddenTabIds: ['relation'] })
      await loadRecord(state, { id: 1, requestType: 'incident', requesterId: 10 })
      expect(ids(state.tabs.value)).not.toEqual(
        expect.arrayContaining(['linked_asset', 'linked_ci', 'relation'])
      )
      expect(ids(state.tabs.value)).toContain('work')
    })

    it('moves off the active tab once a rule hides it', async () => {
      const state = setup({ activeTab: 'task' })
      await loadRecord(state, { id: 1 })
      state.ruleHiddenTabIds.value = ['task']
      await nextTick()
      expect(state.activeTabKey.value).toBe('work')
    })

    it('ignores rule-hidden ids for non-ticket approvals', () => {
      const { tabs } = setup({ moduleName: 'purchase', ruleHiddenTabIds: ['approval'] })
      expect(ids(tabs.value)).toContain('approval')
    })
  })
})
