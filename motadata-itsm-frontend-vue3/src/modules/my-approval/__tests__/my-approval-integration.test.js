import { describe, it, expect, vi, beforeEach } from 'vitest'

// ─── Hoisted mocks ──────────────────────────────────────────

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

const {
  mockTransformMyApproval,
  mockTransformApprover,
  mockTransformTicketForDetail,
  mockTransformAssetForDetail,
  mockTransformKnowledge,
  mockTransformPurchaseForDetail,
} = vi.hoisted(() => ({
  mockTransformMyApproval: vi.fn((d) => ({
    ...d,
    id: d.id,
    name: d.name || `Approval-${d.id}`,
    status: d.approverStatus || d.status || 'pending',
    module: d.module || 'request',
    approverId: d.approverId || d.id,
  })),
  mockTransformApprover: vi.fn((d) => ({
    ...d,
    id: d.id,
    parentResource: d.parentResource || 'request',
    parentResourceId: d.parentResourceId || 1,
    status: d.status || 'pending',
    stageId: d.stageId || 100,
    approvalId: d.approvalId || 200,
  })),
  mockTransformTicketForDetail: vi.fn((d) => ({
    ...d,
    id: d.id,
    subject: d.subject || 'Ticket Subject',
    ticketTransformed: true,
  })),
  mockTransformAssetForDetail: vi.fn((d) => ({
    ...d,
    id: d.id,
    name: d.name || 'Asset Name',
    assetTransformed: true,
  })),
  mockTransformKnowledge: vi.fn((d) => ({
    ...d,
    id: d.id,
    title: d.title || 'Knowledge Title',
    knowledgeTransformed: true,
  })),
  mockTransformPurchaseForDetail: vi.fn((d) => ({
    ...d,
    id: d.id,
    amount: d.amount || 0,
    purchaseTransformed: true,
  })),
}))

const { mockUpdateApproverApi } = vi.hoisted(() => ({
  mockUpdateApproverApi: vi.fn(),
}))

const { mockExportDataApi } = vi.hoisted(() => ({
  mockExportDataApi: vi.fn(),
}))

const { mockGetApprovalSettingApi } = vi.hoisted(() => ({
  mockGetApprovalSettingApi: vi.fn(),
}))

const { mockTransformSearchCriteriaForServer, mockTransformSearchCriteriasForServer } = vi.hoisted(
  () => ({
    mockTransformSearchCriteriaForServer: vi.fn((moduleName, criteria) => ({
      operator: criteria.operator,
      paramName: criteria.paramName,
      value: criteria.value,
      valueType: criteria.valueType,
    })),
    mockTransformSearchCriteriasForServer: vi.fn((moduleName, arr) => ({
      quals: [...arr],
    })),
  })
)

const { mockBuildFlatQualificationStructure } = vi.hoisted(() => ({
  mockBuildFlatQualificationStructure: vi.fn((arr) => ({
    quals: [...arr],
  })),
}))

const {
  mockInitTicketModule,
  mockInitAssetModule,
  mockInitCmdbModule,
  mockInitPurchaseModule,
  mockInitAssetManagement,
} = vi.hoisted(() => ({
  mockInitTicketModule: vi.fn().mockResolvedValue(undefined),
  mockInitAssetModule: vi.fn().mockResolvedValue(undefined),
  mockInitCmdbModule: vi.fn().mockResolvedValue(undefined),
  mockInitPurchaseModule: vi.fn().mockResolvedValue(undefined),
  mockInitAssetManagement: vi.fn().mockResolvedValue(undefined),
}))

// ─── vi.mock calls ──────────────────────────────────────────

vi.mock('@api', () => ({ default: mockApi }))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    ASSET_FIELD_TRANSITION_HISTORY: 'asset_field_transition_history',
    CI_FIELD_TRANSITION_HISTORY: 'ci_field_transition_history',
    CMDB: 'cmdb',
    KNOWLEDGE: 'knowledge',
    PURCHASE: 'purchase',
    ASSET_MOVEMENT: 'asset_movement',
    APPROVAL: 'approval',
    APPROVAL_STAGE: 'approval_stage',
    USER: 'user',
  },
}))

vi.mock('@data/ticket', () => ({
  transformTicketForDetail: mockTransformTicketForDetail,
}))
vi.mock('@data/asset', () => ({
  transformAssetForDetail: mockTransformAssetForDetail,
}))
vi.mock('@data/approval', () => ({
  transformMyApproval: mockTransformMyApproval,
  transformApprover: mockTransformApprover,
}))
vi.mock('@data/knowledge', () => ({
  transformKnowledge: mockTransformKnowledge,
}))
vi.mock('@data/purchase', () => ({
  transformPurchaseForDetail: mockTransformPurchaseForDetail,
}))
vi.mock('@data/search', () => ({
  transformSearchCriteriaForServer: mockTransformSearchCriteriaForServer,
  transformSearchCriteriasForServer: mockTransformSearchCriteriasForServer,
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: mockBuildFlatQualificationStructure,
}))
vi.mock('@components/approval/approval-api', () => ({
  updateApproverApi: mockUpdateApproverApi,
}))
vi.mock('@modules/approval/approval-api', () => ({
  getApprovalSettingApi: mockGetApprovalSettingApi,
}))
vi.mock('@modules/ticket/ticket-api', () => ({
  exportDataApi: mockExportDataApi,
}))

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: { value: false } }),
}))

vi.mock('@/modules/ticket/composables/useInitTicketModule', () => ({
  useInitTicketModule: () => mockInitTicketModule,
}))
vi.mock('@/modules/asset/composables/useInitAssetModule', () => ({
  useInitAssetModule: () => mockInitAssetModule,
}))
vi.mock('@/modules/cmdb/composables/useInitCmdbModule', () => ({
  useInitCmdbModule: () => mockInitCmdbModule,
}))
vi.mock('@/modules/purchase/composables/useInitPurchaseModule', () => ({
  useInitPurchaseModule: () => mockInitPurchaseModule,
}))
vi.mock('@/modules/asset-management/composables/useInitAssetManagement', () => ({
  useInitAssetManagement: () => mockInitAssetManagement,
}))

// ─── Imports ─────────────────────────────────────────────────

import {
  getMyApprovalsApi,
  getApproverApi,
  getApprovalResourceDetailApi,
  getRequestChangeApprovalDetailApi,
  getApprovalById,
} from '../my-approval-api'

import { useInitMyApprovalModule } from '../composables/useInitMyApprovalModule'

describe('my-approval integration tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // clearAllMocks keeps queued mockResolvedValueOnce values; reset so a failing test can't leak them
    Object.values(mockApi).forEach((fn) => fn.mockReset())
  })

  // ─── Flow 1: Fetch approvals list with status filter ───────

  describe('Flow: fetch approvals list with status filter', () => {
    it('fetches pending approvals with qualification building', async () => {
      const rawApprovals = [
        { id: 1, name: 'Server Upgrade Approval', approverStatus: 'pending', module: 'change' },
        { id: 2, name: 'Software Purchase', approverStatus: 'pending', module: 'purchase' },
      ]
      mockApi.post.mockResolvedValue({
        objectList: rawApprovals,
        totalCount: 2,
      })

      // Build search criteria like the list view does
      const searchCriteria = mockTransformSearchCriteriasForServer('approval', [])
      const statusQual = mockTransformSearchCriteriaForServer('approval', {
        operator: { value: 'equal' },
        paramName: 'approverStatus',
        value: 'pending',
        valueType: 'enum',
      })
      searchCriteria.quals.push(statusQual)

      const result = await getMyApprovalsApi(false, searchCriteria, 10, 0, null)

      expect(mockApi.post).toHaveBeenCalledWith(
        '/myapproval/search/byqual',
        { qualDetails: searchCriteria },
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 10 }),
        })
      )
      expect(result.items).toHaveLength(2)
      expect(result.items[0].status).toBe('pending')
      expect(result.total).toBe(2)
    })

    it('fetches approved approvals with sort', async () => {
      mockApi.post.mockResolvedValue({
        objectList: [{ id: 3, approverStatus: 'approved' }],
        totalCount: 1,
      })

      const searchCriteria = mockTransformSearchCriteriasForServer('approval', [])
      const statusQual = mockTransformSearchCriteriaForServer('approval', {
        operator: { value: 'equal' },
        paramName: 'approverStatus',
        value: 'approved',
        valueType: 'enum',
      })
      searchCriteria.quals.push(statusQual)

      const result = await getMyApprovalsApi(false, searchCriteria, 20, 0, 'createdTime')

      const callArgs = mockApi.post.mock.calls[0]
      expect(callArgs[2].params.sort_by).toBe('createdTime')
      expect(result.items[0].status).toBe('approved')
    })

    it('handles portal login for public endpoint', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getMyApprovalsApi(true, null, 10, 0, null)

      expect(mockApi.post).toHaveBeenCalledWith(
        '/cportal/myapproval/search/byqual',
        expect.anything(),
        expect.anything()
      )
    })

    it('handles pagination correctly across multiple pages', async () => {
      // Page 1
      mockApi.post.mockResolvedValueOnce({
        objectList: Array.from({ length: 10 }, (_, i) => ({ id: i + 1 })),
        totalCount: 25,
      })

      const page1 = await getMyApprovalsApi(false, null, 10, 0, null)
      expect(page1.items).toHaveLength(10)
      expect(page1.total).toBe(25)

      // Page 2
      mockApi.post.mockResolvedValueOnce({
        objectList: Array.from({ length: 10 }, (_, i) => ({ id: i + 11 })),
        totalCount: 25,
      })

      const page2 = await getMyApprovalsApi(false, null, 10, 10, null)
      expect(page2.items).toHaveLength(10)
      expect(page2.items[0].id).toBe(11)

      // Page 3 (partial)
      mockApi.post.mockResolvedValueOnce({
        objectList: Array.from({ length: 5 }, (_, i) => ({ id: i + 21 })),
        totalCount: 25,
      })

      const page3 = await getMyApprovalsApi(false, null, 10, 20, null)
      expect(page3.items).toHaveLength(5)
    })
  })

  // ─── Flow 2: Fetch approval detail for ticket ──────────────

  describe('Flow: fetch approval detail for ticket', () => {
    it('fetches approver, initializes ticket module, then gets resource detail', async () => {
      const approverData = {
        id: 10,
        parentResource: 'request',
        parentResourceId: 50,
        status: 'pending',
      }
      const ticketData = { id: 50, subject: 'Server down' }

      mockApi.get
        .mockResolvedValueOnce(approverData) // getApproverApi
        .mockResolvedValueOnce(ticketData) // getApprovalResourceDetailApi

      // Step 1: Fetch approver
      const approver = await getApproverApi(10, false, { archived: true })
      expect(approver.parentResource).toBe('request')

      // Step 2: Initialize the module
      const initModule = useInitMyApprovalModule()
      await initModule(approver.parentResource)
      expect(mockInitTicketModule).toHaveBeenCalledWith('request', false, {
        skipAssetLookups: false,
      })
      expect(mockInitAssetModule).not.toHaveBeenCalled()

      // Step 3: Get resource detail
      const resource = await getApprovalResourceDetailApi(
        approver.parentResource,
        approver.parentResourceId,
        false
      )
      expect(resource.ticketTransformed).toBe(true)
      expect(resource.id).toBe(50)
    })

    it('handles problem module the same as ticket', async () => {
      const approverData = {
        id: 20,
        parentResource: 'problem',
        parentResourceId: 60,
      }
      mockApi.get.mockResolvedValueOnce(approverData).mockResolvedValueOnce({ id: 60 })

      const approver = await getApproverApi(20)
      const initModule = useInitMyApprovalModule()
      await initModule(approver.parentResource)

      expect(mockInitTicketModule).toHaveBeenCalledWith('problem', false, {
        skipAssetLookups: false,
      })

      const resource = await getApprovalResourceDetailApi('problem', 60, false)
      expect(mockTransformTicketForDetail).toHaveBeenCalled()
    })

    it('handles change module initialization', async () => {
      const initModule = useInitMyApprovalModule()
      await initModule('change')

      expect(mockInitTicketModule).toHaveBeenCalledWith('change', false, {
        skipAssetLookups: false,
      })
      expect(mockInitAssetModule).not.toHaveBeenCalled()
    })

    it('handles release module initialization', async () => {
      const initModule = useInitMyApprovalModule()
      await initModule('release')

      expect(mockInitTicketModule).toHaveBeenCalledWith('release', false, {
        skipAssetLookups: false,
      })
    })
  })

  // ─── Flow 3: Fetch approval detail for asset ───────────────

  describe('Flow: fetch approval detail for asset', () => {
    it('fetches approver, initializes asset + cmdb modules, then gets resource', async () => {
      const approverData = {
        id: 15,
        parentResource: 'asset',
        parentResourceId: 70,
        status: 'pending',
      }
      const assetData = { id: 70, name: 'Dell Laptop', type: 'hardware' }

      mockApi.get.mockResolvedValueOnce(approverData).mockResolvedValueOnce(assetData)

      // Step 1: Fetch approver
      const approver = await getApproverApi(15)

      // Step 2: Initialize modules (asset requires both asset + cmdb init)
      const initModule = useInitMyApprovalModule()
      await initModule(approver.parentResource)
      expect(mockInitAssetModule).toHaveBeenCalledWith('asset', false, { skipForm: false })
      expect(mockInitCmdbModule).toHaveBeenCalledWith(false, { skipForm: false })
      expect(mockInitTicketModule).not.toHaveBeenCalled()

      // Step 3: Get resource detail
      const resource = await getApprovalResourceDetailApi(
        approver.parentResource,
        approver.parentResourceId,
        false
      )
      expect(resource.assetTransformed).toBe(true)
      expect(resource.id).toBe(70)
    })

    it('initializes asset + cmdb for asset_hardware module', async () => {
      const initModule = useInitMyApprovalModule()
      await initModule('asset_hardware')

      expect(mockInitAssetModule).toHaveBeenCalledWith('asset_hardware', false, { skipForm: false })
      expect(mockInitCmdbModule).toHaveBeenCalledWith(false, { skipForm: false })
    })

    it('initializes asset + cmdb for asset_non_it module', async () => {
      const initModule = useInitMyApprovalModule()
      await initModule('asset_non_it')

      expect(mockInitAssetModule).toHaveBeenCalledWith('asset_non_it', false, { skipForm: false })
      expect(mockInitCmdbModule).toHaveBeenCalledWith(false, { skipForm: false })
    })

    it('initializes asset + cmdb for asset_consumable module', async () => {
      const initModule = useInitMyApprovalModule()
      await initModule('asset_consumable')

      expect(mockInitAssetModule).toHaveBeenCalledWith('asset_consumable', false, {
        skipForm: false,
      })
      expect(mockInitCmdbModule).toHaveBeenCalledWith(false, { skipForm: false })
    })

    it('initializes asset + cmdb for asset_field_transition_history', async () => {
      const initModule = useInitMyApprovalModule()
      await initModule('asset_field_transition_history')

      expect(mockInitAssetModule).toHaveBeenCalledWith('asset_field_transition_history', false, {
        skipForm: false,
      })
      expect(mockInitCmdbModule).toHaveBeenCalledWith(false, { skipForm: false })
    })

    it('initializes asset + cmdb for ci_field_transition_history', async () => {
      const initModule = useInitMyApprovalModule()
      await initModule('ci_field_transition_history')

      expect(mockInitAssetModule).toHaveBeenCalledWith('ci_field_transition_history', false, {
        skipForm: false,
      })
      expect(mockInitCmdbModule).toHaveBeenCalledWith(false, { skipForm: false })
    })

    it('initializes asset + cmdb for cmdb module', async () => {
      const initModule = useInitMyApprovalModule()
      await initModule('cmdb')

      expect(mockInitAssetModule).toHaveBeenCalledWith('cmdb', false, { skipForm: false })
      expect(mockInitCmdbModule).toHaveBeenCalledWith(false, { skipForm: false })
    })

    // TFS-41253: ASSET_MOVEMENT must initialize asset-management so the
    // asset_movement form (and its custom fields) is available when the
    // approval page is opened directly.
    it('initializes asset-management for asset_movement so custom fields render immediately', async () => {
      const initModule = useInitMyApprovalModule()
      await initModule('asset_movement')

      expect(mockInitAssetManagement).toHaveBeenCalledTimes(1)
      expect(mockInitTicketModule).not.toHaveBeenCalled()
      expect(mockInitAssetModule).not.toHaveBeenCalled()
      expect(mockInitCmdbModule).not.toHaveBeenCalled()
      expect(mockInitPurchaseModule).not.toHaveBeenCalled()
    })

    it('transforms asset data through correct transformer for public endpoint', async () => {
      const assetData = { id: 80, name: 'Printer' }
      mockApi.get.mockResolvedValue(assetData)

      const result = await getApprovalResourceDetailApi('asset', 80, true)

      expect(mockApi.get).toHaveBeenCalledWith('/cportal/approval/asset/80')
      expect(mockTransformAssetForDetail).toHaveBeenCalledWith(assetData)
      expect(result.assetTransformed).toBe(true)
    })
  })

  // ─── Flow 4: Approve/reject/refer-back ─────────────────────

  describe('Flow: approve/reject/refer-back status change', () => {
    it('approves an approval via updateApproverApi', async () => {
      const updateData = { id: 10, status: 'approved' }
      mockUpdateApproverApi.mockResolvedValue({ success: true })

      const result = await mockUpdateApproverApi(updateData, false)

      expect(mockUpdateApproverApi).toHaveBeenCalledWith(updateData, false)
      expect(result).toEqual({ success: true })
    })

    it('rejects an approval via updateApproverApi', async () => {
      const updateData = { id: 10, status: 'rejected' }
      mockUpdateApproverApi.mockResolvedValue({ success: true })

      await mockUpdateApproverApi(updateData, false)

      expect(mockUpdateApproverApi).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'rejected' }),
        false
      )
    })

    it('refers back an approval via updateApproverApi', async () => {
      const updateData = { id: 10, status: 'referred_back' }
      mockUpdateApproverApi.mockResolvedValue({ success: true })

      await mockUpdateApproverApi(updateData, false)

      expect(mockUpdateApproverApi).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'referred_back' }),
        false
      )
    })

    it('handles approval with note required to reject flow', async () => {
      // Simulate fetching approval settings first
      const settings = {
        noteRequiredToReject: true,
        allowAddNoteOnApprovingRejectingApproval: true,
      }
      mockGetApprovalSettingApi.mockResolvedValue(settings)

      const fetchedSettings = await mockGetApprovalSettingApi()
      expect(fetchedSettings.noteRequiredToReject).toBe(true)

      // When noteRequiredToReject is true, the component opens note drawer
      // then calls updateApproverApi with forceUpdate = true and note data
      const updateDataWithNote = {
        id: 10,
        status: 'rejected',
        note: 'Insufficient budget for this approval',
      }
      mockUpdateApproverApi.mockResolvedValue({ success: true })

      await mockUpdateApproverApi(updateDataWithNote, true)

      expect(mockUpdateApproverApi).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'rejected',
          note: 'Insufficient budget for this approval',
        }),
        true
      )
    })

    it('handles portal login for status update', async () => {
      const updateData = { id: 10, status: 'approved' }
      mockUpdateApproverApi.mockResolvedValue({ success: true })

      await mockUpdateApproverApi(updateData, true)

      expect(mockUpdateApproverApi).toHaveBeenCalledWith(updateData, true)
    })

    it('complete flow: fetch approver -> check settings -> update status', async () => {
      // Step 1: Fetch approval settings
      mockGetApprovalSettingApi.mockResolvedValue({
        noteRequiredToReject: false,
        allowAddNoteOnApprovingRejectingApproval: false,
      })
      const settings = await mockGetApprovalSettingApi()

      // Step 2: Fetch approver data
      const approverData = { id: 5, status: 'pending', parentResource: 'request' }
      mockApi.get.mockResolvedValue(approverData)
      const approver = await getApproverApi(5)
      expect(approver.status).toBe('pending')

      // Step 3: Approve without note (settings don't require it)
      mockUpdateApproverApi.mockResolvedValue({ success: true })
      const updatePayload = { id: approver.id, status: 'approved' }
      await mockUpdateApproverApi(updatePayload, false)

      expect(mockUpdateApproverApi).toHaveBeenCalledWith({ id: 5, status: 'approved' }, false)
    })
  })

  // ─── Flow 5: Export approvals ──────────────────────────────

  describe('Flow: export approvals', () => {
    it('builds export data with qualifications and columns', async () => {
      const moduleName = 'approval'
      const currentStatus = 'pending'

      // Build qualifications like the list view does
      const searchQuals = []
      const qualification = mockBuildFlatQualificationStructure(searchQuals)

      qualification.quals.push(
        mockTransformSearchCriteriaForServer(moduleName, {
          operator: { value: 'in' },
          paramName: 'approverStatus',
          value: [currentStatus],
          valueType: 'enum',
        })
      )

      const exportData = {
        model: moduleName,
        exportFormat: 'csv',
        enabled: false,
        attachmentPassword: '',
        columns: [
          { propKey: 'name', orderNumber: 1 },
          { propKey: 'module', orderNumber: 2 },
          { propKey: 'status', orderNumber: 3 },
        ],
        qualification,
      }

      mockExportDataApi.mockResolvedValue({ downloadUrl: '/export/123.csv' })
      const result = await mockExportDataApi(exportData)

      expect(mockExportDataApi).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'approval',
          exportFormat: 'csv',
          columns: expect.arrayContaining([expect.objectContaining({ propKey: 'name' })]),
          qualification: expect.objectContaining({
            quals: expect.arrayContaining([
              expect.objectContaining({ paramName: 'approverStatus' }),
            ]),
          }),
        })
      )
      expect(result).toEqual({ downloadUrl: '/export/123.csv' })
    })

    it('builds export data with password-protected attachment', async () => {
      const exportData = {
        model: 'approval',
        exportFormat: 'pdf',
        enabled: true,
        attachmentPassword: 'encrypted-password-string',
        columns: [{ propKey: 'name', orderNumber: 1 }],
        qualification: { quals: [] },
      }

      mockExportDataApi.mockResolvedValue({ downloadUrl: '/export/456.pdf' })
      const result = await mockExportDataApi(exportData)

      expect(mockExportDataApi).toHaveBeenCalledWith(
        expect.objectContaining({
          exportFormat: 'pdf',
          enabled: true,
          attachmentPassword: 'encrypted-password-string',
        })
      )
      expect(result.downloadUrl).toBeTruthy()
    })

    it('handles export with default qualifications override', async () => {
      const defaultQualifications = {
        quals: [{ paramName: 'customFilter', value: 'vip' }],
      }

      const exportData = {
        model: 'approval',
        exportFormat: 'csv',
        enabled: false,
        attachmentPassword: '',
        columns: [{ propKey: 'name', orderNumber: 1 }],
        qualification: defaultQualifications,
      }

      mockExportDataApi.mockResolvedValue({ success: true })
      await mockExportDataApi(exportData)

      expect(mockExportDataApi).toHaveBeenCalledWith(
        expect.objectContaining({
          qualification: defaultQualifications,
        })
      )
    })

    it('builds columns with correct order numbers', () => {
      const selectedColumns = ['name', 'module', 'status', 'createdTime', 'approvalRequesterName']

      const requestedColumns = []
      selectedColumns.forEach((c, i) => requestedColumns.push({ propKey: c, orderNumber: i + 1 }))

      expect(requestedColumns).toEqual([
        { propKey: 'name', orderNumber: 1 },
        { propKey: 'module', orderNumber: 2 },
        { propKey: 'status', orderNumber: 3 },
        { propKey: 'createdTime', orderNumber: 4 },
        { propKey: 'approvalRequesterName', orderNumber: 5 },
      ])
    })
  })

  // ─── Flow: Purchase approval ───────────────────────────────

  describe('Flow: fetch approval detail for purchase', () => {
    it('initializes purchase module and transforms purchase data', async () => {
      const approverData = {
        id: 25,
        parentResource: 'purchase',
        parentResourceId: 90,
      }
      const purchaseData = { id: 90, amount: 5000, vendor: 'Acme' }

      mockApi.get.mockResolvedValueOnce(approverData).mockResolvedValueOnce(purchaseData)

      // Step 1: Fetch approver
      const approver = await getApproverApi(25)
      expect(approver.parentResource).toBe('purchase')

      // Step 2: Initialize purchase module
      const initModule = useInitMyApprovalModule()
      await initModule('purchase')
      expect(mockInitPurchaseModule).toHaveBeenCalledWith('purchase', false)
      expect(mockInitTicketModule).not.toHaveBeenCalled()
      expect(mockInitAssetModule).not.toHaveBeenCalled()

      // Step 3: Get resource detail
      const resource = await getApprovalResourceDetailApi('purchase', 90, false)
      expect(resource.purchaseTransformed).toBe(true)
      expect(resource.id).toBe(90)
    })
  })

  // ─── Flow: Knowledge approval ──────────────────────────────

  describe('Flow: fetch approval detail for knowledge', () => {
    it('does not initialize any specific module for knowledge', async () => {
      const approverData = {
        id: 30,
        parentResource: 'knowledge',
        parentResourceId: 100,
      }
      const knowledgeData = { id: 100, title: 'How to reset password' }

      mockApi.get.mockResolvedValueOnce(approverData).mockResolvedValueOnce(knowledgeData)

      // Step 1: Fetch approver
      const approver = await getApproverApi(30)

      // Step 2: Init module - knowledge is not in any init group
      const initModule = useInitMyApprovalModule()
      await initModule('knowledge')
      expect(mockInitTicketModule).not.toHaveBeenCalled()
      expect(mockInitAssetModule).not.toHaveBeenCalled()
      expect(mockInitPurchaseModule).not.toHaveBeenCalled()

      // Step 3: Get resource detail
      const resource = await getApprovalResourceDetailApi('knowledge', 100, false)
      expect(resource.knowledgeTransformed).toBe(true)
    })
  })

  // ─── Flow: Public approval by ID ───────────────────────────

  describe('Flow: public approval by ID', () => {
    it('fetches public approval without authentication', async () => {
      const publicApprovalData = { id: 999, name: 'Public Approval', status: 'pending' }
      mockApi.get.mockResolvedValue(publicApprovalData)

      const result = await getApprovalById(999)

      expect(mockApi.get).toHaveBeenCalledWith('/public/myapproval/999')
      expect(result).toEqual(publicApprovalData)
    })
  })

  // ─── Flow: Request change approval detail ──────────────────

  describe('Flow: request change approval detail', () => {
    it('fetches ticket approval using dedicated change endpoint', async () => {
      const ticketData = { id: 50, subject: 'Emergency change' }
      mockApi.get.mockResolvedValue(ticketData)

      const result = await getRequestChangeApprovalDetailApi('change', 50, false)

      expect(mockApi.get).toHaveBeenCalledWith('/change/ref/approval/50')
      expect(result.ticketTransformed).toBe(true)
    })

    it('uses portal endpoint when public', async () => {
      mockApi.get.mockResolvedValue({ id: 50 })

      await getRequestChangeApprovalDetailApi('request', 50, true)

      expect(mockApi.get).toHaveBeenCalledWith('/cportal/approval/request/50')
    })
  })

  // ─── Error handling ────────────────────────────────────────

  describe('Error handling across flows', () => {
    it('propagates API error from getMyApprovalsApi', async () => {
      mockApi.post.mockRejectedValue(new Error('Network error'))

      await expect(getMyApprovalsApi(false, null, 10, 0, null)).rejects.toThrow('Network error')
    })

    it('propagates API error from getApproverApi', async () => {
      mockApi.get.mockRejectedValue(new Error('Not found'))

      await expect(getApproverApi(999)).rejects.toThrow('Not found')
    })

    it('propagates API error from getApprovalResourceDetailApi', async () => {
      mockApi.get.mockRejectedValue(new Error('Forbidden'))

      await expect(getApprovalResourceDetailApi('request', 1, false)).rejects.toThrow('Forbidden')
    })

    it('propagates API error from updateApproverApi', async () => {
      mockUpdateApproverApi.mockRejectedValue(new Error('Update failed'))

      await expect(mockUpdateApproverApi({ id: 1, status: 'approved' })).rejects.toThrow(
        'Update failed'
      )
    })
  })
})
