import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@/utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

// For integration tests, we let the real qualification logic run
// but mock the qualification module to produce predictable structures
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({
    operator: 'AND',
    operands: quals,
  })),
  buildRelationalQualificationStructure: vi.fn((field, op, val, type, source) => ({
    field,
    operator: op,
    value: val,
    valueType: type,
    sourceType: source,
  })),
}))

import { getTeamUsersApi } from '../../my-team-api.js'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@data/qualification'

describe('my-team integration tests', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('Flow: fetch team users with manager filter', () => {
    it('builds qualification, posts to API, and transforms response', async () => {
      const apiResponse = {
        objectList: [
          {
            id: 101,
            name: 'Alice Smith',
            managerId: 5,
            email: 'alice@company.com',
            contactNo: '+1234567890',
            userType: 'technician',
            password: 'hashed',
            lastLogin: '2025-01-01',
            role: 'admin',
          },
          {
            id: 102,
            name: 'Bob Jones',
            managerId: 5,
            email: 'bob@company.com',
            contactNo: '+0987654321',
            userType: 'technician',
            department: 'IT',
          },
        ],
        totalCount: 2,
      }
      Api.post.mockResolvedValueOnce(apiResponse)

      const result = await getTeamUsersApi({ id: 5 }, {}, 100, 0)

      // 1. Qualification was built for managerId
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'managerId',
        'equal',
        5,
        'long',
        'db'
      )

      // 2. Flat structure was built and sent
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith(
        expect.arrayContaining([expect.objectContaining({ field: 'managerId', value: 5 })])
      )

      // 3. API was called with correct endpoint and params
      expect(Api.post).toHaveBeenCalledWith(
        '/user/my-team/search/byQual',
        {
          qualDetails: {
            operator: 'AND',
            operands: expect.arrayContaining([expect.objectContaining({ field: 'managerId' })]),
          },
        },
        { params: { offset: 0, size: 100 }, notify: false }
      )

      // 4. Response was transformed - extra fields stripped
      expect(result.items).toHaveLength(2)
      expect(result.items[0]).toEqual({
        id: 101,
        name: 'Alice Smith',
        managerId: 5,
        email: 'alice@company.com',
        contactNo: '+1234567890',
        userType: 'technician',
      })
      expect(result.items[0]).not.toHaveProperty('password')
      expect(result.items[0]).not.toHaveProperty('lastLogin')
      expect(result.items[0]).not.toHaveProperty('role')

      expect(result.items[1]).toEqual({
        id: 102,
        name: 'Bob Jones',
        managerId: 5,
        email: 'bob@company.com',
        contactNo: '+0987654321',
        userType: 'technician',
      })
      expect(result.items[1]).not.toHaveProperty('department')

      expect(result.total).toBe(2)
    })
  })

  describe('Flow: fetch all users (admin, no manager filter)', () => {
    it('skips managerId qualification when no id in filters', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [
          {
            id: 1,
            name: 'Admin User',
            managerId: null,
            email: 'admin@co.com',
            contactNo: '000',
            userType: 'admin',
          },
        ],
        totalCount: 1,
      })

      const result = await getTeamUsersApi({}, {}, 1000, 0)

      // No relational qualification built
      expect(buildRelationalQualificationStructure).not.toHaveBeenCalled()

      // No flat structure built (empty quals)
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()

      // qualDetails sent as undefined
      expect(Api.post).toHaveBeenCalledWith(
        '/user/my-team/search/byQual',
        { qualDetails: undefined },
        expect.any(Object)
      )

      expect(result.items).toHaveLength(1)
      expect(result.items[0].name).toBe('Admin User')
    })
  })

  describe('Flow: search with qualifications merged correctly', () => {
    it('merges search quals with filter quals in correct order', async () => {
      const searchQual1 = { field: 'name', operator: 'contains', value: 'Al' }
      const searchQual2 = {
        field: 'email',
        operator: 'contains',
        value: '@co.com',
      }

      Api.post.mockResolvedValueOnce({
        objectList: [],
        totalCount: 0,
      })

      await getTeamUsersApi({ id: 10 }, { quals: [searchQual1, searchQual2] }, 50, 0)

      // buildFlatQualificationStructure receives search quals first, then filter quals
      const flatCallArgs = buildFlatQualificationStructure.mock.calls[0][0]
      expect(flatCallArgs).toHaveLength(3) // 2 search + 1 managerId
      expect(flatCallArgs[0]).toEqual(searchQual1)
      expect(flatCallArgs[1]).toEqual(searchQual2)
      expect(flatCallArgs[2]).toEqual(expect.objectContaining({ field: 'managerId', value: 10 }))
    })

    it('sends only search quals when no filter id', async () => {
      const searchQual = { field: 'name', operator: 'contains', value: 'Bob' }

      Api.post.mockResolvedValueOnce({
        objectList: [],
        totalCount: 0,
      })

      await getTeamUsersApi({}, { quals: [searchQual] }, 50, 0)

      expect(buildRelationalQualificationStructure).not.toHaveBeenCalled()
      expect(buildFlatQualificationStructure).toHaveBeenCalledWith([searchQual])
    })
  })

  describe('Flow: pagination', () => {
    it('passes limit and offset correctly to API params', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 100 })

      await getTeamUsersApi({ id: 1 }, {}, 25, 50)

      expect(Api.post).toHaveBeenCalledWith(
        '/user/my-team/search/byQual',
        expect.any(Object),
        expect.objectContaining({
          params: { offset: 50, size: 25 },
        })
      )
    })

    it('defaults to size 1000 and offset 0 when not provided', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getTeamUsersApi({}, {})

      expect(Api.post).toHaveBeenCalledWith(
        '/user/my-team/search/byQual',
        expect.any(Object),
        expect.objectContaining({
          params: { offset: 0, size: 1000 },
        })
      )
    })

    it('allows limit of 0', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getTeamUsersApi({}, {}, 0, 0)

      expect(Api.post).toHaveBeenCalledWith(
        '/user/my-team/search/byQual',
        expect.any(Object),
        expect.objectContaining({
          params: { offset: 0, size: 0 },
        })
      )
    })
  })

  describe('Flow: empty results', () => {
    it('returns empty items array when objectList is empty', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      const result = await getTeamUsersApi({ id: 1 }, {}, 10, 0)

      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })

    it('returns empty items array when objectList is null', async () => {
      Api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })

      const result = await getTeamUsersApi({ id: 1 }, {}, 10, 0)

      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })

    it('returns empty items array when objectList is missing', async () => {
      Api.post.mockResolvedValueOnce({ totalCount: 0 })

      const result = await getTeamUsersApi({ id: 1 }, {}, 10, 0)

      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })

    it('preserves totalCount even with no items', async () => {
      // Server might return totalCount > 0 with empty page
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 50 })

      const result = await getTeamUsersApi({ id: 1 }, {}, 10, 100)

      expect(result.items).toEqual([])
      expect(result.total).toBe(50)
    })
  })
})
