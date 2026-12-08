import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
}))

vi.mock('@data/admin-audit', () => ({
  transformAdminAudit: vi.fn((d) => ({ ...d, _t: 'audit' })),
  transformScheduledOperationAudit: vi.fn((d) => ({ ...d, _t: 'sched' })),
  transformScheduledOperationAuditHistory: vi.fn((d) => ({ ...d, _t: 'hist' })),
  transformDownloadAuditForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, val) => ({ field, op, val })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ quals })),
}))

vi.mock('@motadata/ui', () => ({ errorToast: vi.fn() }))

vi.mock('@utils/notification-helpers', () => ({
  showFileGenerationNotification: vi.fn(),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ infoNotification: vi.fn() }),
}))

import api from '@api'
import {
  buildQualifications,
  getAdminAuditApi,
  getEmailAuditApi,
  getOperationActivityApi,
  getTenantAuditApi,
  getScheduledOperationAuditListApi,
  getScheduledOperationAuditHistoryApi,
  getPiiAuditApi,
  downloadAuditApi,
} from '../admin-audit-api'

describe('admin-audit-api', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('buildQualifications', () => {
    it('returns empty object when no filters', () => {
      expect(buildQualifications({})).toEqual({})
    })

    it('adds startDate+endDate qualification when both present', () => {
      const result = buildQualifications({ startDate: 100, endDate: 200 })
      expect(result).toHaveProperty('qualDetails')
    })

    it('adds moduleName qualification', () => {
      const result = buildQualifications({ moduleName: 'ticket' })
      expect(result).toHaveProperty('qualDetails')
    })

    it('adds ipAddress qualification', () => {
      const result = buildQualifications({ ipAddress: '1.2.3.4' })
      expect(result).toHaveProperty('qualDetails')
    })

    it('adds technicianIds qualification', () => {
      const result = buildQualifications({ technicianIds: [1, 2] })
      expect(result).toHaveProperty('qualDetails')
    })

    it('adds event qualification', () => {
      const result = buildQualifications({ event: 'login' })
      expect(result).toHaveProperty('qualDetails')
    })

    it('returns empty object when only startDate without endDate', () => {
      expect(buildQualifications({ startDate: 100 })).toEqual({})
    })

    it('combines multiple filters into qualDetails', () => {
      const result = buildQualifications({ moduleName: 'ticket', event: 'login' })
      expect(result).toHaveProperty('qualDetails')
    })
  })

  describe('getAdminAuditApi', () => {
    it('posts to /configurationactivity with defaults', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getAdminAuditApi({})
      expect(api.post).toHaveBeenCalledWith('/configurationactivity', {}, expect.objectContaining({ params: { size: 1000, offset: 0 } }))
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('passes custom pageSize and offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getAdminAuditApi({}, 50, 10)
      expect(api.post).toHaveBeenCalledWith('/configurationactivity', {}, expect.objectContaining({ params: { size: 50, offset: 10 } }))
    })

    it('handles empty objectList', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getAdminAuditApi({})
      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })
  })

  describe('getEmailAuditApi', () => {
    it('posts to /emailconfigurationactivity', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 5 })
      const result = await getEmailAuditApi({})
      expect(api.post).toHaveBeenCalledWith('/emailconfigurationactivity', {}, expect.any(Object))
      expect(result.total).toBe(5)
    })
  })

  describe('getOperationActivityApi', () => {
    it('posts to /{moduleName}/operationalactivity', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 2 }], totalCount: 1 })
      const result = await getOperationActivityApi('ticket', {})
      expect(api.post).toHaveBeenCalledWith('/ticket/operationalactivity', {}, expect.any(Object))
      expect(result.items).toHaveLength(1)
    })

    it('returns empty on error', async () => {
      api.post.mockRejectedValueOnce(new Error('fail'))
      const result = await getOperationActivityApi('ticket', {})
      expect(result).toEqual({ items: [], total: 0 })
    })
  })

  describe('getTenantAuditApi', () => {
    it('posts to /tenantactivity', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 3 })
      const result = await getTenantAuditApi({})
      expect(api.post).toHaveBeenCalledWith('/tenantactivity', {}, expect.any(Object))
      expect(result.total).toBe(3)
    })
  })

  describe('getScheduledOperationAuditListApi', () => {
    it('posts to /scheduledoperationactivity', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getScheduledOperationAuditListApi({})
      expect(api.post).toHaveBeenCalledWith('/scheduledoperationactivity', {}, expect.any(Object))
    })
  })

  describe('getScheduledOperationAuditHistoryApi', () => {
    it('gets /scheduledoperationactivity/{id}/records with sort_by', async () => {
      api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getScheduledOperationAuditHistoryApi(99)
      expect(api.get).toHaveBeenCalledWith('/scheduledoperationactivity/99/records', expect.objectContaining({
        params: expect.objectContaining({ sort_by: '-id', size: 1000, offset: 0 }),
      }))
    })

    it('passes additionalUrlParams', async () => {
      api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getScheduledOperationAuditHistoryApi(5, { foo: 'bar' }, 10, 20)
      expect(api.get).toHaveBeenCalledWith('/scheduledoperationactivity/5/records', expect.objectContaining({
        params: expect.objectContaining({ foo: 'bar', size: 10, offset: 20 }),
      }))
    })
  })

  describe('getPiiAuditApi', () => {
    it('posts to /piiaudit/searchbyqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getPiiAuditApi({})
      expect(api.post).toHaveBeenCalledWith('/piiaudit/searchbyqual', {}, expect.any(Object))
    })
  })

  describe('downloadAuditApi', () => {
    it('posts to /analytics/export/{model}/adminaudit with format', async () => {
      api.post.mockResolvedValueOnce({ id: 'ref-1' })
      await downloadAuditApi({ model: 'ticket', exportFormat: 'excel', dataFilter: {} })
      expect(api.post).toHaveBeenCalledWith(
        '/analytics/export/ticket/adminaudit?exporttype=excel',
        expect.any(Object)
      )
    })

    it('handles 429 error with toast', async () => {
      const { errorToast } = await import('@motadata/ui')
      api.post.mockRejectedValueOnce({ response: { status: 429 } })
      await downloadAuditApi({ model: 'ticket', exportFormat: 'excel', dataFilter: {} })
      expect(errorToast).toHaveBeenCalled()
    })

    it('uses empty object when dataFilter is missing', async () => {
      api.post.mockResolvedValueOnce({ id: 'ref-2' })
      await downloadAuditApi({ model: 'problem', exportFormat: 'csv' })
      expect(api.post).toHaveBeenCalled()
    })
  })
})
