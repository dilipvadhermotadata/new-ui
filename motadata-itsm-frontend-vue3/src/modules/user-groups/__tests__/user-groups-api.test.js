import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  transformQualificationForServer: vi.fn((q) => ({ server: q })),
}))

vi.mock('@/data/user-group', () => ({
  transformUserGroupForList: vi.fn((d) => ({ ...d, forList: true })),
  transformGroupForCrud: vi.fn((d) => ({ ...d, forCrud: true })),
  transformGroupForServer: vi.fn((d) => ({ ...d, forServer: true })),
  transformUserGroup: vi.fn((d) => ({ ...d, transformed: true })),
}))

vi.mock('@/data/user', () => ({
  transformUserForList: vi.fn((d) => ({ ...d, userForList: true })),
}))

vi.mock('@/data/workflow', () => ({
  transformSupportData: vi.fn((d) => ({ ...d, supportData: true })),
}))

vi.mock('@/data/report', () => ({
  transformExportGridDataForServer: vi.fn((d) => ({ ...d, exportForServer: true })),
}))

import api from '@/api'
import {
  getTechnicianGroupsApi,
  getSupportDataApi,
  getGroupsApi,
  createGroupApi,
  getGroupApi,
  updateGroupApi,
  deleteGroupApi,
  groupsPreviewApi,
  exportDataApi,
  getGroupListApi,
} from '../user-groups-api'
import {
  transformQualificationForServer,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import {
  transformUserGroupForList,
  transformGroupForCrud,
  transformGroupForServer,
  transformUserGroup,
} from '@/data/user-group'
import { transformUserForList } from '@/data/user'
import { transformSupportData } from '@/data/workflow'
import { transformExportGridDataForServer } from '@/data/report'

vi.mock('@/utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

describe('user-groups-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── getTechnicianGroupsApi ──────────────────────────────────
  describe('getTechnicianGroupsApi', () => {
    it('POSTs to technician/group/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getTechnicianGroupsApi()
      expect(api.post).toHaveBeenCalledWith(
        '/technician/group/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getTechnicianGroupsApi()
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })

    it('passes explicit limit and offset through', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getTechnicianGroupsApi([], 25, 50)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 25, offset: 50 }) })
      )
    })

    it('returns items and total from response', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getTechnicianGroupsApi()
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })
  })

  // ── getSupportDataApi ───────────────────────────────────────
  describe('getSupportDataApi', () => {
    it('GETs /<type>/group/supporteddata', async () => {
      api.get.mockResolvedValueOnce({ qualifications: [] })
      await getSupportDataApi('requester')
      expect(api.get).toHaveBeenCalledWith('/requester/group/supporteddata')
    })

    it('transforms response through transformSupportData', async () => {
      const raw = { qualifications: [] }
      api.get.mockResolvedValueOnce(raw)
      const result = await getSupportDataApi('requester')
      expect(transformSupportData).toHaveBeenCalledWith(raw)
      expect(result.supportData).toBe(true)
    })

    it('works with technician type', async () => {
      api.get.mockResolvedValueOnce({})
      await getSupportDataApi('technician')
      expect(api.get).toHaveBeenCalledWith('/technician/group/supporteddata')
    })
  })

  // ── getGroupsApi ────────────────────────────────────────────
  describe('getGroupsApi', () => {
    it('POSTs to <type>/group/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getGroupsApi('technician', { quals: [] })
      expect(api.post).toHaveBeenCalledWith(
        '/technician/group/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('defaults offset to 0 and size to 1000', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getGroupsApi('technician', { quals: [] })
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 1000 } })
      )
    })

    it('passes explicit limit and offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getGroupsApi('requester', { quals: [] }, 50, 100)
      expect(api.post).toHaveBeenCalledWith(
        '/requester/group/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ size: 50, offset: 100 }) })
      )
    })

    it('maps objectList through transformUserGroupForList', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
      const result = await getGroupsApi('technician', { quals: [] })
      expect(transformUserGroupForList).toHaveBeenCalledTimes(2)
      expect(result.items).toHaveLength(2)
      expect(result.items[0].forList).toBe(true)
      expect(result.total).toBe(2)
    })

    it('returns empty items when objectList is missing', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getGroupsApi('technician', { quals: [] })
      expect(result.items).toEqual([])
    })

    it('includes qualDetails when non-empty quals are provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const quals = [{ field: 'name', op: 'contains', value: 'test' }]
      await getGroupsApi('technician', { quals })
      expect(buildFlatQualificationStructure).toHaveBeenCalled()
      const body = api.post.mock.calls[0][1]
      expect(body).toHaveProperty('qualDetails')
    })

    it('sets notify: false on request config', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getGroupsApi('technician', { quals: [] })
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ notify: false })
      )
    })
  })

  // ── createGroupApi ──────────────────────────────────────────
  describe('createGroupApi', () => {
    it('POSTs to <type>/group with server-transformed data', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createGroupApi('technician', { name: 'Dev Team' })
      expect(transformGroupForServer).toHaveBeenCalledWith({ name: 'Dev Team' })
      expect(api.post).toHaveBeenCalledWith(
        'technician/group',
        expect.objectContaining({ name: 'Dev Team', forServer: true }),
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('works with requester type', async () => {
      api.post.mockResolvedValueOnce({ id: 2 })
      await createGroupApi('requester', { name: 'Support Group' })
      expect(api.post).toHaveBeenCalledWith(
        'requester/group',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  // ── getGroupApi ─────────────────────────────────────────────
  describe('getGroupApi', () => {
    it('GETs <type>/group/<id>', async () => {
      api.get.mockResolvedValueOnce({ id: 5 })
      await getGroupApi('technician', 5)
      expect(api.get).toHaveBeenCalledWith('technician/group/5')
    })

    it('transforms response through transformGroupForCrud', async () => {
      api.get.mockResolvedValueOnce({ id: 5, name: 'Group 5' })
      const result = await getGroupApi('technician', 5)
      expect(transformGroupForCrud).toHaveBeenCalledWith({ id: 5, name: 'Group 5' })
      expect(result.forCrud).toBe(true)
    })
  })

  // ── updateGroupApi ──────────────────────────────────────────
  describe('updateGroupApi', () => {
    it('PATCHes <type>/group/<id> with server-transformed body', async () => {
      api.patch.mockResolvedValueOnce({ id: 7 })
      await updateGroupApi('technician', { id: 7, name: 'Updated' })
      expect(transformGroupForServer).toHaveBeenCalledWith({ id: 7, name: 'Updated' })
      expect(api.patch).toHaveBeenCalledWith(
        'technician/group/7',
        expect.objectContaining({ id: 7, name: 'Updated', forServer: true }),
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  // ── deleteGroupApi ──────────────────────────────────────────
  describe('deleteGroupApi', () => {
    it('DELETEs <type>/group/<id> with success message', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteGroupApi('technician', 3)
      expect(api.delete).toHaveBeenCalledWith(
        'technician/group/3',
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('works with requester type', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteGroupApi('requester', 10)
      expect(api.delete).toHaveBeenCalledWith('requester/group/10', expect.any(Object))
    })
  })

  // ── groupsPreviewApi ────────────────────────────────────────
  describe('groupsPreviewApi', () => {
    it('POSTs to <type>/group/preview', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await groupsPreviewApi('requester', {})
      expect(api.post).toHaveBeenCalledWith(
        'requester/group/preview',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms qual through transformQualificationForServer when present', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const qual = { groups: [{ id: 1 }] }
      await groupsPreviewApi('requester', { qual, userIds: [1] })
      expect(transformQualificationForServer).toHaveBeenCalledWith(qual)
    })

    it('maps objectList through transformUserForList', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await groupsPreviewApi('requester', {})
      expect(transformUserForList).toHaveBeenCalledTimes(1)
      expect(transformUserForList.mock.calls[0][0]).toEqual({ id: 1 })
      expect(result.items[0].userForList).toBe(true)
      expect(result.total).toBe(1)
    })

    it('passes limit and offset through', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await groupsPreviewApi('requester', {}, 25, 50)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: { size: 25, offset: 50 } })
      )
    })

    it('returns empty items when objectList is absent', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await groupsPreviewApi('requester', {})
      expect(result.items).toEqual([])
    })
  })

  // ── exportDataApi ───────────────────────────────────────────
  describe('exportDataApi', () => {
    it('POSTs to /analytics/export/griddata', async () => {
      api.post.mockResolvedValueOnce({})
      const data = { model: 'user_group', exportFormat: 'excel' }
      await exportDataApi(data)
      const url = api.post.mock.calls[0][0]
      expect(url).toBe('/analytics/export/griddata')
    })

    it('applies transformExportGridDataForServer to the payload', async () => {
      api.post.mockResolvedValueOnce({})
      const data = { model: 'user_group' }
      await exportDataApi(data)
      expect(transformExportGridDataForServer).toHaveBeenCalledWith(data)
      const body = api.post.mock.calls[0][1]
      expect(body.exportForServer).toBe(true)
    })
  })

  // ── getGroupListApi ─────────────────────────────────────────
  describe('getGroupListApi', () => {
    it('POSTs to /group/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getGroupListApi(null)
      expect(api.post).toHaveBeenCalledWith(
        '/group/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('sends empty body when qualifications is null', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getGroupListApi(null)
      const body = api.post.mock.calls[0][1]
      expect(body).toEqual({})
    })

    it('includes qualDetails when qualifications are provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const quals = { groups: [] }
      await getGroupListApi(quals)
      const body = api.post.mock.calls[0][1]
      expect(body).toEqual({ qualDetails: quals })
    })

    it('passes additionalParams to request params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getGroupListApi(null, { size: 50 })
      expect(api.post).toHaveBeenCalledWith(
        '/group/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { size: 50 } })
      )
    })

    it('maps objectList through transformUserGroup', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getGroupListApi(null)
      expect(transformUserGroup).toHaveBeenCalledTimes(1)
      expect(transformUserGroup.mock.calls[0][0]).toEqual({ id: 1 })
      expect(result.items[0].transformed).toBe(true)
      expect(result.total).toBe(1)
    })

    it('sets notify: false on request config', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getGroupListApi(null)
      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ notify: false })
      )
    })
  })
})
