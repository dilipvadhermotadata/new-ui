import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/components/downloads/download-failed-notification.vue', () => ({
  default: { name: 'DownloadFailedNotification', template: '<div />' },
}))

vi.mock('@/data/admin-audit', () => ({
  transformDownloadAuditForServer: vi.fn((d) => d),
}))

vi.mock('@/data/patch-management', () => ({
  transformPatchAudit: vi.fn((item) => ({ ...item, transformed: true })),
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
}))

vi.mock('@ui', () => ({
  errorToast: vi.fn(),
  successNotification: vi.fn(),
}))

import api from '@/api'

import {
  getEoslSyncAuditApi,
  getProcessStatusApi,
  getEoslSyncSettingApi,
  updateEoslSyncSettingApi,
  updateEoslSyncSettingManuallApi,
  downloadAuditApi,
} from '../eosl-management-api'

describe('eosl-management-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getEoslSyncAuditApi', () => {
    it('calls api.post with /configurationactivity endpoint', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getEoslSyncAuditApi({ refModel: ['eosl'] }, 10, 0)
      expect(api.post).toHaveBeenCalledWith(
        '/configurationactivity',
        expect.any(Object),
        expect.objectContaining({ params: { size: 10, offset: 0 } })
      )
    })

    it('returns transformed items and total', async () => {
      api.post.mockResolvedValue({
        objectList: [{ id: 1, action: 'create' }],
        totalCount: 1,
      })
      const result = await getEoslSyncAuditApi({}, 10, 0)
      expect(result.items).toHaveLength(1)
      expect(result.items[0].transformed).toBe(true)
      expect(result.total).toBe(1)
    })

    it('uses defaults when pageSize and offset are omitted', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getEoslSyncAuditApi({})
      expect(api.post).toHaveBeenCalledWith(
        '/configurationactivity',
        expect.any(Object),
        expect.objectContaining({ params: { size: 1000, offset: 0 } })
      )
    })

    it('handles empty objectList', async () => {
      api.post.mockResolvedValue({ totalCount: 5 })
      const result = await getEoslSyncAuditApi({}, 10, 0)
      expect(result.items).toEqual([])
      expect(result.total).toBe(5)
    })
  })

  describe('getProcessStatusApi', () => {
    it('calls api.get /eoslsyncsetting/isrunning', async () => {
      api.get.mockResolvedValue(false)
      const result = await getProcessStatusApi()
      expect(api.get).toHaveBeenCalledWith('/eoslsyncsetting/isrunning')
      expect(result).toBe(false)
    })

    it('returns true when process is running', async () => {
      api.get.mockResolvedValue(true)
      const result = await getProcessStatusApi()
      expect(result).toBe(true)
    })
  })

  describe('getEoslSyncSettingApi', () => {
    it('calls api.get /eoslsyncsetting', async () => {
      api.get.mockResolvedValue({
        enableSchedule: true,
        notifyTechnicianIds: [1],
        flotoSchedule: { recurringStartHour: 8 },
        lastSyncDate: 1000000,
        proxyConfigId: 5,
      })
      const result = await getEoslSyncSettingApi()
      expect(api.get).toHaveBeenCalledWith('/eoslsyncsetting')
      expect(result.enableSchedule).toBe(true)
      expect(result.recurringStartHour).toBe(8)
      expect(result.lastSyncDate).toBe(1000000)
    })

    it('returns recurringStartHour 0 when flotoSchedule is absent', async () => {
      api.get.mockResolvedValue({
        enableSchedule: false,
        notifyTechnicianIds: [],
        lastSyncDate: 0,
        proxyConfigId: null,
      })
      const result = await getEoslSyncSettingApi()
      expect(result.recurringStartHour).toBe(0)
    })
  })

  describe('updateEoslSyncSettingApi', () => {
    it('calls api.patch /eoslsyncsetting with transformed data', async () => {
      api.patch.mockResolvedValue({
        enableSchedule: true,
        notifyTechnicianIds: [],
        flotoSchedule: { recurringStartHour: 6 },
        lastSyncDate: 0,
        proxyConfigId: null,
      })
      const data = {
        enableSchedule: true,
        notifyTechnicianIds: [],
        recurringStartHour: 6,
        proxyConfigId: null,
      }
      const result = await updateEoslSyncSettingApi(data)
      expect(api.patch).toHaveBeenCalledWith(
        '/eoslsyncsetting',
        expect.objectContaining({ enableSchedule: true }),
        expect.any(Object)
      )
      expect(result.recurringStartHour).toBe(6)
    })

    it('omits flotoSchedule when recurringStartHour not in data', async () => {
      api.patch.mockResolvedValue({
        enableSchedule: false,
        notifyTechnicianIds: [],
        lastSyncDate: 0,
        proxyConfigId: null,
      })
      const data = { enableSchedule: false, notifyTechnicianIds: [], proxyConfigId: null }
      await updateEoslSyncSettingApi(data)
      const patchBody = api.patch.mock.calls[0][1]
      expect(patchBody.flotoSchedule).toBeUndefined()
    })
  })

  describe('updateEoslSyncSettingManuallApi', () => {
    it('calls api.post /eoslsyncsetting/manualupdate', async () => {
      api.post.mockResolvedValue({})
      await updateEoslSyncSettingManuallApi()
      expect(api.post).toHaveBeenCalledWith('/eoslsyncsetting/manualupdate', {})
    })
  })

  describe('downloadAuditApi', () => {
    it('calls api.post with export endpoint including model and exportFormat', async () => {
      const { successNotification } = await import('@ui')
      api.post.mockResolvedValue('ref-id-456')
      await downloadAuditApi({
        model: 'admin_audit',
        exportFormat: 'pdf',
        dataFilter: {},
      })
      expect(api.post).toHaveBeenCalledWith(
        '/analytics/export/admin_audit/adminaudit?exporttype=pdf',
        expect.any(Object)
      )
      expect(successNotification).toHaveBeenCalled()
    })

    it('calls errorToast on 429 error', async () => {
      const { errorToast } = await import('@ui')
      api.post.mockRejectedValue({ response: { status: 429 } })
      await downloadAuditApi({ model: 'admin_audit', exportFormat: 'pdf', dataFilter: {} })
      expect(errorToast).toHaveBeenCalled()
    })

    it('does not throw on successful download', async () => {
      api.post.mockResolvedValue('track-123')
      await expect(
        downloadAuditApi({ model: 'admin_audit', exportFormat: 'excel', dataFilter: {} })
      ).resolves.not.toThrow()
    })
  })
})
