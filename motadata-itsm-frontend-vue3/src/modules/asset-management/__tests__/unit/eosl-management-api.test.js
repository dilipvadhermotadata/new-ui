import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/data/admin-audit', () => ({
  transformDownloadAuditForServer: vi.fn((d) => d),
}))
vi.mock('@/data/patch-management', () => ({
  transformPatchAudit: vi.fn((d) => ({ ...d, transformed: true })),
}))
vi.mock('@ui', () => ({
  successNotification: vi.fn(),
  errorToast: vi.fn(),
}))
vi.mock('@/components/downloads/download-failed-notification.vue', () => ({
  default: {},
}))
vi.mock('dayjs', () => {
  const mockDayjs = vi.fn(() => ({ valueOf: () => 1000000 }))
  return { default: mockDayjs }
})

import Api from '@api'
import {
  getEoslSyncAuditApi,
  getProcessStatusApi,
  getEoslSyncSettingApi,
  updateEoslSyncSettingApi,
  updateEoslSyncSettingManuallApi,
} from '../../components/eosl-sync/eosl-management-api'

describe('eosl-management API', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('getEoslSyncAuditApi posts to /configurationactivity', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getEoslSyncAuditApi({}, 10, 0)
    expect(Api.post).toHaveBeenCalledWith(
      '/configurationactivity',
      {},
      expect.objectContaining({ params: expect.objectContaining({ size: 10, offset: 0 }) })
    )
    expect(result).toHaveProperty('items')
    expect(result).toHaveProperty('total', 1)
  })

  it('getProcessStatusApi calls GET /eoslsyncsetting/isrunning', async () => {
    Api.get.mockResolvedValueOnce({ running: false })
    await getProcessStatusApi()
    expect(Api.get).toHaveBeenCalledWith('/eoslsyncsetting/isrunning')
  })

  it('getEoslSyncSettingApi calls GET /eoslsyncsetting', async () => {
    Api.get.mockResolvedValueOnce({ enableSchedule: true, notifyTechnicianIds: [] })
    const result = await getEoslSyncSettingApi()
    expect(Api.get).toHaveBeenCalledWith('/eoslsyncsetting')
    expect(result).toHaveProperty('enableSchedule')
  })

  it('updateEoslSyncSettingApi patches /eoslsyncsetting', async () => {
    Api.patch.mockResolvedValueOnce({ enableSchedule: false, notifyTechnicianIds: [] })
    await updateEoslSyncSettingApi({ enableSchedule: false })
    expect(Api.patch).toHaveBeenCalledWith('/eoslsyncsetting', expect.any(Object), expect.any(Object))
  })

  it('updateEoslSyncSettingManuallApi posts to /eoslsyncsetting/manualupdate', async () => {
    Api.post.mockResolvedValueOnce({})
    await updateEoslSyncSettingManuallApi()
    expect(Api.post).toHaveBeenCalledWith('/eoslsyncsetting/manualupdate', {})
  })
})
