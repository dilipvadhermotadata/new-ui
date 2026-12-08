import { describe, it, expect, vi, beforeEach } from 'vitest'

// Mock @api before anything else (setup.js already mocks it globally, but we override here)
vi.mock('@api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({ objectList: [] }),
    post: vi.fn().mockResolvedValue({ objectList: [] }),
  },
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@data/status', () => ({
  transformStatus: vi.fn((s) => s),
}))

import api from '@api'
import { isLoggedIn } from '@utils/auth'
import { transformStatus } from '@data/status'

describe('status/api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isLoggedIn.mockReturnValue(true)
    api.get.mockResolvedValue({ objectList: [] })
    api.post.mockResolvedValue({ objectList: [] })
    transformStatus.mockImplementation((s) => s)
  })

  describe('fetchStatusesApi', () => {
    it('calls the correct URL for logged-in user', async () => {
      const { fetchStatusesApi } = await import('../api.js')
      await fetchStatusesApi('request')
      expect(api.get).toHaveBeenCalledWith(
        '/request/status/list',
        expect.objectContaining({ loader: false, notify: false })
      )
    })

    it('calls /public prefix when not logged in', async () => {
      isLoggedIn.mockReturnValue(false)
      const { fetchStatusesApi } = await import('../api.js')
      await fetchStatusesApi('request')
      expect(api.get).toHaveBeenCalledWith(
        '/public/request/status/list',
        expect.anything()
      )
    })

    it('returns sorted and transformed statuses', async () => {
      const rawStatuses = [
        { id: 2, name: 'Closed', objOrder: 2 },
        { id: 1, name: 'Open', objOrder: 1 },
      ]
      api.get.mockResolvedValueOnce({ objectList: rawStatuses })
      transformStatus.mockImplementation((s) => ({ ...s, transformed: true }))

      const { fetchStatusesApi } = await import('../api.js')
      const result = await fetchStatusesApi('request')

      // Should be sorted by objOrder
      expect(result[0].objOrder).toBe(1)
      expect(result[1].objOrder).toBe(2)
      expect(result[0].transformed).toBe(true)
    })

    it('passes archived param when archived=true', async () => {
      const { fetchStatusesApi } = await import('../api.js')
      await fetchStatusesApi('request', true)
      expect(api.get).toHaveBeenCalledWith(
        '/request/status/list',
        expect.objectContaining({
          params: expect.objectContaining({ archived: true }),
        })
      )
    })

    it('does not pass archived param when archived=false', async () => {
      const { fetchStatusesApi } = await import('../api.js')
      await fetchStatusesApi('request', false)
      const callArgs = api.get.mock.calls[0][1]
      expect(callArgs.params).not.toHaveProperty('archived')
    })

    it('merges extra params into the request', async () => {
      const { fetchStatusesApi } = await import('../api.js')
      await fetchStatusesApi('request', false, { page: 1 })
      expect(api.get).toHaveBeenCalledWith(
        '/request/status/list',
        expect.objectContaining({
          params: expect.objectContaining({ page: 1 }),
        })
      )
    })

    it('returns statuses with archived flag for task module', async () => {
      const rawStatuses = [
        { id: 1, name: 'Not Started', objOrder: 1, archived: false },
        { id: 2, name: 'In Progress', objOrder: 2, archived: false },
      ]
      api.get.mockResolvedValueOnce({ objectList: rawStatuses })
      transformStatus.mockImplementation((s) => ({ ...s }))

      const { fetchStatusesApi } = await import('../api.js')
      const result = await fetchStatusesApi('task')

      expect(result).toHaveLength(2)
      // task module statuses preserve the archived property
      result.forEach((s) => {
        expect(s).toHaveProperty('archived')
      })
    })

    it('returns empty array when objectList is empty', async () => {
      api.get.mockResolvedValueOnce({ objectList: [] })
      const { fetchStatusesApi } = await import('../api.js')
      const result = await fetchStatusesApi('request')
      expect(result).toEqual([])
    })
  })

  describe('getStatusesApi', () => {
    it('calls the correct POST URL for logged-in user', async () => {
      const { getStatusesApi } = await import('../api.js')
      await getStatusesApi('request')
      expect(api.post).toHaveBeenCalledWith(
        '/request/status/search/byqual',
        {},
        expect.objectContaining({ loader: false, notify: false })
      )
    })

    it('calls /public prefix when not logged in', async () => {
      isLoggedIn.mockReturnValue(false)
      const { getStatusesApi } = await import('../api.js')
      await getStatusesApi('request')
      expect(api.post).toHaveBeenCalledWith(
        '/public/request/status/search/byqual',
        {},
        expect.anything()
      )
    })

    it('returns sorted and transformed statuses', async () => {
      const rawStatuses = [
        { id: 3, name: 'Resolved', objOrder: 3 },
        { id: 1, name: 'Open', objOrder: 1 },
        { id: 2, name: 'In Progress', objOrder: 2 },
      ]
      api.post.mockResolvedValueOnce({ objectList: rawStatuses })
      transformStatus.mockImplementation((s) => ({ ...s, transformed: true }))

      const { getStatusesApi } = await import('../api.js')
      const result = await getStatusesApi('request')

      expect(result[0].objOrder).toBe(1)
      expect(result[2].objOrder).toBe(3)
      expect(result[0].transformed).toBe(true)
    })

    it('sets archived=true for task module when name is "Not Started"', async () => {
      const rawStatuses = [
        { id: 1, name: 'Not Started', objOrder: 1, archived: false },
        { id: 2, name: 'In Progress', objOrder: 2, archived: false },
      ]
      api.post.mockResolvedValueOnce({ objectList: rawStatuses })
      transformStatus.mockImplementation((s) => ({ ...s }))

      const { getStatusesApi } = await import('../api.js')
      const result = await getStatusesApi('task')

      const notStarted = result.find((s) => s.name === 'Not Started')
      expect(notStarted.archived).toBe(true)

      const inProgress = result.find((s) => s.name === 'In Progress')
      expect(inProgress.archived).toBe(false)
    })

    it('passes archived param when archived=true', async () => {
      const { getStatusesApi } = await import('../api.js')
      await getStatusesApi('problem', true)
      expect(api.post).toHaveBeenCalledWith(
        '/problem/status/search/byqual',
        {},
        expect.objectContaining({
          params: expect.objectContaining({ archived: true }),
        })
      )
    })

    it('returns empty array when objectList is empty', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      const { getStatusesApi } = await import('../api.js')
      const result = await getStatusesApi('change')
      expect(result).toEqual([])
    })
  })
})
