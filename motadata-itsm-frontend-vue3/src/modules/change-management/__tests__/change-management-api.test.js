import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

const { mockIsPortalLogin } = vi.hoisted(() => ({
  mockIsPortalLogin: vi.fn(() => false),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: mockIsPortalLogin,
}))

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
}))

vi.mock('@/data/change-management', () => ({
  transformRiskType: vi.fn((d) => ({ ...d, _r: true })),
  transformRiskTypeForServer: vi.fn((d) => ({ ...d, _rs: true })),
  transformChangeType: vi.fn((d) => ({ ...d, _c: true })),
  transformChangeTypeForServer: vi.fn((d) => ({ ...d, _cs: true })),
  transformReasonType: vi.fn((d) => ({ ...d, _re: true })),
  transformReasonTypeForServer: vi.fn((d) => ({ ...d, _res: true })),
  transformTargetEnvironment: vi.fn((d) => ({ ...d, _t: true })),
  transformTargetEnvironmentForServer: vi.fn((d) => ({ ...d, _ts: true })),
}))

vi.mock('@/data/qualification', () => ({
  buildNameFilterQuery: vi.fn((name, op = 'equal') => ({ filter: 'name', name, op })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
  buildRelationalQualificationStructure: vi.fn((field, op, vals, dataType, type) => ({
    rel: field,
    op,
    vals,
    dataType,
    type,
  })),
}))

import api from '@/api'
import {
  getRiskTypesApi,
  createRiskTypeApi,
  removeRiskTypeApi,
  updateRiskTypeApi,
  getChangeTypesApi,
  createChangeTypeApi,
  removeChangeTypeApi,
  updateChangeTypeApi,
  getReasonTypesApi,
  createReasonTypeApi,
  removeReasonTypeApi,
  updateReasonTypeApi,
  getTargetEnvironmentsApi,
  createTargetEnvironmentApi,
  removeTargetEnvironmentApi,
  updateTargetEnvironmentApi,
} from '../change-management-api'
import {
  transformRiskType,
  transformRiskTypeForServer,
  transformChangeType,
  transformChangeTypeForServer,
  transformReasonType,
  transformReasonTypeForServer,
  transformTargetEnvironment,
  transformTargetEnvironmentForServer,
} from '@/data/change-management'
import { buildNameFilterQuery, buildRelationalQualificationStructure } from '@/data/qualification'

describe('change-management-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('search APIs on the support portal', () => {
    it.each([
      ['getRiskTypesApi', () => getRiskTypesApi({}), '/cportal/change/risktype/search/byqual'],
      [
        'getChangeTypesApi',
        () => getChangeTypesApi({}),
        '/cportal/change/changetype/search/byqual',
      ],
      [
        'getReasonTypesApi',
        () => getReasonTypesApi({}),
        '/cportal/change/reasontype/search/byqual',
      ],
      [
        'getTargetEnvironmentsApi',
        () => getTargetEnvironmentsApi({}),
        '/cportal/change/targetenvironment/search/byqual',
      ],
    ])('%s POSTs to %s', async (_name, call, url) => {
      mockIsPortalLogin.mockReturnValueOnce(true)
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await call()
      expect(api.post.mock.calls[0][0]).toBe(url)
    })
  })

  // ────────────────────────────────────────────────────────────
  // RISK TYPE
  // ────────────────────────────────────────────────────────────
  describe('getRiskTypesApi', () => {
    it('POSTs to /change/risktype/search/byqual with default size 1000 and offset 0', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRiskTypesApi({})
      expect(api.post).toHaveBeenCalledWith(
        '/change/risktype/search/byqual',
        {},
        { params: { size: 1000, offset: 0 }, notify: false }
      )
    })

    it('passes through provided pageSize, offset, and extra params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRiskTypesApi({}, 25, 50, { extra: 'x' })
      expect(api.post).toHaveBeenCalledWith(
        '/change/risktype/search/byqual',
        {},
        { params: { size: 25, offset: 50, extra: 'x' }, notify: false }
      )
    })

    it('builds qualification when name is provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRiskTypesApi({ name: 'High' })
      expect(buildNameFilterQuery).toHaveBeenCalledWith('High')
      const body = api.post.mock.calls[0][1]
      expect(body).toHaveProperty('qualDetails')
    })

    it('builds qualification when selectedName array is provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRiskTypesApi({ selectedName: ['A', 'B'] })
      expect(buildNameFilterQuery).toHaveBeenCalledWith(['A', 'B'], 'in')
    })

    it('omits qualDetails when no filters supplied', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getRiskTypesApi({})
      const body = api.post.mock.calls[0][1]
      expect(body).toEqual({})
    })

    it('sorts results by objOrder and maps each item through transformRiskType', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [
          { id: 2, objOrder: 5 },
          { id: 1, objOrder: 1 },
        ],
        totalCount: 2,
      })
      const result = await getRiskTypesApi({})
      expect(transformRiskType).toHaveBeenCalledTimes(2)
      // sortBy puts objOrder=1 first
      expect(result.items[0].id).toBe(1)
      expect(result.items[1].id).toBe(2)
      expect(result.total).toBe(2)
    })

    it('returns empty items array when objectList is missing', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getRiskTypesApi({})
      expect(result.items).toEqual([])
      expect(transformRiskType).not.toHaveBeenCalled()
    })
  })

  describe('createRiskTypeApi', () => {
    it('transforms input for server then POSTs to /change/risktype with success message', async () => {
      api.post.mockResolvedValueOnce({ id: 1, name: 'A' })
      await createRiskTypeApi({ name: 'A', color: '#fff' })
      expect(transformRiskTypeForServer).toHaveBeenCalledWith({ name: 'A', color: '#fff' })
      expect(api.post).toHaveBeenCalledWith(
        '/change/risktype',
        expect.objectContaining({ _rs: true }),
        { message: 'added_successfully' }
      )
    })

    it('passes the response through transformRiskType', async () => {
      api.post.mockResolvedValueOnce({ id: 9 })
      const result = await createRiskTypeApi({})
      expect(transformRiskType).toHaveBeenCalledWith({ id: 9 })
      expect(result).toEqual({ id: 9, _r: true })
    })
  })

  describe('removeRiskTypeApi', () => {
    it('DELETEs /change/risktype/:id with success message', async () => {
      api.delete.mockResolvedValueOnce({})
      await removeRiskTypeApi({ id: 7 })
      expect(api.delete).toHaveBeenCalledWith('/change/risktype/7', {
        message: 'removed_successfully',
      })
    })
  })

  describe('updateRiskTypeApi', () => {
    it('transforms input for server then PATCHes /change/risktype/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 3 })
      await updateRiskTypeApi({ id: 3, name: 'B', color: '#000' })
      expect(transformRiskTypeForServer).toHaveBeenCalledWith({ id: 3, name: 'B', color: '#000' })
      expect(api.patch).toHaveBeenCalledWith(
        '/change/risktype/3',
        expect.objectContaining({ _rs: true }),
        { message: 'updated_successfully' }
      )
    })

    it('passes response through transformRiskType', async () => {
      api.patch.mockResolvedValueOnce({ id: 4 })
      const result = await updateRiskTypeApi({ id: 4 })
      expect(transformRiskType).toHaveBeenCalledWith({ id: 4 })
      expect(result).toEqual({ id: 4, _r: true })
    })
  })

  // ────────────────────────────────────────────────────────────
  // CHANGE TYPE
  // ────────────────────────────────────────────────────────────
  describe('getChangeTypesApi', () => {
    it('POSTs to /change/changetype/search/byqual with default params and notify suppressed', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getChangeTypesApi({})
      expect(api.post).toHaveBeenCalledWith(
        '/change/changetype/search/byqual',
        {},
        { params: { size: 1000, offset: 0 }, notify: false }
      )
    })

    it('sorts and maps through transformChangeType', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [
          { id: 2, objOrder: 9 },
          { id: 1, objOrder: 2 },
        ],
        totalCount: 2,
      })
      const result = await getChangeTypesApi({})
      expect(transformChangeType).toHaveBeenCalledTimes(2)
      expect(result.items[0].id).toBe(1)
      expect(result.total).toBe(2)
    })
  })

  describe('createChangeTypeApi', () => {
    it('POSTs to /change/changetype with transformed payload and added message', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      const result = await createChangeTypeApi({ name: 'X' })
      expect(transformChangeTypeForServer).toHaveBeenCalledWith({ name: 'X' })
      expect(api.post).toHaveBeenCalledWith(
        '/change/changetype',
        expect.objectContaining({ _cs: true }),
        { message: 'added_successfully' }
      )
      expect(result).toEqual({ id: 1, _c: true })
    })
  })

  describe('removeChangeTypeApi', () => {
    it('DELETEs /change/changetype/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await removeChangeTypeApi({ id: 11 })
      expect(api.delete).toHaveBeenCalledWith('/change/changetype/11', {
        message: 'removed_successfully',
      })
    })
  })

  describe('updateChangeTypeApi', () => {
    it('PATCHes /change/changetype/:id with transformed payload and update message', async () => {
      api.patch.mockResolvedValueOnce({ id: 5 })
      const result = await updateChangeTypeApi({ id: 5, name: 'Y' })
      expect(transformChangeTypeForServer).toHaveBeenCalledWith({ id: 5, name: 'Y' })
      expect(api.patch).toHaveBeenCalledWith(
        '/change/changetype/5',
        expect.objectContaining({ _cs: true }),
        { message: 'updated_successfully' }
      )
      expect(result).toEqual({ id: 5, _c: true })
    })
  })

  // ────────────────────────────────────────────────────────────
  // REASON TYPE
  // ────────────────────────────────────────────────────────────
  describe('getReasonTypesApi', () => {
    it('POSTs to /change/reasontype/search/byqual with default params and notify suppressed', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getReasonTypesApi({})
      expect(api.post).toHaveBeenCalledWith(
        '/change/reasontype/search/byqual',
        {},
        { params: { size: 1000, offset: 0 }, notify: false }
      )
    })

    it('sorts and maps through transformReasonType', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [
          { id: 1, objOrder: 3 },
          { id: 2, objOrder: 1 },
        ],
        totalCount: 2,
      })
      const result = await getReasonTypesApi({})
      expect(transformReasonType).toHaveBeenCalledTimes(2)
      expect(result.items[0].id).toBe(2)
    })
  })

  describe('createReasonTypeApi', () => {
    it('POSTs to /change/reasontype with transformed payload', async () => {
      api.post.mockResolvedValueOnce({ id: 8 })
      const result = await createReasonTypeApi({ name: 'R' })
      expect(transformReasonTypeForServer).toHaveBeenCalledWith({ name: 'R' })
      expect(api.post).toHaveBeenCalledWith(
        '/change/reasontype',
        expect.objectContaining({ _res: true }),
        { message: 'added_successfully' }
      )
      expect(result).toEqual({ id: 8, _re: true })
    })
  })

  describe('removeReasonTypeApi', () => {
    it('DELETEs /change/reasontype/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await removeReasonTypeApi({ id: 13 })
      expect(api.delete).toHaveBeenCalledWith('/change/reasontype/13', {
        message: 'removed_successfully',
      })
    })
  })

  describe('updateReasonTypeApi', () => {
    it('PATCHes /change/reasontype/:id with transformed payload', async () => {
      api.patch.mockResolvedValueOnce({ id: 6 })
      const result = await updateReasonTypeApi({ id: 6, name: 'Z' })
      expect(transformReasonTypeForServer).toHaveBeenCalledWith({ id: 6, name: 'Z' })
      expect(api.patch).toHaveBeenCalledWith(
        '/change/reasontype/6',
        expect.objectContaining({ _res: true }),
        { message: 'updated_successfully' }
      )
      expect(result).toEqual({ id: 6, _re: true })
    })
  })

  // ────────────────────────────────────────────────────────────
  // TARGET ENVIRONMENT
  // ────────────────────────────────────────────────────────────
  describe('getTargetEnvironmentsApi', () => {
    it('POSTs to /change/targetenvironment/search/byqual with defaults', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getTargetEnvironmentsApi({})
      expect(api.post).toHaveBeenCalledWith(
        '/change/targetenvironment/search/byqual',
        {},
        { params: { size: 1000, offset: 0 }, notify: false }
      )
    })

    it('builds id-based qualification when ids array is provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getTargetEnvironmentsApi({ ids: [1, 2, 3] })
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'id',
        'in',
        [1, 2, 3],
        'long',
        'db'
      )
    })

    it('sorts and maps through transformTargetEnvironment', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [
          { id: 2, objOrder: 8 },
          { id: 1, objOrder: 4 },
        ],
        totalCount: 2,
      })
      const result = await getTargetEnvironmentsApi({})
      expect(transformTargetEnvironment).toHaveBeenCalledTimes(2)
      expect(result.items[0].id).toBe(1)
      expect(result.total).toBe(2)
    })
  })

  describe('createTargetEnvironmentApi', () => {
    it('POSTs to /change/targetenvironment with transformed payload', async () => {
      api.post.mockResolvedValueOnce({ id: 22 })
      const result = await createTargetEnvironmentApi({ name: 'Prod' })
      expect(transformTargetEnvironmentForServer).toHaveBeenCalledWith({ name: 'Prod' })
      expect(api.post).toHaveBeenCalledWith(
        '/change/targetenvironment',
        expect.objectContaining({ _ts: true }),
        { message: 'added_successfully' }
      )
      expect(result).toEqual({ id: 22, _t: true })
    })
  })

  describe('removeTargetEnvironmentApi', () => {
    it('DELETEs /change/targetenvironment/:id', async () => {
      api.delete.mockResolvedValueOnce({})
      await removeTargetEnvironmentApi({ id: 30 })
      expect(api.delete).toHaveBeenCalledWith('/change/targetenvironment/30', {
        message: 'removed_successfully',
      })
    })
  })

  describe('updateTargetEnvironmentApi', () => {
    it('PATCHes /change/targetenvironment/:id with transformed payload', async () => {
      api.patch.mockResolvedValueOnce({ id: 31 })
      const result = await updateTargetEnvironmentApi({ id: 31, name: 'Stage' })
      expect(transformTargetEnvironmentForServer).toHaveBeenCalledWith({ id: 31, name: 'Stage' })
      expect(api.patch).toHaveBeenCalledWith(
        '/change/targetenvironment/31',
        expect.objectContaining({ _ts: true }),
        { message: 'updated_successfully' }
      )
      expect(result).toEqual({ id: 31, _t: true })
    })
  })
})
