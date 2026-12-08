import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({ objectList: [], totalCount: 0 }),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
  getModuleTranslator: () => (k) => k,
  getModulePluaralTranslator: () => (k) => k,
}))

vi.mock('@/utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@ui', () => ({
  successToast: vi.fn(),
}))

vi.mock('@/data/project', () => ({
  transformProjectForList: vi.fn((d) => ({
    ...d,
    _transformed: 'projectList',
  })),
  transformProjectForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'project',
  })),
  transformProject: vi.fn((d) => ({ ...d, _transformed: 'project' })),
  transformMember: vi.fn((d) => ({ ...d, _transformed: 'member' })),
}))

vi.mock('@/data/report', () => ({
  transformExportGridDataForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'export',
  })),
}))

import api from '@/api'
import { isPortalLogin } from '@/utils/auth'
import { successToast } from '@ui'
import {
  searchProjectsApi,
  bulkUpdateMemberApi,
  createApi,
  cloneProjectApi,
  getApi,
  exportDataApi,
  exportPlanningDataApi,
  deleteApi,
  getMembersApi,
  bulkUnarchiveApi,
  bulkPermanentDeleteApi,
  bulkDeleteApi,
  updateApi,
  bulkUpdateApi,
  getRedirectionUrl,
} from '../project-api.js'

describe('project-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isPortalLogin.mockReturnValue(false)
  })

  // ── searchProjectsApi ──
  describe('searchProjectsApi', () => {
    it('calls POST /project/search/byqual', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await searchProjectsApi({ field: 'val' }, 10, 0, 'name')
      expect(api.post).toHaveBeenCalledWith(
        '/project/search/byqual',
        { qualDetails: { field: 'val' } },
        expect.objectContaining({
          params: { offset: 0, size: 10, sort_by: 'name' },
        })
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._transformed).toBe('projectList')
      expect(result.total).toBe(1)
    })

    it('uses /cportal prefix for portal login', async () => {
      isPortalLogin.mockReturnValue(true)
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchProjectsApi(null)
      expect(api.post).toHaveBeenCalledWith(
        '/cportal/project/search/byqual',
        {},
        expect.any(Object)
      )
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await searchProjectsApi()
      expect(api.post).toHaveBeenCalledWith(
        '/project/search/byqual',
        {},
        expect.objectContaining({
          params: expect.objectContaining({ size: 1000, offset: 0 }),
        })
      )
    })

    it('handles missing objectList', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await searchProjectsApi()
      expect(result.items).toEqual([])
    })
  })

  // ── bulkUpdateMemberApi ──
  describe('bulkUpdateMemberApi', () => {
    it('calls PATCH /project/:id/member/role', async () => {
      api.patch.mockResolvedValueOnce({
        successIds: [1, 2],
        failerIds: {},
      })
      const result = await bulkUpdateMemberApi(5, { role: 'admin' })
      expect(api.patch).toHaveBeenCalledWith(
        '/project/5/member/role',
        { role: 'admin' },
        { notify: true }
      )
      expect(successToast).toHaveBeenCalled()
      expect(result.failed).toEqual([])
    })

    it('returns failed items when failerIds present', async () => {
      api.patch.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 3: { userMessage: 'Permission denied' } },
      })
      const result = await bulkUpdateMemberApi(5, { role: 'admin' })
      expect(result.failed).toEqual([{ id: 3, message: 'Permission denied' }])
    })

    it('uses /cportal prefix for portal login', async () => {
      isPortalLogin.mockReturnValue(true)
      api.patch.mockResolvedValueOnce({ successIds: [1], failerIds: {} })
      await bulkUpdateMemberApi(5, { role: 'admin' })
      expect(api.patch).toHaveBeenCalledWith(
        '/cportal/project/5/member/role',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  // ── createApi ──
  describe('createApi', () => {
    it('calls POST /project with transformed data', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createApi({ name: 'New Project' })
      expect(api.post).toHaveBeenCalledWith(
        '/project',
        expect.objectContaining({ _forServer: 'project' }),
        expect.any(Object)
      )
    })

    it('uses /cportal prefix for portal login', async () => {
      isPortalLogin.mockReturnValue(true)
      api.post.mockResolvedValueOnce({ id: 1 })
      await createApi({ name: 'New Project' })
      expect(api.post).toHaveBeenCalledWith(
        '/cportal/project',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  // ── cloneProjectApi ──
  describe('cloneProjectApi', () => {
    it('calls POST /project/clone/:id', async () => {
      api.post.mockResolvedValueOnce({ id: 2 })
      await cloneProjectApi({ name: 'Clone' }, 1)
      expect(api.post).toHaveBeenCalledWith(
        '/project/clone/1',
        expect.objectContaining({ _forServer: 'project' }),
        expect.any(Object)
      )
    })
  })

  // ── getApi ──
  describe('getApi', () => {
    it('calls GET /project/:id', async () => {
      api.get.mockResolvedValueOnce({ id: 1, name: 'Project' })
      const result = await getApi(1)
      expect(api.get).toHaveBeenCalledWith('/project/1')
      expect(result._transformed).toBe('project')
    })

    it('uses /cportal prefix for portal login', async () => {
      isPortalLogin.mockReturnValue(true)
      api.get.mockResolvedValueOnce({ id: 1 })
      await getApi(1)
      expect(api.get).toHaveBeenCalledWith('/cportal/project/1')
    })
  })

  // ── exportDataApi ──
  describe('exportDataApi', () => {
    it('calls POST /analytics/export/griddata', async () => {
      api.post.mockResolvedValueOnce({})
      await exportDataApi({ model: 'project' })
      expect(api.post).toHaveBeenCalledWith(
        '/analytics/export/griddata',
        expect.objectContaining({ _forServer: 'export' }),
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('uses /cportal in analytics path for portal login', async () => {
      isPortalLogin.mockReturnValue(true)
      api.post.mockResolvedValueOnce({})
      await exportDataApi({ model: 'project' })
      expect(api.post).toHaveBeenCalledWith(
        '/analytics/cportal/export/griddata',
        expect.any(Object),
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  // ── exportPlanningDataApi ──
  describe('exportPlanningDataApi', () => {
    it('calls POST /analytics/cportal/export/project/planning', async () => {
      api.post.mockResolvedValueOnce({})
      await exportPlanningDataApi({ model: 'project' })
      expect(api.post).toHaveBeenCalledWith(
        '/analytics/cportal/export/project/planning',
        expect.objectContaining({ _forServer: 'export' }),
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  // ── deleteApi ──
  describe('deleteApi', () => {
    it('calls DELETE /project/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteApi(5)
      expect(api.delete).toHaveBeenCalledWith('/project/5', expect.any(Object))
    })

    it('passes additional URL params', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteApi(5, { force: true })
      expect(api.delete).toHaveBeenCalledWith(
        '/project/5',
        expect.objectContaining({
          params: { force: true },
        })
      )
    })
  })

  // ── getMembersApi ──
  describe('getMembersApi', () => {
    it('calls GET /project/memberdata/:id', async () => {
      api.get.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getMembersApi(5, 10, 0)
      expect(api.get).toHaveBeenCalledWith('/project/memberdata/5', {
        params: { offset: 0, size: 10 },
        notify: false,
      })
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._transformed).toBe('member')
      expect(result.total).toBe(1)
    })

    it('uses default size when pageSize is falsy', async () => {
      api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getMembersApi(5)
      expect(api.get).toHaveBeenCalledWith('/project/memberdata/5', {
        params: { offset: 0, size: 1000 },
        notify: false,
      })
    })
  })

  // ── bulkUnarchiveApi ──
  describe('bulkUnarchiveApi', () => {
    it('calls PATCH /project/bulk/unarchive and resolves { failed: [] } on success', async () => {
      api.patch.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
      const result = await bulkUnarchiveApi([1, 2])
      expect(api.patch).toHaveBeenCalledWith('/project/bulk/unarchive', { objectIds: [1, 2] })
      expect(result.failed).toEqual([])
    })

    it('resolves { failed: [...] } when failerIds present', async () => {
      api.patch.mockResolvedValueOnce({
        successIds: null,
        failerIds: { 1: { userMessage: 'X' } },
      })
      const result = await bulkUnarchiveApi([1])
      expect(result.failed).toEqual([{ id: 1, message: 'X' }])
    })
  })

  // ── bulkPermanentDeleteApi ──
  describe('bulkPermanentDeleteApi', () => {
    it('calls DELETE /project/bulk/permanentdelete and resolves { failed: [] } on success', async () => {
      api.delete.mockResolvedValueOnce({ successIds: [1, 2], failerIds: {} })
      const result = await bulkPermanentDeleteApi([1, 2])
      expect(api.delete).toHaveBeenCalledWith(
        '/project/bulk/permanentdelete',
        expect.objectContaining({
          data: { objectIds: [1, 2] },
        })
      )
      expect(result.failed).toEqual([])
    })

    it('resolves { failed: [...] } when failerIds present', async () => {
      api.delete.mockResolvedValueOnce({
        successIds: null,
        failerIds: { 1: { userMessage: 'X' } },
      })
      const result = await bulkPermanentDeleteApi([1])
      expect(result.failed).toEqual([{ id: 1, message: 'X' }])
    })
  })

  // ── bulkDeleteApi ──
  describe('bulkDeleteApi', () => {
    it('calls DELETE /project/bulk/delete', async () => {
      api.delete.mockResolvedValueOnce({
        successIds: [1, 2],
        failerIds: {},
      })
      const result = await bulkDeleteApi([1, 2])
      expect(api.delete).toHaveBeenCalledWith('/project/bulk/delete', {
        data: { objectIds: [1, 2] },
        params: {},
      })
      expect(successToast).toHaveBeenCalled()
      expect(result.failed).toEqual([])
    })

    it('returns failed items', async () => {
      api.delete.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 3: { userMessage: 'Error' } },
      })
      const result = await bulkDeleteApi([3])
      expect(result.failed).toEqual([{ id: 3, message: 'Error' }])
    })

    it('passes additional URL params', async () => {
      api.delete.mockResolvedValueOnce({
        successIds: [1],
        failerIds: {},
      })
      await bulkDeleteApi([1], { force: true })
      expect(api.delete).toHaveBeenCalledWith('/project/bulk/delete', {
        data: { objectIds: [1] },
        params: { force: true },
      })
    })
  })

  // ── updateApi ──
  describe('updateApi', () => {
    it('calls PATCH /project/:id with transformed data', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateApi({ id: 1, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        '/project/1',
        expect.objectContaining({ _forServer: 'project' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('project')
    })
  })

  // ── bulkUpdateApi ──
  describe('bulkUpdateApi', () => {
    it('calls PATCH /project/bulk/update', async () => {
      api.patch.mockResolvedValueOnce({
        successIds: [1, 2],
        failerIds: {},
      })
      const result = await bulkUpdateApi([1, 2], { status: 'active' }, 'project', 'update')
      expect(api.patch).toHaveBeenCalledWith(
        '/project/bulk/update',
        {
          objectIds: [1, 2],
          updateMap: expect.objectContaining({ _forServer: 'project' }),
        },
        { notify: true }
      )
      expect(successToast).toHaveBeenCalled()
      expect(result.failed).toEqual([])
    })

    it('uses "add" action text when action is add', async () => {
      api.patch.mockResolvedValueOnce({
        successIds: [1],
        failerIds: {},
      })
      await bulkUpdateApi([1], { status: 'active' }, 'member', 'add')
      expect(successToast).toHaveBeenCalledWith(expect.stringContaining('added_successfully'))
    })

    it('uses "update" action text for multiple success', async () => {
      api.patch.mockResolvedValueOnce({
        successIds: [1, 2],
        failerIds: {},
      })
      await bulkUpdateApi([1, 2], {}, 'project', 'update')
      expect(successToast).toHaveBeenCalledWith(
        expect.stringContaining('updated_successfully_multiple')
      )
    })

    it('returns failed items', async () => {
      api.patch.mockResolvedValueOnce({
        successIds: [],
        failerIds: { 5: { userMessage: 'No access' } },
      })
      const result = await bulkUpdateApi([5], {})
      expect(result.failed).toEqual([{ id: 5, message: 'No access' }])
    })
  })

  // ── getRedirectionUrl ──
  describe('getRedirectionUrl', () => {
    it('calls GET moduleName/:id/accessurl and returns url', async () => {
      api.get.mockResolvedValueOnce({ url: 'https://example.com/project/1' })
      const result = await getRedirectionUrl('project', 1)
      expect(api.get).toHaveBeenCalledWith('project/1/accessurl')
      expect(result).toBe('https://example.com/project/1')
    })

    it('calls GET /cportal/moduleName/:id/accessurl on the support portal', async () => {
      isPortalLogin.mockReturnValue(true)
      api.get.mockResolvedValueOnce({ url: 'https://example.com/support-portal/request/1' })
      await getRedirectionUrl('request', 1)
      expect(api.get).toHaveBeenCalledWith('/cportal/request/1/accessurl')
    })
  })
})
