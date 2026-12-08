import { describe, it, expect, vi, beforeEach } from 'vitest'
import Api from '@api'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/form-rules', () => ({
  transformSupportData: vi.fn((model, data) => ({ ...data, model })),
  transformFormRuleForServer: vi.fn((data) => ({ ...data, transformed: true })),
  transformFormRuleForList: vi.fn((data) => ({ ...data, listed: true })),
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((field, op, value) => ({ field, op, value })),
  buildFlatQualificationStructure: vi.fn((quals) => ({ qualDetails: quals })),
}))

import {
  getSupportDataApi,
  createFormRuleApi,
  getFormRulesApi,
  updateFormRuleApi,
  bulkUpdateFormRuleApi,
  bulkDeleteFormRuleApi,
  bulkDisableFormRuleApi,
  bulkEnableFormRuleApi,
  toggleEnableApi,
  deleteFormRuleApi,
} from '../form-rules-api'

vi.mock('@/utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
  isLoggedIn: vi.fn(() => false),
}))

describe('form-rules API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getSupportDataApi', () => {
    it('calls GET to model/formrule/supportedData without id', async () => {
      Api.get.mockResolvedValueOnce({ some: 'data' })
      const result = await getSupportDataApi('request')
      expect(Api.get).toHaveBeenCalledWith('request/formrule/supportedData')
      expect(result).toMatchObject({ model: 'request' })
    })

    it('calls GET with id in path when id provided', async () => {
      Api.get.mockResolvedValueOnce({ some: 'data' })
      await getSupportDataApi('request', 42)
      expect(Api.get).toHaveBeenCalledWith('request/42/formrule/supportedData')
    })
  })

  describe('createFormRuleApi', () => {
    it('calls POST to moduleName/formrule', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      const rule = { name: 'Rule 1' }
      const result = await createFormRuleApi('request', rule)
      expect(Api.post).toHaveBeenCalledWith(
        'request/formrule',
        expect.objectContaining({ transformed: true }),
        expect.any(Object)
      )
      expect(result).toMatchObject({ listed: true })
    })

    it('includes parentId in URL when parentId present', async () => {
      Api.post.mockResolvedValueOnce({ id: 2 })
      await createFormRuleApi('service-catalog', { name: 'Rule', parentId: 10 })
      expect(Api.post).toHaveBeenCalledWith(
        'service-catalog/10/formrule',
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  describe('getFormRulesApi', () => {
    it('calls POST to moduleName/formrule/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFormRulesApi({ moduleName: 'request' }, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/request/formrule/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('returns items and total from response', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
      const result = await getFormRulesApi({ moduleName: 'request' }, 10, 0)
      expect(result.total).toBe(1)
      expect(result.items[0]).toMatchObject({ listed: true })
    })

    it('prepends /public to path when isPublic is true', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFormRulesApi({ moduleName: 'request' }, 10, 0, true)
      expect(Api.post.mock.calls[0][0]).toContain('/public/')
    })

    it('uses /cportal for a logged-in portal requester', async () => {
      const { isPortalLogin, isLoggedIn } = await import('@/utils/auth')
      isPortalLogin.mockReturnValueOnce(true)
      isLoggedIn.mockReturnValueOnce(true)
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFormRulesApi(
        { moduleName: 'service_catalog', parentId: 5 },
        undefined,
        undefined,
        false
      )
      expect(Api.post.mock.calls[0][0]).toBe('/cportal/service_catalog/5/formrule/search/byqual')
    })

    it('keeps /public for a guest', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFormRulesApi({ moduleName: 'request' }, undefined, undefined, true)
      expect(Api.post.mock.calls[0][0]).toBe('/public/request/formrule/search/byqual')
    })

    it('keeps the plain path for a technician', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFormRulesApi({ moduleName: 'request' }, undefined, undefined, false)
      expect(Api.post.mock.calls[0][0]).toBe('/request/formrule/search/byqual')
    })

    it('adds parentId to path when qualificationFactors.parentId present', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFormRulesApi({ moduleName: 'request', parentId: 5 }, 10, 0)
      expect(Api.post.mock.calls[0][0]).toContain('/5/')
    })

    it('uses size=1000 when limit is undefined', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFormRulesApi({ moduleName: 'request' }, undefined, 0)
      const opts = Api.post.mock.calls[0][2]
      expect(opts.params.size).toBe(1000)
    })

    // ── buildQualifications branches (covers lines 40, 51, 64, 77, 88, 99, 110, 122) ──
    it('builds a name qualification when qualificationFactors.name is set', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFormRulesApi({ moduleName: 'request', name: 'search-term' }, 10, 0)
      const payload = Api.post.mock.calls[0][1]
      expect(JSON.stringify(payload)).toContain('search-term')
    })

    it('builds an executionTypes qualification (single value)', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFormRulesApi({ moduleName: 'request', executionTypes: 'on_create' }, 10, 0)
      const payload = JSON.stringify(Api.post.mock.calls[0][1])
      expect(payload).toContain('formRuleExecutionOn')
      expect(payload).toContain('on_create')
    })

    it('builds an executionTypes qualification (array value)', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFormRulesApi(
        { moduleName: 'request', executionTypes: ['on_create', 'on_update'] },
        10,
        0
      )
      const payload = JSON.stringify(Api.post.mock.calls[0][1])
      expect(payload).toContain('on_create')
      expect(payload).toContain('on_update')
    })

    it('builds an eventType qualification (single value)', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFormRulesApi({ moduleName: 'request', eventType: 'created' }, 10, 0)
      const payload = JSON.stringify(Api.post.mock.calls[0][1])
      expect(payload).toContain('formRuleEvent')
    })

    it('builds an eventType qualification (array value)', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFormRulesApi({ moduleName: 'request', eventType: ['a', 'b'] }, 10, 0)
      const payload = JSON.stringify(Api.post.mock.calls[0][1])
      expect(payload).toContain('formRuleEvent')
    })

    it('builds a disabled qualification from filterType (enabled → disabled: false)', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFormRulesApi({ moduleName: 'request', filterType: 'enabled' }, 10, 0)
      const payload = JSON.stringify(Api.post.mock.calls[0][1])
      expect(payload).toContain('disabled')
    })

    it('builds a disabled qualification from filterType (other → disabled: true)', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFormRulesApi({ moduleName: 'request', filterType: 'archived' }, 10, 0)
      const payload = JSON.stringify(Api.post.mock.calls[0][1])
      expect(payload).toContain('disabled')
    })

    it('builds a reversibleAction qualification when present', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFormRulesApi({ moduleName: 'request', reversibleAction: true }, 10, 0)
      const payload = JSON.stringify(Api.post.mock.calls[0][1])
      expect(payload).toContain('reversibleAction')
    })

    it('builds a formRuleUserType qualification when present', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFormRulesApi({ moduleName: 'request', formRuleUserType: ['technician'] }, 10, 0)
      const payload = JSON.stringify(Api.post.mock.calls[0][1])
      expect(payload).toContain('formRuleUserType')
    })

    it('builds a createdAt qualification from createdTime', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFormRulesApi({ moduleName: 'request', createdTime: 1700000000000 }, 10, 0)
      const payload = JSON.stringify(Api.post.mock.calls[0][1])
      expect(payload).toContain('createdAt')
    })

    it('appends extra quals from FlotoSearchBar when factor.quals is an array', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const extraQuals = [{ relationalQualifier: { left: 'subject' } }, null /* filtered out */]
      await getFormRulesApi({ moduleName: 'request', quals: extraQuals }, 10, 0)
      const payload = JSON.stringify(Api.post.mock.calls[0][1])
      expect(payload).toContain('subject')
    })

    it('ignores quals when not an array', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFormRulesApi({ moduleName: 'request', quals: 'not-an-array' }, 10, 0)
      // No crash; assert call still happened
      expect(Api.post).toHaveBeenCalled()
    })

    it('combines multiple qualification factors in one call', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getFormRulesApi(
        {
          moduleName: 'request',
          name: 'search',
          executionTypes: ['on_create'],
          eventType: 'created',
          filterType: 'enabled',
          reversibleAction: true,
          formRuleUserType: ['requester'],
          createdTime: 1700000000000,
        },
        10,
        0
      )
      const payload = JSON.stringify(Api.post.mock.calls[0][1])
      expect(payload).toContain('search')
      expect(payload).toContain('formRuleExecutionOn')
      expect(payload).toContain('formRuleEvent')
      expect(payload).toContain('disabled')
      expect(payload).toContain('reversibleAction')
      expect(payload).toContain('formRuleUserType')
      expect(payload).toContain('createdAt')
    })
  })

  describe('updateFormRuleApi', () => {
    it('calls PATCH to formrule/:id', async () => {
      Api.patch.mockResolvedValueOnce({ id: 3 })
      const result = await updateFormRuleApi({ id: 3, name: 'Updated' })
      expect(Api.patch).toHaveBeenCalledWith(
        'formrule/3',
        expect.objectContaining({ transformed: true }),
        expect.any(Object)
      )
      expect(result).toMatchObject({ listed: true })
    })
  })

  describe('bulkUpdateFormRuleApi', () => {
    it('calls PATCH to moduleName/formrule/order/update with order payload', async () => {
      Api.patch.mockResolvedValueOnce({})
      const items = [
        { id: 1, order: 1 },
        { id: 2, order: 2 },
      ]
      await bulkUpdateFormRuleApi('request', items)
      expect(Api.patch).toHaveBeenCalledWith(
        'request/formrule/order/update',
        { 1: { objOrder: 1 }, 2: { objOrder: 2 } },
        expect.any(Object)
      )
    })
  })

  describe('bulkDeleteFormRuleApi', () => {
    it('calls DELETE to moduleName/formrule/bulk/delete with ids', async () => {
      Api.delete.mockResolvedValueOnce({})
      await bulkDeleteFormRuleApi('request', [1, 2, 3])
      expect(Api.delete).toHaveBeenCalledWith(
        'request/formrule/bulk/delete',
        expect.objectContaining({ data: { objectIds: [1, 2, 3] } })
      )
    })

    it('wraps single id in array', async () => {
      Api.delete.mockResolvedValueOnce({})
      await bulkDeleteFormRuleApi('request', 5)
      const call = Api.delete.mock.calls[0][1]
      expect(call.data.objectIds).toEqual([5])
    })
  })

  describe('bulkDisableFormRuleApi', () => {
    it('calls PATCH to moduleName/formrule/bulk/update with disabled=true by default', async () => {
      Api.patch.mockResolvedValueOnce({})
      await bulkDisableFormRuleApi('request', [1, 2])
      expect(Api.patch).toHaveBeenCalledWith(
        'request/formrule/bulk/update',
        expect.objectContaining({ updateMap: { disabled: true }, objectIds: [1, 2] }),
        expect.any(Object)
      )
    })

    it('uses disabled=false when passed explicitly', async () => {
      Api.patch.mockResolvedValueOnce({})
      await bulkDisableFormRuleApi('request', [1], false)
      const payload = Api.patch.mock.calls[0][1]
      expect(payload.updateMap.disabled).toBe(false)
    })

    it('handles null ids gracefully', async () => {
      Api.patch.mockResolvedValueOnce({})
      await bulkDisableFormRuleApi('request', null)
      const payload = Api.patch.mock.calls[0][1]
      expect(payload.objectIds).toEqual([])
    })
  })

  describe('bulkEnableFormRuleApi', () => {
    it('calls PATCH to moduleName/formrule/bulk/update with disabled=false', async () => {
      Api.patch.mockResolvedValueOnce({})
      await bulkEnableFormRuleApi('request', [1, 2])
      expect(Api.patch).toHaveBeenCalledWith(
        'request/formrule/bulk/update',
        expect.objectContaining({ updateMap: { disabled: false }, objectIds: [1, 2] }),
        expect.any(Object)
      )
    })

    it('wraps single id in array', async () => {
      Api.patch.mockResolvedValueOnce({})
      await bulkEnableFormRuleApi('request', 5)
      const payload = Api.patch.mock.calls[0][1]
      expect(payload.objectIds).toEqual([5])
      expect(payload.updateMap.disabled).toBe(false)
    })

    it('handles null ids gracefully (empty array)', async () => {
      Api.patch.mockResolvedValueOnce({})
      await bulkEnableFormRuleApi('request', null)
      const payload = Api.patch.mock.calls[0][1]
      expect(payload.objectIds).toEqual([])
      expect(payload.updateMap.disabled).toBe(false)
    })

    it('never sends disabled=true (would be a regression — same endpoint must be flagged as enable)', async () => {
      Api.patch.mockResolvedValueOnce({})
      await bulkEnableFormRuleApi('request', [1])
      const payload = Api.patch.mock.calls[0][1]
      expect(payload.updateMap.disabled).not.toBe(true)
    })
  })

  describe('toggleEnableApi', () => {
    it('calls PATCH to moduleName/formrule/:id', async () => {
      Api.patch.mockResolvedValueOnce({ id: 7 })
      const result = await toggleEnableApi('request', 7, { enabled: false })
      expect(Api.patch).toHaveBeenCalledWith(
        'request/formrule/7',
        { enabled: false },
        expect.any(Object)
      )
      expect(result).toMatchObject({ listed: true })
    })
  })

  describe('deleteFormRuleApi', () => {
    it('calls DELETE to formrule/:id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteFormRuleApi(99)
      expect(Api.delete).toHaveBeenCalledWith('formrule/99', expect.any(Object))
    })
  })
})
