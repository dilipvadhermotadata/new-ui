import { describe, it, expect, vi, beforeEach } from 'vitest'

// ---- top-level mocks ----
vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

vi.mock('@api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({ objectList: [], totalCount: 0 }),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key, params) => key,
  getRootPluaralTranslator: () => (key) => key,
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, value, type, source) => ({
    field,
    op,
    value,
    type,
    source,
  })),
  buildFlatQualificationStructure: vi.fn((quals) => ({
    type: 'FlatQualificationRest',
    quals,
  })),
  buildUnaryQualificationStructure: vi.fn((field, operator, source) => ({
    type: 'UnaryQualificationRest',
    field,
    operator,
    source,
  })),
}))

vi.mock('@data/role', () => ({
  transformAvailablePermissions: vi.fn((d) => ({
    ...d,
    permissionsTransformed: true,
  })),
  transformRoleForList: vi.fn((d) => ({ ...d, roleListTransformed: true })),
  transformRole: vi.fn((d) => ({ ...d, roleTransformed: true })),
  transformRoleForServer: vi.fn((d) => ({
    name: d.name,
    description: d.description,
    users: d.users,
    permissions: d.permissions,
    isDefault: d.isDefault,
    model: d.moduleName,
  })),
}))

// ---- imports (after mocks) ----
import api from '@api'
import { buildRelationalQualificationStructure } from '@data/qualification'
import {
  buildFlatQualificationStructure,
  buildUnaryQualificationStructure,
} from '@data/qualification'
import {
  transformAvailablePermissions,
  transformRoleForList,
  transformRole,
  transformRoleForServer,
} from '@data/role'

import {
  getSupportedPerissionsApi,
  getRolesApi,
  createRoleApi,
  getRoleApi,
  updateRoleApi,
  deleteRoleApi,
  getRoleNamesApi,
} from '../roles-api'

// ---- setup ----
beforeEach(() => {
  vi.clearAllMocks()
  api.get.mockResolvedValue({})
  api.post.mockResolvedValue({ objectList: [], totalCount: 0 })
  api.patch.mockResolvedValue({})
  api.delete.mockResolvedValue({})
})

// ===========================================================================
// getSupportedPerissionsApi
// ===========================================================================
describe('getSupportedPerissionsApi', () => {
  it('calls api.get with correct URL when moduleName is provided', async () => {
    api.get.mockResolvedValueOnce({ module1: [] })
    await getSupportedPerissionsApi('incident')
    expect(api.get).toHaveBeenCalledWith('/role/incident/supportedpermissions')
  })

  it('calls api.get without moduleName prefix when moduleName is not provided', async () => {
    api.get.mockResolvedValueOnce({})
    await getSupportedPerissionsApi()
    expect(api.get).toHaveBeenCalledWith('/role/supportedpermissions')
  })

  it('calls api.get without moduleName prefix when moduleName is empty string', async () => {
    api.get.mockResolvedValueOnce({})
    await getSupportedPerissionsApi('')
    expect(api.get).toHaveBeenCalledWith('/role/supportedpermissions')
  })

  it('transforms the response using transformAvailablePermissions', async () => {
    const mockPermissions = { module1: [{ name: 'perm1' }] }
    api.get.mockResolvedValueOnce(mockPermissions)
    const result = await getSupportedPerissionsApi('incident')
    expect(transformAvailablePermissions).toHaveBeenCalledWith(mockPermissions)
    expect(result.permissionsTransformed).toBe(true)
  })
})

// ===========================================================================
// getRolesApi
// ===========================================================================
describe('getRolesApi', () => {
  it('calls api.post with correct URL when moduleName is provided', async () => {
    await getRolesApi('incident', 25, 10)
    expect(api.post).toHaveBeenCalledWith(
      'role/incident/search/byqual',
      {},
      expect.objectContaining({
        params: expect.objectContaining({ offset: 10, size: 25 }),
        notify: false,
      })
    )
  })

  it('calls api.post without moduleName prefix when moduleName is falsy', async () => {
    await getRolesApi('', 25, 10)
    expect(api.post).toHaveBeenCalledWith('role/search/byqual', {}, expect.any(Object))
  })

  it('defaults size to 1000 when limit is undefined', async () => {
    await getRolesApi('incident', undefined, 0)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      {},
      expect.objectContaining({
        params: expect.objectContaining({ size: 1000 }),
      })
    )
  })

  it('defaults offset to 0 when offset is falsy', async () => {
    await getRolesApi('incident', 25, 0)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      {},
      expect.objectContaining({
        params: expect.objectContaining({ offset: 0 }),
      })
    )
  })

  it('uses provided limit value when limit is explicitly set', async () => {
    await getRolesApi('incident', 50, 10)
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      {},
      expect.objectContaining({
        params: expect.objectContaining({ size: 50 }),
      })
    )
  })

  it('merges additionalUrlParams into request params', async () => {
    await getRolesApi('incident', 25, 0, { sort_by: 'name' })
    expect(api.post).toHaveBeenCalledWith(
      expect.any(String),
      {},
      expect.objectContaining({
        params: expect.objectContaining({
          offset: 0,
          size: 25,
          sort_by: 'name',
        }),
      })
    )
  })

  it('returns transformed items and total from response', async () => {
    api.post.mockResolvedValueOnce({
      objectList: [
        { id: 1, name: 'Admin' },
        { id: 2, name: 'User' },
      ],
      totalCount: 2,
    })
    const result = await getRolesApi('incident', 25, 0)
    expect(result.items).toHaveLength(2)
    expect(result.items[0].roleListTransformed).toBe(true)
    expect(result.items[1].roleListTransformed).toBe(true)
    expect(result.total).toBe(2)
  })

  it('handles null objectList gracefully', async () => {
    api.post.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
    const result = await getRolesApi('incident', 25, 0)
    expect(result.items).toEqual([])
    expect(result.total).toBe(0)
  })

  it('handles missing objectList (undefined) gracefully', async () => {
    api.post.mockResolvedValueOnce({ totalCount: 0 })
    const result = await getRolesApi('incident', 25, 0)
    expect(result.items).toEqual([])
  })

  describe('qualificationFactors', () => {
    it('sends empty body when no factors are provided', async () => {
      await getRolesApi('incident', 25, 0, {}, {})
      expect(api.post).toHaveBeenCalledWith('role/incident/search/byqual', {}, expect.any(Object))
      expect(buildFlatQualificationStructure).not.toHaveBeenCalled()
    })

    it('builds qualification for whitespace name (truthy check, no trim)', async () => {
      await getRolesApi('incident', 25, 0, {}, { name: '   ', oobType: undefined })
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'name',
        'contains',
        '   ',
        'string',
        'db'
      )
    })

    it('builds a name qualification when search term is provided', async () => {
      await getRolesApi('incident', 25, 0, {}, { name: 'Admin' })
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'name',
        'contains',
        'Admin',
        'string',
        'db'
      )
      expect(api.post).toHaveBeenCalledWith(
        'role/incident/search/byqual',
        expect.objectContaining({
          qualDetails: expect.objectContaining({
            type: 'FlatQualificationRest',
          }),
        }),
        expect.any(Object)
      )
    })

    it('uses name as-is (no trimming) when building the qualification', async () => {
      await getRolesApi('incident', 25, 0, {}, { name: '  SuperAdmin  ' })
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'name',
        'contains',
        '  SuperAdmin  ',
        'string',
        'db'
      )
    })

    it('builds an oobType IS_NOT_NULL unary qualification when oobType is "is_not_null"', async () => {
      await getRolesApi('incident', 25, 0, {}, { oobType: 'is_not_null' })
      expect(buildUnaryQualificationStructure).toHaveBeenCalledWith('oobType', 'is_not_null', 'db')
    })

    it('builds an oobType IS_NULL unary qualification when oobType is "is_null"', async () => {
      await getRolesApi('incident', 25, 0, {}, { oobType: 'is_null' })
      expect(buildUnaryQualificationStructure).toHaveBeenCalledWith('oobType', 'is_null', 'db')
    })

    it('does not build an oobType qualification when oobType is undefined', async () => {
      await getRolesApi('incident', 25, 0, {}, { oobType: undefined })
      expect(buildUnaryQualificationStructure).not.toHaveBeenCalled()
    })

    it('combines name and oobType qualifications when both provided', async () => {
      await getRolesApi('incident', 25, 0, {}, { name: 'Admin', oobType: 'is_null' })
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'name',
        'contains',
        'Admin',
        'string',
        'db'
      )
      expect(buildUnaryQualificationStructure).toHaveBeenCalledWith('oobType', 'is_null', 'db')
      expect(buildFlatQualificationStructure).toHaveBeenCalledTimes(1)
      const passedQuals = buildFlatQualificationStructure.mock.calls[0][0]
      expect(passedQuals).toHaveLength(2)
    })
  })
})

// ===========================================================================
// createRoleApi
// ===========================================================================
describe('createRoleApi', () => {
  it('calls api.post with correct URL and transformed body', async () => {
    const roleData = {
      name: 'New Role',
      description: 'A new role',
      users: [1, 2],
      permissions: { read: true },
      isDefault: false,
      moduleName: 'incident',
    }
    api.post.mockResolvedValueOnce({ id: 1 })
    await createRoleApi(roleData)
    expect(transformRoleForServer).toHaveBeenCalledWith(roleData)
    expect(api.post).toHaveBeenCalledWith(
      '/role',
      expect.objectContaining({
        name: 'New Role',
        description: 'A new role',
        users: [1, 2],
        permissions: { read: true },
        isDefault: false,
        model: 'incident',
      }),
      expect.objectContaining({ message: expect.any(String) })
    )
  })

  it('includes success message in the request options', async () => {
    api.post.mockResolvedValueOnce({ id: 1 })
    await createRoleApi({ name: 'Role' })
    const callArgs = api.post.mock.calls[0]
    expect(callArgs[2]).toHaveProperty('message')
    expect(typeof callArgs[2].message).toBe('string')
  })
})

// ===========================================================================
// getRoleApi
// ===========================================================================
describe('getRoleApi', () => {
  it('calls api.get with correct URL including role id', async () => {
    api.get.mockResolvedValueOnce({ id: 5, name: 'Admin' })
    await getRoleApi(5)
    expect(api.get).toHaveBeenCalledWith('role/5')
  })

  it('transforms the response using transformRole', async () => {
    const mockRole = { id: 5, name: 'Admin', permissions: {} }
    api.get.mockResolvedValueOnce(mockRole)
    const result = await getRoleApi(5)
    expect(transformRole).toHaveBeenCalledWith(mockRole)
    expect(result.roleTransformed).toBe(true)
  })
})

// ===========================================================================
// updateRoleApi
// ===========================================================================
describe('updateRoleApi', () => {
  it('calls api.patch with correct URL including role id and transformed body', async () => {
    const roleData = {
      id: 10,
      name: 'Updated Role',
      description: 'Updated desc',
      users: [3],
      permissions: { write: true },
      isDefault: true,
      moduleName: 'change',
    }
    api.patch.mockResolvedValueOnce({ id: 10 })
    await updateRoleApi(roleData)
    expect(transformRoleForServer).toHaveBeenCalledWith(roleData)
    expect(api.patch).toHaveBeenCalledWith(
      '/role/10',
      expect.objectContaining({
        name: 'Updated Role',
        description: 'Updated desc',
        users: [3],
        permissions: { write: true },
        isDefault: true,
        model: 'change',
      }),
      expect.objectContaining({ message: expect.any(String) })
    )
  })

  it('includes success message in the request options', async () => {
    api.patch.mockResolvedValueOnce({ id: 1 })
    await updateRoleApi({ id: 1, name: 'Role' })
    const callArgs = api.patch.mock.calls[0]
    expect(callArgs[2]).toHaveProperty('message')
    expect(typeof callArgs[2].message).toBe('string')
  })
})

// ===========================================================================
// deleteRoleApi
// ===========================================================================
describe('deleteRoleApi', () => {
  it('calls api.delete with correct URL including role id', async () => {
    await deleteRoleApi(15)
    expect(api.delete).toHaveBeenCalledWith(
      '/role/15',
      expect.objectContaining({ message: expect.any(String) })
    )
  })

  it('includes success message in the request options', async () => {
    await deleteRoleApi(15)
    const callArgs = api.delete.mock.calls[0]
    expect(callArgs[1]).toHaveProperty('message')
    expect(typeof callArgs[1].message).toBe('string')
  })
})

// ===========================================================================
// getRoleNamesApi
// ===========================================================================
describe('getRoleNamesApi', () => {
  it('calls api.post with qualification when ids array is non-empty', async () => {
    api.post.mockResolvedValueOnce({
      objectList: [{ name: 'Admin' }, { name: 'User' }],
    })
    await getRoleNamesApi([1, 2])
    expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
      'id',
      'in',
      [1, 2],
      'long',
      'db'
    )
    expect(api.post).toHaveBeenCalledWith(
      'role/search/byqual',
      {
        qualDetails: expect.objectContaining({
          field: 'id',
          op: 'in',
          value: [1, 2],
        }),
      },
      expect.objectContaining({
        params: { offset: 0, size: 2 },
        notify: false,
      })
    )
  })

  it('sends undefined qualDetails when ids array is empty', async () => {
    api.post.mockResolvedValueOnce({ objectList: [] })
    await getRoleNamesApi([])
    expect(buildRelationalQualificationStructure).not.toHaveBeenCalled()
    expect(api.post).toHaveBeenCalledWith(
      'role/search/byqual',
      { qualDetails: undefined },
      expect.objectContaining({
        params: { offset: 0, size: 0 },
        notify: false,
      })
    )
  })

  it('returns array of role names from response', async () => {
    api.post.mockResolvedValueOnce({
      objectList: [
        { name: 'Admin', id: 1 },
        { name: 'User', id: 2 },
        { name: 'Viewer', id: 3 },
      ],
    })
    const result = await getRoleNamesApi([1, 2, 3])
    expect(result).toEqual(['Admin', 'User', 'Viewer'])
  })

  it('handles null objectList gracefully', async () => {
    api.post.mockResolvedValueOnce({ objectList: null })
    const result = await getRoleNamesApi([1])
    expect(result).toEqual([])
  })

  it('handles missing objectList (undefined) gracefully', async () => {
    api.post.mockResolvedValueOnce({})
    const result = await getRoleNamesApi([1])
    expect(result).toEqual([])
  })

  it('sets size param equal to the length of the ids array', async () => {
    api.post.mockResolvedValueOnce({ objectList: [] })
    await getRoleNamesApi([10, 20, 30, 40, 50])
    expect(api.post).toHaveBeenCalledWith(
      'role/search/byqual',
      expect.any(Object),
      expect.objectContaining({
        params: expect.objectContaining({ size: 5 }),
      })
    )
  })
})
