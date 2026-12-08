import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('@/api', () => ({ default: mockApi }))
vi.mock('@/constants', () => ({
  default: { CHANGE: 'change', RELEASE: 'release' },
}))
vi.mock('@/data/approval', () => ({
  transformApprovalForServer: vi.fn((d) => d),
  transformApproval: vi.fn((d) => d),
  transformApprovalStage: vi.fn((d) => d),
  transformApprover: vi.fn((d) => d),
  transformApprovalSettings: vi.fn((d) => d),
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (k, o) => k,
  getRootPluaralTranslator: () => (k) => k,
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((...args) => ({ args })),
  buildFlatQualificationStructure: vi.fn((arr) => arr),
}))
vi.mock('@/utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

import {
  generateApprovalApi,
  createApprovalApi,
  getResourceApprovalsApi,
  getResourceApprovalApi,
  getApprovalStageInformationApi,
  getApproversApi,
  updateApproverApi,
  remindApproverApi,
  ignoreApproverApi,
  getApprovalSettingApi,
  reRequestReferredBackApprovalApi,
  deleteApproverApi,
  getMakercheckerUpdateDataApi,
} from '../approval-api'
import { isPortalLogin } from '@/utils/auth'

describe('approval-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('generateApprovalApi calls api.get', () => {
    mockApi.get.mockResolvedValue({})
    generateApprovalApi('request', 1)
    expect(mockApi.get).toHaveBeenCalledWith('request/1/approval/generate')
  })

  it('createApprovalApi calls api.post', () => {
    mockApi.post.mockResolvedValue({})
    createApprovalApi('request', 1, { data: true })
    expect(mockApi.post).toHaveBeenCalledWith(
      'request/1/approval/generate',
      expect.anything(),
      expect.anything()
    )
  })

  it('getResourceApprovalsApi calls api.post with search', async () => {
    mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
    const result = await getResourceApprovalsApi('request', 1, 10, 0)
    expect(mockApi.post).toHaveBeenCalledWith(
      '/request/1/approval/search/byqual',
      expect.anything(),
      expect.anything()
    )
    expect(result.items).toEqual([])
    expect(result.total).toBe(0)
  })

  it('getResourceApprovalApi calls api.get', () => {
    mockApi.get.mockResolvedValue({})
    getResourceApprovalApi('request', 1, 5)
    expect(mockApi.get).toHaveBeenCalledWith('/request/1/approval/5')
  })

  it('getApprovalStageInformationApi calls api.get', () => {
    mockApi.get.mockResolvedValue({})
    getApprovalStageInformationApi(10, 1, {})
    expect(mockApi.get).toHaveBeenCalledWith('/approval/10/stage/1', expect.anything())
  })

  it('getApproversApi calls api.get and transforms result', async () => {
    mockApi.get.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getApproversApi(5, 10, 0)
    expect(mockApi.get).toHaveBeenCalledWith('/approvalstage/5/approver', expect.anything())
    expect(result.items).toHaveLength(1)
    expect(result.total).toBe(1)
  })

  it('updateApproverApi calls api.patch', () => {
    mockApi.patch.mockResolvedValue({})
    updateApproverApi({ id: 1, status: 'approved', notes: 'ok' }, false)
    expect(mockApi.patch).toHaveBeenCalledWith(
      '/approver/1',
      expect.objectContaining({ approverStatus: 'approved' }),
      expect.anything()
    )
  })

  it('updateApproverApi uses cportal prefix when public', () => {
    mockApi.patch.mockResolvedValue({})
    updateApproverApi({ id: 1, status: 'approved' }, true)
    expect(mockApi.patch).toHaveBeenCalledWith(
      '/cportal/approver/1',
      expect.anything(),
      expect.anything()
    )
  })

  it('remindApproverApi calls api.get', () => {
    mockApi.get.mockResolvedValue({})
    remindApproverApi(1)
    expect(mockApi.get).toHaveBeenCalledWith('approver/1/remind', expect.anything())
  })

  it('ignoreApproverApi calls api.get', () => {
    mockApi.get.mockResolvedValue({})
    ignoreApproverApi(1)
    expect(mockApi.get).toHaveBeenCalledWith('approver/1/ignore', expect.anything())
  })

  it('getApprovalSettingApi calls api.get', () => {
    mockApi.get.mockResolvedValue({})
    getApprovalSettingApi()
    expect(mockApi.get).toHaveBeenCalledWith('/approvalsetting')
  })

  it('reRequestReferredBackApprovalApi calls api.get', () => {
    mockApi.get.mockResolvedValue({})
    reRequestReferredBackApprovalApi(3)
    expect(mockApi.get).toHaveBeenCalledWith('/approvalstage/reactivate/3', expect.anything())
  })

  it('deleteApproverApi calls api.delete', () => {
    mockApi.delete.mockResolvedValue({})
    deleteApproverApi(1)
    expect(mockApi.delete).toHaveBeenCalledWith('approver/1', expect.anything())
  })

  it('getMakercheckerUpdateDataApi calls api.get', () => {
    mockApi.get.mockResolvedValue({})
    getMakercheckerUpdateDataApi(5)
    expect(mockApi.get).toHaveBeenCalledWith('/maker_checker/5')
  })

  describe('cportal prefix for portal login', () => {
    beforeEach(() => {
      isPortalLogin.mockReturnValue(true)
    })

    afterEach(() => {
      isPortalLogin.mockReturnValue(false)
    })

    it('getResourceApprovalsApi prefixes /cportal', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getResourceApprovalsApi('request', 1, 10, 0)
      expect(mockApi.post).toHaveBeenCalledWith(
        '/cportal/request/1/approval/search/byqual',
        expect.anything(),
        expect.anything()
      )
    })

    it('getApprovalStageInformationApi prefixes /cportal', () => {
      mockApi.get.mockResolvedValue({})
      getApprovalStageInformationApi(10, 1, {})
      expect(mockApi.get).toHaveBeenCalledWith('/cportal/approval/10/stage/1', expect.anything())
    })

    it('getApproversApi prefixes /cportal', async () => {
      mockApi.get.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 1 })
      await getApproversApi(5, 10, 0)
      expect(mockApi.get).toHaveBeenCalledWith(
        '/cportal/approvalstage/5/approver',
        expect.anything()
      )
    })

    it('getApprovalSettingApi prefixes /cportal', () => {
      mockApi.get.mockResolvedValue({})
      getApprovalSettingApi()
      expect(mockApi.get).toHaveBeenCalledWith('/cportal/approvalsetting')
    })

    it('keeps query params and pagination alongside the prefix', async () => {
      mockApi.get.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getApproversApi(5, 25, 50, { stage: 2 })
      expect(mockApi.get).toHaveBeenCalledWith(
        '/cportal/approvalstage/5/approver',
        expect.objectContaining({
          params: expect.objectContaining({ offset: 50, size: 25, stage: 2 }),
        })
      )
    })
  })
})
