import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/wake-on-lan', () => ({
  transformWOLSettings: vi.fn((d) => ({ enabled: d.enabled, broadcastIp: d.broadcastIp })),
  transformWOLSettingsForServer: vi.fn((d) => ({ ...d })),
  transformWOLSchedulerForList: vi.fn((d) => ({ id: d.id, name: d.name })),
  transformWOLSchedulerForServer: vi.fn((d) => ({ ...d })),
  transformWOLScheduler: vi.fn((d) => ({ id: d.id, name: d.name, assetIds: d.assetIds })),
  transformComputerForList: vi.fn((d) => ({ id: d.id, name: d.name })),
}))

import Api from '@api'
import {
  getWOLSettingsApi,
  updateWOLSettingsApi,
  getWOLSchedulersApi,
  createWOLSchedulerApi,
  getWOLSchedulerApi,
  updateWOLSchedulerApi,
  deleteWOLSchedulerApi,
  toggleEnableApi,
  getComputersApi,
} from '../../api/wake-on-lan-api'

describe('Wake-on-LAN Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  describe('Settings flow', () => {
    it('fetches WOL settings', async () => {
      Api.get.mockResolvedValueOnce({ enabled: true, broadcastIp: '255.255.255.255' })
      const result = await getWOLSettingsApi()
      expect(Api.get).toHaveBeenCalledWith('/asset/wolsetting')
      expect(result).toHaveProperty('enabled', true)
    })

    it('updates WOL settings', async () => {
      Api.patch.mockResolvedValueOnce({ enabled: false, broadcastIp: '10.0.0.255' })
      await updateWOLSettingsApi({ enabled: false, broadcastIp: '10.0.0.255' })
      expect(Api.patch).toHaveBeenCalledWith('/asset/wolsetting', expect.any(Object), expect.any(Object))
    })
  })

  describe('Scheduler list flow', () => {
    it('fetches WOL schedulers', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, name: 'Daily Wake' }],
        totalCount: 1,
      })
      const result = await getWOLSchedulersApi(10, 0)
      expect(Api.post).toHaveBeenCalledWith('/wakeOnLanSchedule/search/byqual', {}, expect.any(Object))
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })
  })

  describe('Create scheduler flow', () => {
    it('creates a new WOL scheduler', async () => {
      Api.post.mockResolvedValueOnce({ id: 2, name: 'Morning Wake' })
      const result = await createWOLSchedulerApi({ name: 'Morning Wake', assetIds: [100, 101] })
      expect(Api.post).toHaveBeenCalledWith('/wakeOnLanSchedule', expect.any(Object), expect.any(Object))
      expect(result).toHaveProperty('id', 2)
    })
  })

  describe('View scheduler flow', () => {
    it('fetches a single scheduler by id', async () => {
      Api.get.mockResolvedValueOnce({ id: 3, name: 'Night Wake', assetIds: [200] })
      const result = await getWOLSchedulerApi(3)
      expect(Api.get).toHaveBeenCalledWith('/wakeOnLanSchedule/3')
      expect(result).toHaveProperty('id', 3)
    })
  })

  describe('Edit scheduler flow', () => {
    it('updates a scheduler', async () => {
      Api.patch.mockResolvedValueOnce({ id: 3, name: 'Updated Wake' })
      await updateWOLSchedulerApi({ id: 3, name: 'Updated Wake' })
      expect(Api.patch).toHaveBeenCalledWith('/wakeOnLanSchedule/3', expect.any(Object), expect.any(Object))
    })

    it('enables/disables a scheduler', async () => {
      Api.patch.mockResolvedValueOnce({ id: 4, disabled: true })
      await toggleEnableApi(4, { disabled: true })
      expect(Api.patch).toHaveBeenCalledWith('/wakeOnLanSchedule/4', { disabled: true }, expect.any(Object))
    })
  })

  describe('Delete scheduler flow', () => {
    it('deletes a scheduler', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteWOLSchedulerApi(5)
      expect(Api.delete).toHaveBeenCalledWith('/wakeOnLanSchedule/5', expect.any(Object))
    })
  })

  describe('Computer selection flow', () => {
    it('fetches available computers for scheduling', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1001, name: 'PC-001' }, { id: 1002, name: 'PC-002' }],
        totalCount: 2,
      })
      const result = await getComputersApi(null, 10, 0)
      expect(Api.post).toHaveBeenCalledWith('/wakeOnLanSchedule/computer/search/byqual', {}, expect.any(Object))
      expect(result.items).toHaveLength(2)
      expect(result.total).toBe(2)
    })
  })
})
