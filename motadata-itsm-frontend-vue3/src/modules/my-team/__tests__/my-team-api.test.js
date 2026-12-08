import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@/utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => q),
  buildRelationalQualificationStructure: vi.fn((field, op, val, type, source) => ({
    field,
    op,
    val,
    type,
    source,
  })),
}))

import { getTeamUsersApi } from '../my-team-api.js'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@data/qualification'

describe('my-team-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── getQualifications (tested indirectly via getTeamUsersApi) ──

  describe('getQualifications (via getTeamUsersApi)', () => {
    it('builds a managerId qualification when filters.id is set', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getTeamUsersApi({ id: 42 }, {}, 10, 0)

      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'managerId',
        'equal',
        42,
        'long',
        'db'
      )
    })

    it('does NOT build a managerId qualification when filters.id is absent', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getTeamUsersApi({}, {}, 10, 0)

      expect(buildRelationalQualificationStructure).not.toHaveBeenCalled()
    })

    it('builds managerId qualification even when filters.id is 0 (falsy but present)', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getTeamUsersApi({ id: 0 }, {}, 10, 0)

      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'managerId',
        'equal',
        0,
        'long',
        'db'
      )
    })
  })

  // ── getTeamUsersApi ──

  describe('getTeamUsersApi', () => {
    it('calls POST /user/my-team/search/byQual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getTeamUsersApi({}, {}, 10, 0)

      expect(Api.post).toHaveBeenCalledWith(
        '/user/my-team/search/byQual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('defaults limit to 1000 when limit is undefined', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getTeamUsersApi({}, {}, undefined, 0)

      expect(Api.post).toHaveBeenCalledWith(
        '/user/my-team/search/byQual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ size: 1000 }),
        })
      )
    })

    it('uses provided limit when specified', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getTeamUsersApi({}, {}, 50, 0)

      expect(Api.post).toHaveBeenCalledWith(
        '/user/my-team/search/byQual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ size: 50 }),
        })
      )
    })

    it('defaults offset to 0 when offset is falsy', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getTeamUsersApi({}, {}, 10, undefined)

      expect(Api.post).toHaveBeenCalledWith(
        '/user/my-team/search/byQual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0 }),
        })
      )
    })

    it('passes provided offset', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getTeamUsersApi({}, {}, 10, 20)

      expect(Api.post).toHaveBeenCalledWith(
        '/user/my-team/search/byQual',
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ offset: 20 }),
        })
      )
    })

    it('passes notify: false', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getTeamUsersApi({}, {}, 10, 0)

      expect(Api.post).toHaveBeenCalledWith(
        '/user/my-team/search/byQual',
        expect.any(Object),
        expect.objectContaining({ notify: false })
      )
    })

    it('merges searchCriterias.quals with filter qualifications', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      const searchQual = { field: 'name', op: 'contains', val: 'John' }
      await getTeamUsersApi({ id: 5 }, { quals: [searchQual] }, 10, 0)

      // buildFlatQualificationStructure should receive both quals
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith(
        expect.arrayContaining([
          searchQual,
          expect.objectContaining({ field: 'managerId', val: 5 }),
        ])
      )
    })

    it('sends qualDetails as undefined when there are no qualifications', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getTeamUsersApi({}, {}, 10, 0)

      expect(Api.post).toHaveBeenCalledWith(
        '/user/my-team/search/byQual',
        { qualDetails: undefined },
        expect.any(Object)
      )
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
    })

    it('sends qualDetails when there are qualifications', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getTeamUsersApi({ id: 1 }, {}, 10, 0)

      // buildFlatQualificationStructure should be called with the qual array
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith(
        expect.arrayContaining([expect.objectContaining({ field: 'managerId', val: 1 })])
      )
    })

    it('handles null searchCriterias gracefully', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getTeamUsersApi({}, null, 10, 0)

      expect(Api.post).toHaveBeenCalledWith(
        '/user/my-team/search/byQual',
        { qualDetails: undefined },
        expect.any(Object)
      )
    })

    it('handles undefined searchCriterias gracefully', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getTeamUsersApi({}, undefined, 10, 0)

      expect(Api.post).toHaveBeenCalledWith(
        '/user/my-team/search/byQual',
        { qualDetails: undefined },
        expect.any(Object)
      )
    })
  })

  // ── Response transformation ──

  describe('response transformation', () => {
    it('transforms objectList using transformUserForList', async () => {
      const mockUser = {
        id: 1,
        name: 'Alice',
        managerId: 10,
        email: 'alice@test.com',
        contactNo: '123456',
        userType: 'technician',
        extraField: 'should-be-stripped',
        anotherField: 99,
      }
      Api.post.mockResolvedValueOnce({
        objectList: [mockUser],
        totalCount: 1,
      })

      const result = await getTeamUsersApi({}, {}, 10, 0)

      expect(result.items).toEqual([
        {
          id: 1,
          name: 'Alice',
          managerId: 10,
          email: 'alice@test.com',
          contactNo: '123456',
          userType: 'technician',
        },
      ])
    })

    it('strips extra fields from user objects', async () => {
      const mockUser = {
        id: 2,
        name: 'Bob',
        managerId: 20,
        email: 'bob@test.com',
        contactNo: '999',
        userType: 'requester',
        password: 'secret',
        role: 'admin',
      }
      Api.post.mockResolvedValueOnce({
        objectList: [mockUser],
        totalCount: 1,
      })

      const result = await getTeamUsersApi({}, {}, 10, 0)

      expect(result.items[0]).not.toHaveProperty('password')
      expect(result.items[0]).not.toHaveProperty('role')
    })

    it('returns total from totalCount', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [],
        totalCount: 42,
      })

      const result = await getTeamUsersApi({}, {}, 10, 0)

      expect(result.total).toBe(42)
    })

    it('returns empty items array when objectList is null', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: null,
        totalCount: 0,
      })

      const result = await getTeamUsersApi({}, {}, 10, 0)

      expect(result.items).toEqual([])
    })

    it('returns empty items array when objectList is undefined', async () => {
      Api.post.mockResolvedValueOnce({
        totalCount: 0,
      })

      const result = await getTeamUsersApi({}, {}, 10, 0)

      expect(result.items).toEqual([])
    })

    it('transforms multiple users correctly', async () => {
      const users = [
        {
          id: 1,
          name: 'User1',
          managerId: 10,
          email: 'u1@test.com',
          contactNo: '111',
          userType: 'technician',
        },
        {
          id: 2,
          name: 'User2',
          managerId: 20,
          email: 'u2@test.com',
          contactNo: '222',
          userType: 'requester',
        },
        {
          id: 3,
          name: 'User3',
          managerId: 30,
          email: 'u3@test.com',
          contactNo: '333',
          userType: 'technician',
        },
      ]
      Api.post.mockResolvedValueOnce({
        objectList: users,
        totalCount: 3,
      })

      const result = await getTeamUsersApi({}, {}, 10, 0)

      expect(result.items).toHaveLength(3)
      expect(result.items[0].id).toBe(1)
      expect(result.items[1].id).toBe(2)
      expect(result.items[2].id).toBe(3)
    })
  })
})

describe('my-team-api portal and empty-response paths', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('prefixes the endpoint with /cportal for a portal login', async () => {
    const { isPortalLogin } = await import('@/utils/auth')
    isPortalLogin.mockReturnValueOnce(true)
    Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

    await getTeamUsersApi({}, {}, 10, 0)

    expect(Api.post).toHaveBeenCalledWith(
      '/cportal/user/my-team/search/byQual',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('uses the unprefixed endpoint for a normal login', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

    await getTeamUsersApi({}, {}, 10, 0)

    expect(Api.post).toHaveBeenCalledWith(
      '/user/my-team/search/byQual',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('returns an empty item list when the server omits objectList', async () => {
    Api.post.mockResolvedValueOnce({ totalCount: 0 })

    const result = await getTeamUsersApi({}, {}, 10, 0)

    expect(result).toEqual({ items: [], total: 0 })
  })
})
