import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@data/user-group', () => ({
  transformUserGroup: vi.fn((g) => g),
}))

import { fetchUserGroupsApi, getUserGroupsApi, fetchAllUserGroupsListApi } from '../api.js'

describe('User Group API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('fetchUserGroupsApi', () => {
    it('calls GET /{type}/group/list when logged in', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [] })
      await fetchUserGroupsApi('requester')
      expect(Api.get).toHaveBeenCalledWith(
        '/requester/group/list',
        expect.objectContaining({ loader: false, notify: false })
      )
    })

    it('calls /public/{type}/group/list when not logged in', async () => {
      const { isLoggedIn } = await import('@utils/auth')
      isLoggedIn.mockReturnValueOnce(false)
      Api.get.mockResolvedValueOnce({ objectList: [] })
      await fetchUserGroupsApi('technician')
      expect(Api.get).toHaveBeenCalledWith('/public/technician/group/list', expect.any(Object))
    })

    it('returns transformed items', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [{ id: 1 }, { id: 2 }] })
      const result = await fetchUserGroupsApi('requester')
      expect(result).toHaveLength(2)
    })

    it('returns empty array when objectList is missing', async () => {
      Api.get.mockResolvedValueOnce({})
      const result = await fetchUserGroupsApi('requester')
      expect(result).toEqual([])
    })
  })

  describe('getUserGroupsApi', () => {
    it('calls POST /{type}/group/search/byqual when logged in', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getUserGroupsApi('technician')
      expect(Api.post).toHaveBeenCalledWith(
        '/technician/group/search/byqual',
        {},
        expect.objectContaining({ loader: false, notify: false })
      )
    })

    it('uses default offset=0 and size=1000', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getUserGroupsApi('requester', false)
      const config = Api.post.mock.calls[0][2]
      expect(config.params).toMatchObject({ offset: 0, size: 1000 })
    })
  })

  describe('fetchAllUserGroupsListApi', () => {
    it('calls GET /group/list when logged in', async () => {
      Api.get.mockResolvedValueOnce({ objectList: [] })
      await fetchAllUserGroupsListApi()
      expect(Api.get).toHaveBeenCalledWith(
        '/group/list',
        expect.objectContaining({ loader: false, notify: false })
      )
    })
  })
})
