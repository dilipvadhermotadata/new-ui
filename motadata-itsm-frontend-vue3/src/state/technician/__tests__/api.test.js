import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@data/user', () => ({
  transformUserForVuex: vi.fn((u) => u),
  transformTechnicianPickerOptions: vi.fn((u) => ({ ...u, text: u.name })),
}))

import { fetchTechniciansApi } from '../api.js'

describe('Technician API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('fetchTechniciansApi', () => {
    it('calls GET to /technician/list when logged in', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await fetchTechniciansApi()
      expect(Api.get).toHaveBeenCalledWith('/technician/list', expect.any(Object))
    })

    it('calls GET to /public/technician/list when not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      Api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await fetchTechniciansApi()
      expect(Api.get).toHaveBeenCalledWith('/public/technician/list', expect.any(Object))
    })

    it('calls with loader false', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await fetchTechniciansApi()
      expect(Api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ loader: false })
      )
    })

    it('calls with notify false', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await fetchTechniciansApi()
      expect(Api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ notify: false })
      )
    })

    it('returns users array and total', async () => {
      Api.get.mockResolvedValueOnce({
        objectList: [
          { id: 1, name: 'Alice' },
          { id: 2, name: 'Bob' },
        ],
        totalCount: 2,
      })
      const result = await fetchTechniciansApi()
      expect(result).toHaveProperty('users')
      expect(result).toHaveProperty('total', 2)
      expect(result.users).toHaveLength(2)
    })

    it('maps each user through transformUserForVuex', async () => {
      const { transformUserForVuex } = await import('@data/user')
      Api.get.mockResolvedValueOnce({
        objectList: [
          { id: 1, name: 'Alice' },
          { id: 2, name: 'Bob' },
        ],
        totalCount: 2,
      })
      await fetchTechniciansApi()
      expect(transformUserForVuex).toHaveBeenCalledTimes(2)
    })

    it('handles missing objectList with empty array fallback', async () => {
      Api.get.mockResolvedValueOnce({ totalCount: 0 })
      const result = await fetchTechniciansApi()
      expect(result.users).toEqual([])
    })

    it('accepts and forwards extra params', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await fetchTechniciansApi({ groupId: 5 })
      expect(Api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ params: expect.objectContaining({ groupId: 5 }) })
      )
    })
  })
})
