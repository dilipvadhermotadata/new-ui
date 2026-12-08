import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({ objectList: [], totalCount: 0 }),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
  getModuleTranslator: () => (k) => k,
  getModulePluaralTranslator: () => (k) => k,
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
}))

vi.mock('@data/announcement', () => ({
  transformAnnouncement: vi.fn((d) => ({
    ...d,
    _transformed: 'announcement',
  })),
  transformAnnouncementForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'announcement',
  })),
  transformAnnouncementForReadOnly: vi.fn((d) => ({
    ...d,
    _transformed: 'readOnly',
  })),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({ quals })),
}))

vi.mock('@data/report', () => ({
  transformExportGridDataForServer: vi.fn((d) => ({
    ...d,
    _forServer: 'export',
  })),
}))

import api from '@api'
import { isLoggedIn } from '@utils/auth'
import { buildFlatQualificationStructure } from '@data/qualification'
import {
  getAnnouncementsApi,
  getAnnouncementsInfoApi,
  createAnnouncementApi,
  removeAnnouncementApi,
  updateAnnouncementApi,
  toggleEnableApi,
  getAnnouncementForTechniciansApi,
  getAnnouncementForRequesterApi,
  getTenentAnnouncementNotificationApi,
  exportDataApi,
} from '../announcement-api.js'

describe('announcement-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isLoggedIn.mockReturnValue(true)
  })

  // ── getAnnouncementsApi ──
  describe('getAnnouncementsApi', () => {
    it('calls POST /announcement/search/byqual', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getAnnouncementsApi({}, null, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/announcement/search/byqual',
        { qualDetails: undefined },
        expect.objectContaining({
          params: { offset: 0, size: 10 },
        })
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._transformed).toBe('announcement')
      expect(result.total).toBe(1)
    })

    it('builds qualDetails when searchCriteria has quals', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAnnouncementsApi({}, { quals: [{ field: 'name', value: 'test' }] }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/announcement/search/byqual',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.any(Object)
      )
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAnnouncementsApi({}, null)
      expect(api.post).toHaveBeenCalledWith(
        '/announcement/search/byqual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ size: 1000, offset: 0 }),
        })
      )
    })

    it('handles empty objectList', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getAnnouncementsApi({}, null, 10, 0)
      expect(result.items).toEqual([])
    })
  })

  // ── getAnnouncementsInfoApi ──
  // Lightweight list backing the announcement picker. Same objectList/totalCount
  // envelope as getAnnouncementsApi — only the endpoint differs.
  describe('getAnnouncementsInfoApi', () => {
    it('calls POST /announcement/info/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAnnouncementsInfoApi(undefined, {}, 10, 5)
      expect(api.post).toHaveBeenCalledWith(
        '/announcement/info/search/byqual',
        { qualDetails: undefined },
        expect.objectContaining({
          params: { offset: 5, size: 10 },
          notification: { error: { message: 'error' } },
        })
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._transformed).toBe('announcement')
      expect(result.total).toBe(1)
    })

    it('builds qualDetails when searchCriteria has quals', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const quals = [{ key: 'name' }]
      await getAnnouncementsInfoApi(undefined, { quals }, 10, 0)
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith(quals)
      expect(api.post).toHaveBeenCalledWith(
        '/announcement/info/search/byqual',
        { qualDetails: { quals } },
        expect.any(Object)
      )
    })

    it('omits qualDetails when there are no quals', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAnnouncementsInfoApi(undefined, { quals: [] }, 10, 0)
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
      expect(api.post).toHaveBeenCalledWith(
        '/announcement/info/search/byqual',
        { qualDetails: undefined },
        expect.any(Object)
      )
    })

    it('tolerates an undefined searchCriteria', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAnnouncementsInfoApi(undefined, undefined, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/announcement/info/search/byqual',
        { qualDetails: undefined },
        expect.any(Object)
      )
    })

    it('defaults size to 1000 and offset to 0 when unspecified', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAnnouncementsInfoApi(undefined, {})
      expect(api.post).toHaveBeenCalledWith(
        '/announcement/info/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 1000 } })
      )
    })

    it('honours an explicit size of 0 rather than falling back to 1000', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAnnouncementsInfoApi(undefined, {}, 0, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/announcement/info/search/byqual',
        expect.any(Object),
        expect.objectContaining({ params: { offset: 0, size: 0 } })
      )
    })

    it('handles empty objectList', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getAnnouncementsInfoApi(undefined, {})
      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })
  })

  // ── createAnnouncementApi ──
  describe('createAnnouncementApi', () => {
    it('calls POST announcement with transformed data', async () => {
      api.post.mockResolvedValueOnce({ id: 1, title: 'New' })
      const result = await createAnnouncementApi({ title: 'New' })
      expect(api.post).toHaveBeenCalledWith(
        'announcement',
        expect.objectContaining({ _forServer: 'announcement' }),
        expect.any(Object)
      )
      expect(result._transformed).toBe('announcement')
    })
  })

  // ── removeAnnouncementApi ──
  describe('removeAnnouncementApi', () => {
    it('calls DELETE announcement/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await removeAnnouncementApi({ id: 5 })
      expect(api.delete).toHaveBeenCalledWith('announcement/5', expect.any(Object))
    })
  })

  // ── updateAnnouncementApi ──
  describe('updateAnnouncementApi', () => {
    it('sends only subject and text, never schedule, audience or email choice', async () => {
      api.patch.mockResolvedValueOnce({ id: 1 })
      const result = await updateAnnouncementApi({
        id: 1,
        name: 'Fire drill',
        announcementDescription: '<p>Today</p>',
        startTime: 1,
        endTime: 2,
        showOnSupportPortal: true,
        sendAsEmail: true,
      })
      expect(api.patch).toHaveBeenCalledWith(
        'announcement/1',
        { name: 'Fire drill', detail: '<p>Today</p>' },
        expect.any(Object)
      )
      expect(result._transformed).toBe('announcement')
    })
  })

  // ── toggleEnableApi ──
  describe('toggleEnableApi', () => {
    it('calls PATCH /announcement/:id with data', async () => {
      api.patch.mockResolvedValueOnce({ id: 1, enabled: true })
      const result = await toggleEnableApi(1, { enabled: true })
      expect(api.patch).toHaveBeenCalledWith(
        '/announcement/1',
        { enabled: true },
        expect.any(Object)
      )
      expect(result._transformed).toBe('announcement')
    })
  })

  // ── getAnnouncementForTechniciansApi ──
  describe('getAnnouncementForTechniciansApi', () => {
    it('calls POST /users/announcement', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getAnnouncementForTechniciansApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/users/announcement',
        { qualDetails: undefined },
        expect.objectContaining({
          params: { offset: 0, size: 10 },
        })
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._transformed).toBe('readOnly')
      expect(result.total).toBe(1)
    })

    it('builds qualDetails when searchCriteria has quals', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAnnouncementForTechniciansApi({ quals: [{ field: 'name', value: 'test' }] }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/users/announcement',
        expect.objectContaining({
          qualDetails: expect.any(Object),
        }),
        expect.any(Object)
      )
    })
  })

  // ── getAnnouncementForRequesterApi ──
  describe('getAnnouncementForRequesterApi', () => {
    it('calls POST /cportal/announcement when logged in', async () => {
      isLoggedIn.mockReturnValue(true)
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }],
        totalCount: 1,
      })
      const result = await getAnnouncementForRequesterApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/cportal/announcement',
        { qualDetails: undefined },
        expect.objectContaining({
          params: { offset: 0, size: 10 },
        })
      )
      expect(result.items).toHaveLength(1)
      expect(result.items[0]._transformed).toBe('readOnly')
    })

    it('calls POST /public/announcement when not logged in', async () => {
      isLoggedIn.mockReturnValue(false)
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAnnouncementForRequesterApi({}, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/public/announcement',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  // ── getTenentAnnouncementNotificationApi ──
  describe('getTenentAnnouncementNotificationApi', () => {
    it('calls GET /users/tenant/announcement and returns objectList', async () => {
      api.get.mockResolvedValueOnce({
        objectList: [{ id: 1, title: 'Announcement' }],
      })
      const result = await getTenentAnnouncementNotificationApi()
      expect(api.get).toHaveBeenCalledWith('/users/tenant/announcement')
      expect(result).toEqual([{ id: 1, title: 'Announcement' }])
    })
  })

  // ── exportDataApi ──
  describe('exportDataApi', () => {
    it('calls POST /analytics/export/griddata with transformed data', async () => {
      api.post.mockResolvedValueOnce({})
      await exportDataApi({ model: 'announcement' })
      expect(api.post).toHaveBeenCalledWith(
        '/analytics/export/griddata',
        expect.objectContaining({
          _forServer: 'export',
          qualification: undefined,
        }),
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('builds qualification when data has quals', async () => {
      api.post.mockResolvedValueOnce({})
      await exportDataApi({
        model: 'announcement',
        qualification: { quals: [{ field: 'name', value: 'test' }] },
      })
      expect(api.post).toHaveBeenCalledWith(
        '/analytics/export/griddata',
        expect.objectContaining({
          qualification: expect.any(Object),
        }),
        expect.any(Object),
        expect.any(Object)
      )
    })
  })
})
