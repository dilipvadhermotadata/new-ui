import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/wake-on-lan', () => ({
  transformWOLSettings: vi.fn((d) => ({ ...d, transformed: true })),
  transformWOLSettingsForServer: vi.fn((d) => ({ ...d, server: true })),
  transformWOLSchedulerForList: vi.fn((d) => ({ ...d, list: true })),
  transformWOLSchedulerForServer: vi.fn((d) => ({ ...d, server: true })),
  transformWOLScheduler: vi.fn((d) => ({ ...d, full: true })),
  transformComputerForList: vi.fn((d) => ({ ...d, computer: true })),
}))

import Api from '@api'
import {
  getWOLSettingsApi,
  updateWOLSettingsApi,
  getWOLSchedulersApi,
  updateWOLSchedulerApi,
  createWOLSchedulerApi,
  getWOLSchedulerApi,
  deleteWOLSchedulerApi,
  toggleEnableApi,
  getComputersApi,
} from '../../api/wake-on-lan-api'

describe('wake-on-lan API', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('getWOLSettingsApi calls GET /asset/wolsetting', async () => {
    Api.get.mockResolvedValueOnce({ enabled: true })
    await getWOLSettingsApi()
    expect(Api.get).toHaveBeenCalledWith('/asset/wolsetting')
  })

  it('updateWOLSettingsApi patches /asset/wolsetting', async () => {
    Api.patch.mockResolvedValueOnce({ enabled: false })
    await updateWOLSettingsApi({ enabled: false })
    expect(Api.patch).toHaveBeenCalledWith('/asset/wolsetting', expect.any(Object), expect.any(Object))
  })

  it('getWOLSchedulersApi posts to /wakeOnLanSchedule/search/byqual', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getWOLSchedulersApi(10, 0)
    expect(Api.post).toHaveBeenCalledWith(
      '/wakeOnLanSchedule/search/byqual',
      {},
      expect.any(Object)
    )
    expect(result).toHaveProperty('items')
    expect(result).toHaveProperty('total', 1)
  })

  it('createWOLSchedulerApi posts to /wakeOnLanSchedule', async () => {
    Api.post.mockResolvedValueOnce({ id: 1 })
    await createWOLSchedulerApi({ name: 'WOL Schedule' })
    expect(Api.post).toHaveBeenCalledWith('/wakeOnLanSchedule', expect.any(Object), expect.any(Object))
  })

  it('getWOLSchedulerApi calls GET /wakeOnLanSchedule/:id', async () => {
    Api.get.mockResolvedValueOnce({ id: 2 })
    await getWOLSchedulerApi(2)
    expect(Api.get).toHaveBeenCalledWith('/wakeOnLanSchedule/2')
  })

  it('updateWOLSchedulerApi patches /wakeOnLanSchedule/:id', async () => {
    Api.patch.mockResolvedValueOnce({ id: 3 })
    await updateWOLSchedulerApi({ id: 3, name: 'Updated' })
    expect(Api.patch).toHaveBeenCalledWith('/wakeOnLanSchedule/3', expect.any(Object), expect.any(Object))
  })

  it('deleteWOLSchedulerApi deletes /wakeOnLanSchedule/:id', async () => {
    Api.delete.mockResolvedValueOnce({})
    await deleteWOLSchedulerApi(4)
    expect(Api.delete).toHaveBeenCalledWith('/wakeOnLanSchedule/4', expect.any(Object))
  })

  it('toggleEnableApi patches /wakeOnLanSchedule/:id', async () => {
    Api.patch.mockResolvedValueOnce({ id: 5 })
    await toggleEnableApi(5, { disabled: true })
    expect(Api.patch).toHaveBeenCalledWith('/wakeOnLanSchedule/5', { disabled: true }, expect.any(Object))
  })

  it('getComputersApi posts to /wakeOnLanSchedule/computer/search/byqual', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getComputersApi(null, 10, 0)
    expect(Api.post).toHaveBeenCalledWith(
      '/wakeOnLanSchedule/computer/search/byqual',
      {},
      expect.any(Object)
    )
    expect(result).toHaveProperty('items')
    expect(result).toHaveProperty('total', 1)
  })
})
