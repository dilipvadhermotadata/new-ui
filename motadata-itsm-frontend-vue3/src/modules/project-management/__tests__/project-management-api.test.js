import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from '@/api'

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key, args) => (args ? `${key}:${JSON.stringify(args)}` : key)),
  getRootPluaralTranslator: vi.fn(() => (key) => `tc(${key})`),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@/data/qualification', () => ({
  buildNameFilterQuery: vi.fn((name) => ({ kind: 'name-filter', name })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ kind: 'flat', quals })),
}))

vi.mock('@/data/project-management', () => ({
  transformRiskType: vi.fn((d) => ({ ...d, transformed: 'risk-client' })),
  transformRiskTypeForServer: vi.fn((d) => ({ ...d, transformed: 'risk-server' })),
  transformProjectType: vi.fn((d) => ({ ...d, transformed: 'projecttype-client' })),
  transformProjectTypeForServer: vi.fn((d) => ({ ...d, transformed: 'projecttype-server' })),
}))

import {
  getRiskTypesApi,
  createRiskTypeApi,
  removeRiskTypeApi,
  updateRiskTypeApi,
  getProjectTypesApi,
  createProjectTypeApi,
  removeProjectTypeApi,
  updateProjectTypeApi,
} from '../project-management-api'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

describe('project-management API Layer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getRiskTypesApi', () => {
    it('POSTs to /project/risktype/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRiskTypesApi({})
      expect(api.post).toHaveBeenCalledWith(
        '/project/risktype/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('omits qualDetails when no name/selectedName/quals are provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRiskTypesApi({})
      const payload = api.post.mock.calls[0][1]
      expect(payload).toEqual({})
    })

    it('builds qualDetails when name is provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const { buildNameFilterQuery, buildFlatQualificationStructure } =
        await import('@/data/qualification')

      await getRiskTypesApi({ name: 'foo' })

      expect(buildNameFilterQuery).toHaveBeenCalledWith('foo')
      expect(buildFlatQualificationStructure).toHaveBeenCalled()
      const payload = api.post.mock.calls[0][1]
      expect(payload.qualDetails).toBeDefined()
    })

    it('uses default page size 1000 and offset 0 when none supplied', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRiskTypesApi({})
      const opts = api.post.mock.calls[0][2]
      expect(opts.params).toEqual({ size: 1000, offset: 0 })
      expect(opts.notify).toBe(false)
    })

    it('forwards explicit pageSize and offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRiskTypesApi({}, 50, 100)
      const opts = api.post.mock.calls[0][2]
      expect(opts.params).toEqual({ size: 50, offset: 100 })
    })

    it('sorts the response by objOrder, transforms each item, returns { items, total }', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [
          { id: 2, objOrder: 2 },
          { id: 1, objOrder: 1 },
        ],
        totalCount: 2,
      })

      const result = await getRiskTypesApi({})

      expect(result.total).toBe(2)
      expect(result.items.map((i) => i.id)).toEqual([1, 2])
      expect(result.items[0].transformed).toBe('risk-client')
    })

    it('defaults objectList to [] when missing on the response', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getRiskTypesApi({})
      expect(result.items).toEqual([])
    })

    it('builds qualification from selectedName + quals', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const { buildFlatQualificationStructure } = await import('@/data/qualification')

      await getRiskTypesApi({ selectedName: 'X', quals: [{ kind: 'extra' }] })

      const arg = buildFlatQualificationStructure.mock.calls[0][0]
      expect(arg).toContainEqual({ kind: 'name-filter', name: 'X' })
      expect(arg).toContainEqual({ kind: 'extra' })
    })
  })

  describe('createRiskTypeApi', () => {
    it('POSTs to /project/risktype with server-shaped payload', async () => {
      api.post.mockResolvedValueOnce({})

      await createRiskTypeApi({ name: 'low' })

      expect(api.post).toHaveBeenCalledWith(
        '/project/risktype',
        expect.objectContaining({ transformed: 'risk-server' }),
        expect.any(Object)
      )
    })

    it('passes added_successfully message in options', async () => {
      api.post.mockResolvedValueOnce({})
      await createRiskTypeApi({})
      const opts = api.post.mock.calls[0][2]
      expect(opts.message).toContain('added_successfully')
      expect(opts.message).toContain('project_risk')
    })

    it('runs the response through transformRiskType', async () => {
      api.post.mockResolvedValueOnce({ id: 9 })
      const result = await createRiskTypeApi({})
      expect(result.transformed).toBe('risk-client')
    })
  })

  describe('removeRiskTypeApi', () => {
    it('DELETEs /project/risktype/:id with removed_successfully message', async () => {
      api.delete.mockResolvedValueOnce({})

      await removeRiskTypeApi({ id: 42 })

      expect(api.delete).toHaveBeenCalledWith(
        '/project/risktype/42',
        expect.objectContaining({
          message: expect.stringContaining('removed_successfully'),
        })
      )
    })
  })

  describe('updateRiskTypeApi', () => {
    it('PATCHes /project/risktype/:id with server-shaped payload + updated_successfully message', async () => {
      api.patch.mockResolvedValueOnce({ id: 42 })

      await updateRiskTypeApi({ id: 42, name: 'changed' })

      expect(api.patch).toHaveBeenCalledWith(
        '/project/risktype/42',
        expect.objectContaining({ transformed: 'risk-server' }),
        expect.objectContaining({
          message: expect.stringContaining('updated_successfully'),
        })
      )
    })

    it('runs the response through transformRiskType', async () => {
      api.patch.mockResolvedValueOnce({ id: 42 })
      const result = await updateRiskTypeApi({ id: 42 })
      expect(result.transformed).toBe('risk-client')
    })
  })

  describe('getProjectTypesApi', () => {
    it('POSTs to /project/projecttype/search/byqual', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getProjectTypesApi({})
      expect(api.post.mock.calls[0][0]).toBe('/project/projecttype/search/byqual')
    })

    it('merges extra params into the request params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })

      await getProjectTypesApi({}, 25, 50, { extra: 'flag' })

      const opts = api.post.mock.calls[0][2]
      expect(opts.params).toEqual({ size: 25, offset: 50, extra: 'flag' })
    })

    it('sorts by objOrder and transforms via transformProjectType', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [
          { id: 'b', objOrder: 5 },
          { id: 'a', objOrder: 1 },
        ],
        totalCount: 2,
      })

      const result = await getProjectTypesApi({})

      expect(result.items.map((i) => i.id)).toEqual(['a', 'b'])
      expect(result.items[0].transformed).toBe('projecttype-client')
    })
  })

  describe('createProjectTypeApi', () => {
    it('POSTs to /project/projecttype with project_type message', async () => {
      api.post.mockResolvedValueOnce({})

      await createProjectTypeApi({ name: 'general' })

      expect(api.post).toHaveBeenCalledWith(
        '/project/projecttype',
        expect.objectContaining({ transformed: 'projecttype-server' }),
        expect.objectContaining({
          message: expect.stringContaining('project_type'),
        })
      )
    })

    it('runs the response through transformProjectType', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createProjectTypeApi({})
      expect(result.transformed).toBe('projecttype-client')
    })
  })

  describe('removeProjectTypeApi', () => {
    it('DELETEs /project/projecttype/:id with removed_successfully message', async () => {
      api.delete.mockResolvedValueOnce({})

      await removeProjectTypeApi({ id: 7 })

      expect(api.delete).toHaveBeenCalledWith(
        '/project/projecttype/7',
        expect.objectContaining({
          message: expect.stringContaining('removed_successfully'),
        })
      )
    })
  })

  describe('updateProjectTypeApi', () => {
    it('PATCHes /project/projecttype/:id with server-shaped payload + updated_successfully message', async () => {
      api.patch.mockResolvedValueOnce({ id: 7 })

      await updateProjectTypeApi({ id: 7, name: 'changed' })

      expect(api.patch).toHaveBeenCalledWith(
        '/project/projecttype/7',
        expect.objectContaining({ transformed: 'projecttype-server' }),
        expect.objectContaining({
          message: expect.stringContaining('updated_successfully'),
        })
      )
    })

    it('runs the response through transformProjectType', async () => {
      api.patch.mockResolvedValueOnce({ id: 7 })
      const result = await updateProjectTypeApi({ id: 7 })
      expect(result.transformed).toBe('projecttype-client')
    })
  })
})

describe('getProjectTypesApi on the support portal', () => {
  it('calls /cportal/project/projecttype/search/byqual', async () => {
    const { isPortalLogin } = await import('@/utils/auth')
    isPortalLogin.mockReturnValueOnce(true)
    api.post.mockResolvedValueOnce({ objectList: [] })
    await getProjectTypesApi({})
    expect(api.post).toHaveBeenCalledWith(
      '/cportal/project/projecttype/search/byqual',
      expect.anything(),
      expect.anything()
    )
  })
})
