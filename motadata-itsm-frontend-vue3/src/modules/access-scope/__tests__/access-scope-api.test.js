import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
}))

vi.mock('@/data/access-scope', () => ({
  transformAccessScope: vi.fn((d) => ({ ...d, _scoped: true })),
  transformAccessScopeForServer: vi.fn((d) => ({ ...d, _server: true })),
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
  buildRelationalQualificationStructure: vi.fn((field, op, value, dataType, type) => ({
    rel: field,
    op,
    value,
    dataType,
    type,
  })),
  transformAvailableQualification: vi.fn((q) => ({ ...q, _avail: true })),
}))

vi.mock('@/modules/user-groups/user-groups-api', () => ({
  getTechnicianGroupsApi: vi.fn(),
}))

const { mockInvalidateScopes } = vi.hoisted(() => ({ mockInvalidateScopes: vi.fn() }))
vi.mock('@/state/access-scope/helpers', () => ({
  useAccessScopeMethods: () => ({ invalidateAccessScopes: mockInvalidateScopes }),
}))

import api from '@/api'
import { getTechnicianGroupsApi } from '@/modules/user-groups/user-groups-api'
import {
  getAccessScopesApi,
  getAccessScopeApi,
  createAccessScopeApi,
  updateAccessScopeApi,
  setAccessScopeEnabledApi,
  setAccessScopeDefaultApi,
  getGroupsAccessScopesApi,
  deleteAccessScopeApi,
  getSupportedDataApi,
} from '../access-scope-api'
import { transformAccessScope, transformAccessScopeForServer } from '@/data/access-scope'
import {
  buildRelationalQualificationStructure,
  transformAvailableQualification,
} from '@/data/qualification'

const BASE = '/accessscope'

// Each module's supported data is cached for the lifetime of the module, so a test that wants a
// real request has to ask about a module no earlier test used.
let moduleCounter = 0
const freshModule = () => `module_${++moduleCounter}`

describe('access-scope-api', () => {
  beforeEach(() => {
    // Reset rather than clear: `mockResolvedValueOnce` queues survive clearAllMocks and would
    // bleed into whichever later test first reaches the same verb.
    ;[api.get, api.post, api.patch, api.delete].forEach((fn) => {
      fn.mockReset()
      fn.mockResolvedValue({})
    })
    getTechnicianGroupsApi.mockReset()
    getTechnicianGroupsApi.mockResolvedValue({ items: [] })
    vi.clearAllMocks()
  })

  // The scope store resolves ids through getAccessScopesApi, sized to them.
  describe('getAccessScopesApi by ids', () => {
    it('sends only the id qual, sized by the caller', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getAccessScopesApi({ ids: [1, 2] }, 2, 0)

      expect(api.post).toHaveBeenCalledWith(
        `${BASE}/search/byqual`,
        {
          qualDetails: {
            flat: [{ rel: 'id', op: 'in', value: [1, 2], dataType: 'long', type: 'db' }],
          },
        },
        { params: { offset: 0, size: 2 } }
      )
    })

    // The Assign tab names the disabled scopes a technician holds too.
    it('does not narrow ids to enabled scopes', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getAccessScopesApi({ ids: [1] }, 1, 0)

      expect(buildRelationalQualificationStructure).not.toHaveBeenCalledWith(
        'enabled',
        expect.anything(),
        expect.anything(),
        expect.anything(),
        expect.anything()
      )
    })

    // A scope no longer belongs to one module, so the old ticket/asset refModel filter is gone.
    it('never filters by refModel', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getAccessScopesApi({ ids: [1] }, 1, 0)

      expect(buildRelationalQualificationStructure).not.toHaveBeenCalledWith(
        'refModel',
        expect.anything(),
        expect.anything(),
        expect.anything(),
        expect.anything()
      )
    })
  })

  // The scope store caches names, enabled state and the dropdown page, so every change clears it.
  describe('clearing the scope store', () => {
    it.each([
      ['create', () => createAccessScopeApi({ name: 'New' }), 'post'],
      ['update', () => updateAccessScopeApi(11, { name: 'X' }), 'patch'],
      ['enable', () => setAccessScopeEnabledApi(11, false), 'patch'],
      ['default', () => setAccessScopeDefaultApi(11, true), 'patch'],
      ['delete', () => deleteAccessScopeApi(11), 'delete'],
    ])('%s clears it once the server answers, passing the answer on', async (_, call, verb) => {
      api[verb].mockResolvedValueOnce({ id: 11 })

      await expect(call()).resolves.toEqual({ id: 11 })

      expect(mockInvalidateScopes).toHaveBeenCalledTimes(1)
    })

    it('keeps it when the server refuses the change', async () => {
      api.patch.mockRejectedValueOnce(new Error('held'))

      await expect(setAccessScopeEnabledApi(11, false)).rejects.toThrow('held')

      expect(mockInvalidateScopes).not.toHaveBeenCalled()
    })
  })

  describe('getAccessScopesApi', () => {
    it('POSTs to /accessscope/search/byqual with no qualDetails when unfiltered', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getAccessScopesApi()

      expect(api.post).toHaveBeenCalledWith(
        `${BASE}/search/byqual`,
        { qualDetails: undefined },
        { params: { offset: 0, size: 100 } }
      )
    })

    it('builds a name-contains qual when filters.name is provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getAccessScopesApi({ name: 'Foo' })

      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'name',
        'contains',
        'Foo',
        'string',
        'db'
      )
    })

    it.each([
      ['enabled', true],
      ['disabled', false],
    ])('builds enabled=%s qual for filterType=%s', async (filterType, expected) => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getAccessScopesApi({ filterType })

      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'enabled',
        'equal',
        expected,
        'boolean',
        'db'
      )
    })

    // The picker asks for the default scope by itself, as it can sit past its first page.
    it('builds a defaultScope=true qual when filters.defaultScope is set', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getAccessScopesApi({ defaultScope: true })

      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'defaultScope',
        'equal',
        true,
        'boolean',
        'db'
      )
    })

    it('passes through limit and offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getAccessScopesApi(undefined, 25, 50)

      expect(api.post).toHaveBeenCalledWith(
        `${BASE}/search/byqual`,
        { qualDetails: undefined },
        { params: { offset: 50, size: 25 } }
      )
    })

    it('maps items through transformAccessScope without a module name', async () => {
      api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })

      const result = await getAccessScopesApi()

      expect(result.total).toBe(1)
      expect(result.items[0]).toEqual({ id: 1, _scoped: true })
    })

    it('returns empty items when objectList is missing', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })

      await expect(getAccessScopesApi()).resolves.toMatchObject({ items: [] })
    })
  })

  describe('getAccessScopeApi', () => {
    it('GETs /accessscope/:id and applies transformAccessScope', async () => {
      api.get.mockResolvedValueOnce({ id: 5, name: 'A' })

      const result = await getAccessScopeApi(5)

      expect(api.get).toHaveBeenCalledWith(`${BASE}/5`)
      expect(transformAccessScope).toHaveBeenCalledWith({ id: 5, name: 'A' })
      expect(result).toEqual({ id: 5, name: 'A', _scoped: true })
    })
  })

  describe('createAccessScopeApi', () => {
    it('POSTs /accessscope with the transformed payload and a created message', async () => {
      const holders = { technicianIds: [1], technicianGroupIds: [] }
      await createAccessScopeApi({ name: 'New' }, holders)

      // One request: the holders go in the same payload.
      expect(transformAccessScopeForServer).toHaveBeenCalledWith({ name: 'New' }, holders)
      expect(api.post).toHaveBeenCalledTimes(1)
      expect(api.post).toHaveBeenCalledWith(BASE, expect.objectContaining({ _server: true }), {
        message: 'created_successfully',
      })
    })
  })

  describe('updateAccessScopeApi', () => {
    it('PATCHes /accessscope/:id with the transformed payload and an updated message', async () => {
      const holders = { technicianIds: [1], technicianGroupIds: [7] }
      await updateAccessScopeApi(11, { name: 'X' }, holders)

      expect(transformAccessScopeForServer).toHaveBeenCalledWith({ name: 'X' }, holders)
      expect(api.patch).toHaveBeenCalledTimes(1)
      expect(api.patch).toHaveBeenCalledWith(
        `${BASE}/11`,
        expect.objectContaining({ _server: true }),
        { message: 'updated_successfully' }
      )
    })
  })

  describe('setAccessScopeEnabledApi', () => {
    it.each([true, false])('PATCHes enabled=%s on its own', async (enabled) => {
      await setAccessScopeEnabledApi(11, enabled)

      expect(api.patch).toHaveBeenCalledWith(`${BASE}/11`, { enabled }, expect.any(Object))
      // The whole scope is not resent, so a toggle cannot clobber the module entries.
      expect(transformAccessScopeForServer).not.toHaveBeenCalled()
    })
  })

  describe('setAccessScopeDefaultApi', () => {
    it.each([true, false])('PATCHes defaultScope=%s on its own', async (defaultScope) => {
      await setAccessScopeDefaultApi(11, defaultScope)

      expect(api.patch).toHaveBeenCalledWith(`${BASE}/11`, { defaultScope }, expect.any(Object))
      expect(transformAccessScopeForServer).not.toHaveBeenCalled()
    })
  })

  describe('deleteAccessScopeApi', () => {
    it('DELETEs /accessscope/:id with a removed message', async () => {
      await deleteAccessScopeApi(88)

      expect(api.delete).toHaveBeenCalledWith(`${BASE}/88`, {
        message: 'removed_successfully',
      })
    })
  })

  describe('getSupportedDataApi', () => {
    it('GETs :moduleName/accessscope/supportQual and maps every item', async () => {
      const moduleName = freshModule()
      api.get.mockResolvedValueOnce([{ key: 'a' }, { key: 'b' }])

      const result = await getSupportedDataApi(moduleName)

      expect(api.get).toHaveBeenCalledWith(`${moduleName}/accessscope/supportQual`)
      expect(transformAvailableQualification).toHaveBeenCalledTimes(2)
      expect(result).toHaveLength(2)
      expect(result[0]._avail).toBe(true)
    })

    it('returns an empty array when the response is null', async () => {
      api.get.mockResolvedValueOnce(null)

      await expect(getSupportedDataApi(freshModule())).resolves.toEqual([])
    })

    it('freezes the result, so a consumer cannot corrupt the cache', async () => {
      api.get.mockResolvedValueOnce([{ key: 'a' }])

      const result = await getSupportedDataApi(freshModule())

      expect(Object.isFrozen(result)).toBe(true)
    })

    // Every module entry asks for its own condition fields, so repeats must cost nothing.
    it('caches per module, so a repeat asks the server once', async () => {
      const moduleName = freshModule()
      api.get.mockResolvedValue([{ key: 'a' }])

      const first = await getSupportedDataApi(moduleName)
      const second = await getSupportedDataApi(moduleName)

      expect(api.get).toHaveBeenCalledTimes(1)
      expect(second).toBe(first)
    })

    it('does not cache a failure, so the next ask retries', async () => {
      const moduleName = freshModule()
      api.get.mockRejectedValueOnce(new Error('boom'))

      await expect(getSupportedDataApi(moduleName)).rejects.toThrow('boom')

      api.get.mockResolvedValueOnce([{ key: 'a' }])
      await expect(getSupportedDataApi(moduleName)).resolves.toHaveLength(1)
      expect(api.get).toHaveBeenCalledTimes(2)
    })
  })

  describe('getGroupsAccessScopesApi', () => {
    it('asks for nothing when no group is selected', async () => {
      await expect(getGroupsAccessScopesApi([])).resolves.toEqual([])

      expect(api.post).not.toHaveBeenCalled()
    })

    it('POSTs the group ids to /accessscope/groups without a toast', async () => {
      api.post.mockResolvedValueOnce([])

      await getGroupsAccessScopesApi([5])

      expect(api.post).toHaveBeenCalledWith(`${BASE}/groups`, { objectIds: [5] }, { notify: false })
    })

    it('returns nothing when the groups hold no scopes', async () => {
      api.post.mockResolvedValueOnce([{ groupId: 5, scopes: [] }])

      await expect(getGroupsAccessScopesApi([5])).resolves.toEqual([])
      // No scopes means no need to look up any group name.
      expect(getTechnicianGroupsApi).not.toHaveBeenCalled()
    })

    it('handles a null response', async () => {
      api.post.mockResolvedValueOnce(null)

      await expect(getGroupsAccessScopesApi([5])).resolves.toEqual([])
    })

    // The resolve endpoint knows group ids only, so the names come from a second read.
    it('reads the group names and keys the result by scope', async () => {
      api.post.mockResolvedValueOnce([{ groupId: 5, scopes: [{ id: 2 }] }])
      getTechnicianGroupsApi.mockResolvedValueOnce({ items: [{ id: 5, name: 'IT Support Group' }] })

      const result = await getGroupsAccessScopesApi([5])

      expect(getTechnicianGroupsApi).toHaveBeenCalledWith(
        [expect.objectContaining({ rel: 'id', op: 'in', value: [5] })],
        1
      )
      expect(result).toEqual([{ scopeId: 2, groupNames: ['IT Support Group'] }])
    })

    it('lists every group that gives the same scope', async () => {
      api.post.mockResolvedValueOnce([
        { groupId: 5, scopes: [{ id: 2 }] },
        { groupId: 6, scopes: [{ id: 2 }] },
      ])
      getTechnicianGroupsApi.mockResolvedValueOnce({
        items: [
          { id: 5, name: 'IT Support Group' },
          { id: 6, name: 'Network Operations Group' },
        ],
      })

      await expect(getGroupsAccessScopesApi([5, 6])).resolves.toEqual([
        { scopeId: 2, groupNames: ['IT Support Group', 'Network Operations Group'] },
      ])
    })

    it('collects every scope a single group gives', async () => {
      api.post.mockResolvedValueOnce([{ groupId: 5, scopes: [{ id: 2 }, { id: 3 }] }])
      getTechnicianGroupsApi.mockResolvedValueOnce({ items: [{ id: 5, name: 'IT Support Group' }] })

      const result = await getGroupsAccessScopesApi([5])

      expect(result.map((r) => r.scopeId)).toEqual([2, 3])
    })

    it('skips the groups that hold nothing when looking names up', async () => {
      api.post.mockResolvedValueOnce([
        { groupId: 5, scopes: [{ id: 2 }] },
        { groupId: 6, scopes: [] },
      ])
      getTechnicianGroupsApi.mockResolvedValueOnce({ items: [{ id: 5, name: 'IT Support Group' }] })

      await getGroupsAccessScopesApi([5, 6])

      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'id',
        'in',
        [5],
        'long',
        'db'
      )
    })

    it('still reports the scope when its group name cannot be resolved', async () => {
      api.post.mockResolvedValueOnce([{ groupId: 5, scopes: [{ id: 2 }] }])

      await expect(getGroupsAccessScopesApi([5])).resolves.toEqual([{ scopeId: 2, groupNames: [] }])
    })
  })
})
