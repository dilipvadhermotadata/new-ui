import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (k, p) => (p ? `${k}|${JSON.stringify(p)}` : k),
  getRootPluaralTranslator: () => (k, n) => (n === undefined ? k : `${k}:${n}`),
  getModuleTranslator: () => (k) => k,
  getModulePluaralTranslator: () => (k) => k,
}))
vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))
vi.mock('@ui', () => ({ successToast: vi.fn() }))

import api from '@/api'
import { isPortalLogin } from '@/utils/auth'
import { successToast } from '@ui'
import * as projectApi from '../project-api'

const PORTAL = [
  [false, ''],
  [true, '/cportal'],
]
const bulkResult = (over = {}) => ({ successIds: [], failerIds: {}, ...over })

describe('project-api behaviour', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isPortalLogin.mockReturnValue(false)
    Object.values(api).forEach((fn) => fn.mockResolvedValue({}))
  })

  describe('searchProjectsApi', () => {
    it('sends no qualification body when none is given and uses the default page', async () => {
      api.post.mockResolvedValue({})
      const result = await projectApi.searchProjectsApi(undefined)
      const [url, body, config] = api.post.mock.calls[0]
      expect(url).toBe('/project/search/byqual')
      expect(body).toEqual({})
      expect(config.params).toEqual({ offset: 0, size: 1000 })
      expect(result).toEqual({ items: [], total: undefined })
    })

    it('keeps an explicit zero limit and adds the sort column and qualification', async () => {
      await projectApi.searchProjectsApi({ quals: [] }, 0, 20, 'name')
      const [, body, config] = api.post.mock.calls[0]
      expect(body).toEqual({ qualDetails: { quals: [] } })
      expect(config.params).toEqual({ offset: 20, size: 0, sort_by: 'name' })
    })

    it.each(PORTAL)('portal=%s prefixes "%s"', async (portal, prefix) => {
      isPortalLogin.mockReturnValue(portal)
      await projectApi.searchProjectsApi(null, 10, 0)
      expect(api.post.mock.calls[0][0]).toBe(`${prefix}/project/search/byqual`)
    })

    it('maps the object list into list rows with the total', async () => {
      api.post.mockResolvedValue({ objectList: [{ id: 1 }, { id: 2 }], totalCount: 7 })
      const result = await projectApi.searchProjectsApi(null, 10, 0)
      expect(result.items.map((i) => i.id)).toEqual([1, 2])
      expect(result.total).toBe(7)
    })
  })

  describe.each(PORTAL)('portal=%s routes (%s)', (portal, prefix) => {
    beforeEach(() => isPortalLogin.mockReturnValue(portal))

    it.each([
      ['createApi', () => projectApi.createApi({ name: 'a' }), 'post', `${prefix}/project`],
      [
        'cloneProjectApi',
        () => projectApi.cloneProjectApi({ name: 'a' }, 9),
        'post',
        `${prefix}/project/clone/9`,
      ],
      ['getApi', () => projectApi.getApi(3), 'get', `${prefix}/project/3`],
      [
        'updateApi',
        () => projectApi.updateApi({ id: 3, name: 'n' }),
        'patch',
        `${prefix}/project/3`,
      ],
      [
        'deleteApi',
        () => projectApi.deleteApi(3, { archiveTask: true }),
        'delete',
        `${prefix}/project/3`,
      ],
      ['getMembersApi', () => projectApi.getMembersApi(3), 'get', `${prefix}/project/memberdata/3`],
      [
        'bulkUnarchiveApi',
        () => projectApi.bulkUnarchiveApi([1]),
        'patch',
        `${prefix}/project/bulk/unarchive`,
      ],
      [
        'bulkPermanentDeleteApi',
        () => projectApi.bulkPermanentDeleteApi([1]),
        'delete',
        `${prefix}/project/bulk/permanentdelete`,
      ],
      [
        'bulkDeleteApi',
        () => projectApi.bulkDeleteApi([1]),
        'delete',
        `${prefix}/project/bulk/delete`,
      ],
      [
        'bulkUpdateApi',
        () => projectApi.bulkUpdateApi([1], {}),
        'patch',
        `${prefix}/project/bulk/update`,
      ],
      [
        'bulkUpdateMemberApi',
        () => projectApi.bulkUpdateMemberApi(3, {}),
        'patch',
        `${prefix}/project/3/member/role`,
      ],
    ])('%s hits the right endpoint', async (_name, call, verb, url) => {
      await call()
      expect(api[verb].mock.calls[0][0]).toBe(url)
    })

    it('exportDataApi targets the analytics export, with the sort column when given', async () => {
      await projectApi.exportDataApi({ model: 'project' }, undefined, 'name')
      const [url, , config] = api.post.mock.calls[0]
      expect(url).toBe(`/analytics${prefix}/export/griddata`)
      expect(config.params).toEqual({ sort_by: 'name' })
      expect(config.message).toBe('export_successfully|{"resource":"project"}')
    })
  })

  it('exportDataApi sends no sort param by default', async () => {
    await projectApi.exportDataApi({ model: 'task' })
    expect(api.post.mock.calls[0][2].params).toEqual({})
  })

  it('exportPlanningDataApi always uses the portal planning export', async () => {
    await projectApi.exportPlanningDataApi({ model: 'task' })
    expect(api.post.mock.calls[0][0]).toBe('/analytics/cportal/export/project/planning')
  })

  describe('reads', () => {
    it('getApi returns the transformed project', async () => {
      api.get.mockResolvedValue({ id: 3 })
      expect(await projectApi.getApi(3)).toMatchObject({ id: 3 })
    })

    it('getMembersApi pages from the given offset and size', async () => {
      api.get.mockResolvedValue({ objectList: [{ id: 1 }], totalCount: 5 })
      const result = await projectApi.getMembersApi(3, 25, 50)
      expect(api.get.mock.calls[0][1]).toEqual({
        params: { offset: 50, size: 25 },
        notify: false,
      })
      expect(result.total).toBe(5)
      expect(result.items).toHaveLength(1)
    })

    it('getMembersApi defaults the page and tolerates a missing list', async () => {
      api.get.mockResolvedValue({})
      const result = await projectApi.getMembersApi(3)
      expect(api.get.mock.calls[0][1].params).toEqual({ offset: 0, size: 1000 })
      expect(result.items).toEqual([])
    })

    it('getRedirectionUrl returns the url from the access endpoint', async () => {
      api.get.mockResolvedValue({ url: '/go/here' })
      expect(await projectApi.getRedirectionUrl('project', 3)).toBe('/go/here')
      expect(api.get).toHaveBeenCalledWith('project/3/accessurl')
    })
  })

  describe('writes', () => {
    it('deleteApi forwards the extra params and names the archive in the message', async () => {
      await projectApi.deleteApi(3, { archiveTask: true })
      expect(api.delete.mock.calls[0][1].params).toEqual({ archiveTask: true })
      expect(api.delete.mock.calls[0][1].message).toContain('archived_successfully')
    })

    it('deleteApi without extra params sends an empty param object', async () => {
      await projectApi.deleteApi(3)
      expect(api.delete.mock.calls[0][1].params).toEqual({})
    })

    it('updateApi separates the id from the change and returns the project', async () => {
      api.patch.mockResolvedValue({ id: 3, name: 'n' })
      const result = await projectApi.updateApi({ id: 3, name: 'n' })
      expect(api.patch.mock.calls[0][1]).not.toHaveProperty('id')
      expect(result).toMatchObject({ id: 3 })
    })
  })

  describe('bulk results', () => {
    const fail = { 5: { userMessage: 'locked' }, 6: { userMessage: 'gone' } }

    it.each([
      ['bulkUpdateMemberApi', () => projectApi.bulkUpdateMemberApi(1, {}), 'patch'],
      ['bulkUnarchiveApi', () => projectApi.bulkUnarchiveApi([1]), 'patch'],
      ['bulkPermanentDeleteApi', () => projectApi.bulkPermanentDeleteApi([1]), 'delete'],
      ['bulkDeleteApi', () => projectApi.bulkDeleteApi([1, 2]), 'delete'],
      ['bulkUpdateApi', () => projectApi.bulkUpdateApi([1], {}), 'patch'],
    ])(
      '%s maps failures to id and message and toasts nothing without successes',
      async (_n, call, verb) => {
        api[verb].mockResolvedValue(bulkResult({ failerIds: fail }))
        expect(await call()).toEqual({
          failed: [
            { id: 5, message: 'locked' },
            { id: 6, message: 'gone' },
          ],
        })
        expect(successToast).not.toHaveBeenCalled()
      }
    )

    it.each([
      [
        'bulkUpdateMemberApi',
        () => projectApi.bulkUpdateMemberApi(1, {}),
        'patch',
        'updated_successfully',
        'updated_successfully_multiple',
        'project_member',
      ],
      [
        'bulkUnarchiveApi',
        () => projectApi.bulkUnarchiveApi([1]),
        'patch',
        'updated_successfully',
        'updated_successfully_multiple',
        'project',
      ],
      [
        'bulkPermanentDeleteApi',
        () => projectApi.bulkPermanentDeleteApi([1]),
        'delete',
        'deleted_successfully',
        'deleted_successfully_multiple',
        'project',
      ],
    ])('%s toasts singular vs plural', async (_n, call, verb, one, many, resource) => {
      api[verb].mockResolvedValue(bulkResult({ successIds: [1] }))
      await call()
      expect(successToast).toHaveBeenLastCalledWith(`${one}|{"resource":"${resource}:1"}`)
      api[verb].mockResolvedValue(bulkResult({ successIds: [1, 2] }))
      await call()
      expect(successToast).toHaveBeenLastCalledWith(`${many}|{"resource":"${resource}:2"}`)
    })

    it('bulkDeleteApi toasts the archive with the number of ids and forwards params', async () => {
      api.delete.mockResolvedValue(bulkResult({ successIds: [1] }))
      await projectApi.bulkDeleteApi([1, 2, 3], { archiveTask: false })
      expect(successToast).toHaveBeenCalledWith('archived_successfully|{"resource":"project:3"}')
      expect(api.delete.mock.calls[0][1]).toMatchObject({
        data: { objectIds: [1, 2, 3] },
        params: { archiveTask: false },
      })
    })

    it('bulkDeleteApi tolerates a response without failures', async () => {
      api.delete.mockResolvedValue({})
      expect(await projectApi.bulkDeleteApi([1])).toEqual({ failed: [] })
    })

    it.each([
      [[1], undefined, undefined, 'updated_successfully', 'project:1'],
      [[1, 2], undefined, undefined, 'updated_successfully_multiple', 'project:2'],
      [[1], 'add', 'task', 'added_successfully', 'task:1'],
      [[1, 2], 'add', 'task', 'added_successfully_multiple', 'task:2'],
    ])(
      'bulkUpdateApi successes %j action=%s type=%s toasts %s',
      async (ok, action, type, key, resource) => {
        api.patch.mockResolvedValue(bulkResult({ successIds: ok }))
        await projectApi.bulkUpdateApi([1], { a: 1 }, type, action)
        expect(successToast).toHaveBeenCalledWith(`${key}|{"resource":"${resource}"}`)
        expect(api.patch.mock.calls[0][1].objectIds).toEqual([1])
      }
    )
  })
})
