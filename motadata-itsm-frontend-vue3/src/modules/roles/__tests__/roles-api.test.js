import { describe, it, expect, vi, beforeEach } from 'vitest'

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

const {
  mockTransformRoleForList,
  mockTransformRole,
  mockTransformRoleForServer,
  mockTransformAvailablePermissions,
} = vi.hoisted(() => ({
  mockTransformRoleForList: vi.fn((d) => ({ ...d, list: true })),
  mockTransformRole: vi.fn((d) => ({ ...d, single: true })),
  mockTransformRoleForServer: vi.fn((d) => ({ ...d, forServer: true })),
  mockTransformAvailablePermissions: vi.fn((d) => ({ permissions: d })),
}))

const { mockBuildRelationalQual } = vi.hoisted(() => ({
  mockBuildRelationalQual: vi.fn(() => ({ qual: 'fake' })),
}))

const { mockGetRootTranslator, mockGetRootPluaralTranslator } = vi.hoisted(() => ({
  mockGetRootTranslator: vi.fn(() => (key) => key),
  mockGetRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@/api', () => ({ default: mockApi }))
vi.mock('@/data/role', () => ({
  transformRoleForList: mockTransformRoleForList,
  transformRole: mockTransformRole,
  transformRoleForServer: mockTransformRoleForServer,
  transformAvailablePermissions: mockTransformAvailablePermissions,
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: mockBuildRelationalQual,
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: mockGetRootTranslator,
  getRootPluaralTranslator: mockGetRootPluaralTranslator,
}))

import {
  getSupportedPerissionsApi,
  getRolesApi,
  createRoleApi,
  getRoleApi,
  updateRoleApi,
  deleteRoleApi,
  getRoleNamesApi,
} from '../roles-api'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))
import { isPortalLogin } from '@/utils/auth'

describe('roles-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getSupportedPerissionsApi', () => {
    it('calls /role/{moduleName}/supportedpermissions when moduleName provided', async () => {
      mockApi.get.mockResolvedValue([{ id: 1 }])
      await getSupportedPerissionsApi('request')
      expect(mockApi.get).toHaveBeenCalledWith('/role/request/supportedpermissions')
      expect(mockTransformAvailablePermissions).toHaveBeenCalledWith([{ id: 1 }])
    })

    it('calls /role/supportedpermissions when no moduleName', async () => {
      mockApi.get.mockResolvedValue([])
      await getSupportedPerissionsApi()
      expect(mockApi.get).toHaveBeenCalledWith('/role/supportedpermissions')
    })
  })

  describe('getRolesApi', () => {
    it('calls POST search/byqual with module prefix and default pagination', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 2 })
      const result = await getRolesApi('request', 25, 0)

      expect(mockApi.post).toHaveBeenCalledWith(
        'role/request/search/byqual',
        {},
        { params: { offset: 0, size: 25 }, notify: false }
      )
      expect(result.items).toHaveLength(2)
      expect(result.total).toBe(2)
      expect(mockTransformRoleForList).toHaveBeenCalledTimes(2)
    })

    it('omits module prefix when moduleName is empty', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getRolesApi(undefined, 10, 0)
      expect(mockApi.post).toHaveBeenCalledWith(
        'role/search/byqual',
        {},
        { params: { offset: 0, size: 10 }, notify: false }
      )
    })

    it('uses the cportal twin only when portal login has no moduleName', async () => {
      isPortalLogin.mockReturnValue(true)
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getRolesApi(undefined, 10, 0)
      await getRolesApi('request', 10, 0)
      isPortalLogin.mockReturnValue(false)
      expect(mockApi.post.mock.calls[0][0]).toBe('/cportal/role/search/byqual')
      expect(mockApi.post.mock.calls[1][0]).toBe('role/request/search/byqual')
    })

    it('uses default size 1000 when limit is undefined', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getRolesApi(undefined, undefined, undefined)
      expect(mockApi.post.mock.calls[0][2].params.size).toBe(1000)
      expect(mockApi.post.mock.calls[0][2].params.offset).toBe(0)
    })

    it('handles missing objectList by returning empty items', async () => {
      mockApi.post.mockResolvedValue({ totalCount: 0 })
      const result = await getRolesApi('request', 10, 0)
      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })

    it('merges additionalUrlParams into params', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })
      await getRolesApi('request', 10, 0, { extra: 'value' })
      expect(mockApi.post.mock.calls[0][2].params).toEqual({
        offset: 0,
        size: 10,
        extra: 'value',
      })
    })
  })

  describe('createRoleApi', () => {
    it('calls POST /role with transformed payload', async () => {
      mockApi.post.mockResolvedValue({ id: 1 })
      await createRoleApi({ name: 'admin' })
      expect(mockTransformRoleForServer).toHaveBeenCalledWith({ name: 'admin' })
      expect(mockApi.post).toHaveBeenCalledWith(
        '/role',
        { name: 'admin', forServer: true },
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('getRoleApi', () => {
    it('calls GET role/{id} and transforms result', async () => {
      mockApi.get.mockResolvedValue({ id: 5 })
      const result = await getRoleApi(5)
      expect(mockApi.get).toHaveBeenCalledWith('role/5')
      expect(mockTransformRole).toHaveBeenCalledWith({ id: 5 })
      expect(result).toEqual({ id: 5, single: true })
    })
  })

  describe('updateRoleApi', () => {
    it('calls PATCH /role/{id} with transformed payload', async () => {
      mockApi.patch.mockResolvedValue({ id: 7 })
      await updateRoleApi({ id: 7, name: 'agent' })
      expect(mockApi.patch).toHaveBeenCalledWith(
        '/role/7',
        { id: 7, name: 'agent', forServer: true },
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('deleteRoleApi', () => {
    it('calls DELETE /role/{id} with success message', async () => {
      mockApi.delete.mockResolvedValue({})
      await deleteRoleApi(9)
      expect(mockApi.delete).toHaveBeenCalledWith(
        '/role/9',
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('getRoleNamesApi', () => {
    it('omits qualDetails when ids array is empty', async () => {
      mockApi.post.mockResolvedValue({ objectList: [] })
      await getRoleNamesApi([])
      expect(mockApi.post).toHaveBeenCalledWith(
        'role/search/byqual',
        { qualDetails: undefined },
        { params: { offset: 0, size: 0 }, notify: false }
      )
      expect(mockBuildRelationalQual).not.toHaveBeenCalled()
    })

    it('builds qualDetails when ids present and returns names array', async () => {
      mockApi.post.mockResolvedValue({
        objectList: [{ name: 'Admin' }, { name: 'Agent' }],
      })
      const names = await getRoleNamesApi([1, 2])
      expect(mockBuildRelationalQual).toHaveBeenCalledWith('id', 'in', [1, 2], 'long', 'db')
      expect(mockApi.post.mock.calls[0][2].params.size).toBe(2)
      expect(names).toEqual(['Admin', 'Agent'])
    })

    it('handles missing objectList by returning empty array', async () => {
      mockApi.post.mockResolvedValue({})
      const names = await getRoleNamesApi([1])
      expect(names).toEqual([])
    })
  })
})
