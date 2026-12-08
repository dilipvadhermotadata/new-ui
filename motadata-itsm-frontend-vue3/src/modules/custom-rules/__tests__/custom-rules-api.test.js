import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: {
    get: vi.fn().mockResolvedValue({}),
    post: vi.fn().mockResolvedValue({}),
    patch: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
}))

// State module exports the additional transforms used by custom-rules-api.js
vi.mock('@state/custom-rules', () => ({
  transformRequiredNoteRules: vi.fn((rule) =>
    rule
      ? {
          id: rule.id,
          parentId: rule.refId,
          items: (rule.propKeysForNotes || []).concat(rule.customfieldForNotes || []),
          ruleInfo: { _note: true },
        }
      : null
  ),
  transformDialogRules: vi.fn((rule) =>
    rule
      ? {
          id: rule.id,
          parentId: rule.refId,
          items: (rule.propKeysForDialog || []).concat(rule.customfieldForDialog || []),
          ruleInfo: { _dialog: true },
        }
      : null
  ),
  transformWorklogRules: vi.fn((rule) =>
    rule ? { id: rule.id, item: rule.managedKey || '' } : null
  ),
}))

import api from '@api'
import {
  transformAssetCustomRules,
  assetCustomRulesApi,
  updateAssetCustomRulesApi,
  closureRulesApi,
  updateClosureRulesApi,
  closureRuleSupportedDataApi,
  updateNoteRulesApi,
  updateDialogRulesApi,
  getServiceCatalogCustomRulesInfoApi,
  getWorklogRuleSupportedDataApi,
  getWorklogRuleApi,
  updateWorklogRulesApi,
} from '../custom-rules-api'
import {
  transformRequiredNoteRules,
  transformDialogRules,
  transformWorklogRules,
} from '@state/custom-rules'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

describe('custom-rules-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ────────────────────────────────────────────────────────────
  // transformAssetCustomRules — exported pure transformer
  // ────────────────────────────────────────────────────────────
  describe('transformAssetCustomRules', () => {
    it('picks the five known asset-rule flags', () => {
      const result = transformAssetCustomRules({
        updateHardwareComponent: true,
        updateSoftwareComponent: false,
        updateUser: true,
        askApprovalForHardwareAsset: false,
        askApprovalForNonITAsset: true,
        extra: 'ignored',
      })
      expect(result).toEqual({
        updateHardwareComponent: true,
        updateSoftwareComponent: false,
        updateUser: true,
        askApprovalForHardwareAsset: false,
        askApprovalForNonITAsset: true,
      })
      expect(result).not.toHaveProperty('extra')
    })
  })

  // ────────────────────────────────────────────────────────────
  // ASSET CUSTOM RULES
  // ────────────────────────────────────────────────────────────
  describe('assetCustomRulesApi', () => {
    it('GETs /asset/customrule and returns the transformed flags', async () => {
      api.get.mockResolvedValueOnce({
        updateHardwareComponent: true,
        updateSoftwareComponent: false,
        updateUser: false,
        askApprovalForHardwareAsset: true,
        askApprovalForNonITAsset: false,
      })
      const result = await assetCustomRulesApi()
      expect(api.get).toHaveBeenCalledWith('/asset/customrule')
      expect(result).toEqual({
        updateHardwareComponent: true,
        updateSoftwareComponent: false,
        updateUser: false,
        askApprovalForHardwareAsset: true,
        askApprovalForNonITAsset: false,
      })
    })
  })

  describe('updateAssetCustomRulesApi', () => {
    it('PATCHes /asset/customrule with the picked five flags and a success message', async () => {
      api.patch.mockResolvedValueOnce({
        updateHardwareComponent: true,
        updateSoftwareComponent: false,
        updateUser: true,
        askApprovalForHardwareAsset: false,
        askApprovalForNonITAsset: true,
      })
      await updateAssetCustomRulesApi({
        updateHardwareComponent: true,
        updateSoftwareComponent: false,
        updateUser: true,
        askApprovalForHardwareAsset: false,
        askApprovalForNonITAsset: true,
        extraField: 'should-not-be-sent',
      })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/customrule',
        {
          updateHardwareComponent: true,
          updateSoftwareComponent: false,
          updateUser: true,
          askApprovalForHardwareAsset: false,
          askApprovalForNonITAsset: true,
        },
        { message: 'updated_successfully' }
      )
    })

    it('passes the response through transformAssetCustomRules', async () => {
      api.patch.mockResolvedValueOnce({
        updateHardwareComponent: true,
        updateSoftwareComponent: true,
        updateUser: true,
        askApprovalForHardwareAsset: true,
        askApprovalForNonITAsset: true,
        extra: 'ignored',
      })
      const result = await updateAssetCustomRulesApi({})
      expect(result).not.toHaveProperty('extra')
      expect(result.updateHardwareComponent).toBe(true)
    })
  })

  // ────────────────────────────────────────────────────────────
  // CLOSURE RULES
  // ────────────────────────────────────────────────────────────
  describe('closureRulesApi', () => {
    it('GETs /:moduleName/closerrule/:status with refId param', async () => {
      api.get.mockResolvedValueOnce({
        id: 1,
        refId: 100,
        mandatoryPropKeys: ['statusId', 'priorityId'],
        customfieldRuleSet: ['12', '13'],
      })
      const result = await closureRulesApi('request', 'resolve', 100)
      expect(api.get).toHaveBeenCalledWith('/request/closerrule/resolve', {
        params: { refId: 100 },
      })
      expect(result).toEqual({
        id: 1,
        parentId: 100,
        items: ['statusId', 'priorityId', '12', '13'],
      })
    })

    it('handles missing arrays gracefully', async () => {
      api.get.mockResolvedValueOnce({ id: 2, refId: null })
      const result = await closureRulesApi('change', 'submitted')
      expect(result).toEqual({ id: 2, parentId: null, items: [] })
    })
  })

  describe('updateClosureRulesApi', () => {
    it('splits items by numeric/non-numeric and PATCHes /:moduleName/closerrule/:id', async () => {
      api.patch.mockResolvedValueOnce({
        id: 5,
        refId: 88,
        mandatoryPropKeys: ['statusId'],
        customfieldRuleSet: ['7'],
      })
      await updateClosureRulesApi('request', {
        id: 5,
        parentId: 88,
        items: ['statusId', 'priorityId', '7', '12'],
      })
      expect(api.patch).toHaveBeenCalledWith(
        '/request/closerrule/5',
        {
          refId: 88,
          mandatoryPropKeys: ['statusId', 'priorityId'],
          customfieldRuleSet: ['7', '12'],
        },
        { message: 'updated_successfully' }
      )
    })

    it('passes response through transformClosureRules', async () => {
      api.patch.mockResolvedValueOnce({
        id: 9,
        refId: 1,
        mandatoryPropKeys: ['statusId'],
        customfieldRuleSet: ['3'],
      })
      const result = await updateClosureRulesApi('change', { id: 9, parentId: 1, items: [] })
      expect(result).toEqual({
        id: 9,
        parentId: 1,
        items: ['statusId', '3'],
      })
    })
  })

  describe('closureRuleSupportedDataApi', () => {
    it('GETs /:moduleName/closerrule/supportedData/:status with refId param', async () => {
      api.get.mockResolvedValueOnce([])
      await closureRuleSupportedDataApi('request', 'resolve', 42)
      expect(api.get).toHaveBeenCalledWith('/request/closerrule/supportedData/resolve', {
        params: { refId: 42 },
      })
    })

    it('groups items by groupName and orders groups by groupOrder', async () => {
      api.get.mockResolvedValueOnce([
        { groupName: 'B', groupOrder: 2, name: 'b1', key: 'b1k', customField: false },
        { groupName: 'A', groupOrder: 1, name: 'a1', key: 'a1k', customField: false },
        { groupName: 'A', groupOrder: 1, name: 'a2', key: 'a2k', customField: true },
      ])
      const result = await closureRuleSupportedDataApi('request', 'resolve', 1)
      // group ordering: A (order 1) before B (order 2)
      expect(Object.keys(result)).toEqual(['A', 'B'])
      expect(result.A).toHaveLength(2)
      expect(result.A[0]).toEqual({
        group: 'A',
        name: 'a1',
        order: 1,
        paramName: 'a1k',
        isCustomField: false,
      })
      expect(result.B[0].paramName).toBe('b1k')
    })

    it('returns an empty object when no data', async () => {
      api.get.mockResolvedValueOnce([])
      const result = await closureRuleSupportedDataApi('request', 'resolve')
      expect(result).toEqual({})
    })
  })

  // ────────────────────────────────────────────────────────────
  // NOTE RULES (uses transformRequiredNoteRules from state)
  // ────────────────────────────────────────────────────────────
  describe('updateNoteRulesApi', () => {
    it('splits items by numeric/non-numeric, builds rulePropInfo, and PATCHes', async () => {
      api.patch.mockResolvedValueOnce({ id: 1, refId: 5 })
      await updateNoteRulesApi('request', {
        id: 1,
        parentId: 5,
        items: ['statusId', '7'],
        ruleInfo: { statusId: [10, 11], categoryId: [99] },
      })
      expect(api.patch).toHaveBeenCalledWith(
        '/request/requirednoterule/1',
        {
          refId: 5,
          customfieldForNotes: ['7'],
          propKeysForNotes: ['statusId'],
          rulePropInfo: [
            // statusId is in items → keeps refIds
            { propKey: 'statusId', refIds: [10, 11] },
            // categoryId NOT in items → refIds emptied
            { propKey: 'categoryId', refIds: [] },
          ],
        },
        { message: 'updated_successfully' }
      )
    })

    it('passes response through transformRequiredNoteRules', async () => {
      api.patch.mockResolvedValueOnce({ id: 2, refId: 9, propKeysForNotes: ['x'] })
      await updateNoteRulesApi('request', { id: 2, parentId: 9, items: [], ruleInfo: {} })
      expect(transformRequiredNoteRules).toHaveBeenCalled()
    })
  })

  describe('updateDialogRulesApi', () => {
    it('splits items, builds rulePropInfo, and PATCHes /:moduleName/showdialogrule/:id', async () => {
      api.patch.mockResolvedValueOnce({ id: 1, refId: 6 })
      await updateDialogRulesApi('change', {
        id: 1,
        parentId: 6,
        items: ['priorityId', '14'],
        ruleInfo: { priorityId: [3], statusId: [9] },
      })
      expect(api.patch).toHaveBeenCalledWith(
        '/change/showdialogrule/1',
        {
          refId: 6,
          customfieldForDialog: ['14'],
          propKeysForDialog: ['priorityId'],
          rulePropInfo: [
            { propKey: 'priorityId', refIds: [3] },
            { propKey: 'statusId', refIds: [] },
          ],
        },
        { message: 'updated_successfully' }
      )
    })

    it('passes response through transformDialogRules', async () => {
      api.patch.mockResolvedValueOnce({ id: 1, refId: 1 })
      await updateDialogRulesApi('change', { id: 1, parentId: 1, items: [], ruleInfo: {} })
      expect(transformDialogRules).toHaveBeenCalled()
    })
  })

  // ────────────────────────────────────────────────────────────
  // SERVICE CATALOG INFO
  // ────────────────────────────────────────────────────────────
  describe('getServiceCatalogCustomRulesInfoApi', () => {
    it('POSTs to /service_catalog/customrule/info with notify suppressed', async () => {
      api.post.mockResolvedValueOnce({})
      await getServiceCatalogCustomRulesInfoApi({ ids: [1, 2] })
      expect(api.post).toHaveBeenCalledWith(
        '/service_catalog/customrule/info',
        { ids: [1, 2] },
        { notify: false }
      )
    })

    it('aggregates noteRules, dialogRules, qualifiedDialogRules, worklogAccessRules, and qualifiedRequiredNoteRules per service-catalog id', async () => {
      api.post.mockResolvedValueOnce({
        101: {
          requiredNoteRuleRest: {
            id: 1,
            propKeysForNotes: ['statusId'],
            customfieldForNotes: ['5'],
          },
          showDialogRuleRest: { id: 2, propKeysForDialog: ['priorityId'] },
          workLogRuleRest: { id: 3, managedKey: 'private' },
        },
      })
      const result = await getServiceCatalogCustomRulesInfoApi({})
      expect(result).toHaveProperty('101')
      expect(result['101'].noteRules).toEqual(['statusId', '5'])
      expect(result['101'].dialogRules).toEqual(['priorityId'])
      expect(result['101'].worklogAccessRules).toBe('private')
      expect(result['101'].qualifiedDialogRules).toEqual({ _dialog: true })
      expect(result['101'].qualifiedRequiredNoteRules).toEqual({ _note: true })
    })

    it('returns an empty object when response is null/empty', async () => {
      api.post.mockResolvedValueOnce(null)
      const result = await getServiceCatalogCustomRulesInfoApi({})
      expect(result).toEqual({})
    })
  })

  // ────────────────────────────────────────────────────────────
  // WORKLOG RULES
  // ────────────────────────────────────────────────────────────
  describe('getWorklogRuleSupportedDataApi', () => {
    it('GETs /:moduleName/closerrule/supportedData/:rule and groups + orders the result', async () => {
      api.get.mockResolvedValueOnce([
        { groupName: 'Z', groupOrder: 5, name: 'z', key: 'zk', customField: false },
        { groupName: 'A', groupOrder: 1, name: 'a', key: 'ak', customField: true },
      ])
      const result = await getWorklogRuleSupportedDataApi('request', 'worklog')
      expect(api.get).toHaveBeenCalledWith('/request/closerrule/supportedData/worklog')
      expect(Object.keys(result)).toEqual(['A', 'Z'])
    })
  })

  describe('getWorklogRuleApi', () => {
    it('GETs /:moduleName/worklogrule with refId param', async () => {
      api.get.mockResolvedValueOnce({ id: 1, managedKey: 'public' })
      const result = await getWorklogRuleApi('change', 77)
      expect(api.get).toHaveBeenCalledWith('/change/worklogrule', { params: { refId: 77 } })
      expect(transformWorklogRules).toHaveBeenCalled()
      expect(result).toEqual({ id: 1, item: 'public' })
    })
  })

  describe('updateWorklogRulesApi', () => {
    it('PATCHes /:moduleName/worklogrule/:id with refId + managedKey', async () => {
      api.patch.mockResolvedValueOnce({ id: 4, managedKey: 'private' })
      await updateWorklogRulesApi('change', { id: 4, parentId: 22, item: 'private' })
      expect(api.patch).toHaveBeenCalledWith(
        '/change/worklogrule/4',
        { refId: 22, managedKey: 'private' },
        { message: 'updated_successfully' }
      )
    })

    it('passes the response through transformWorklogRules', async () => {
      api.patch.mockResolvedValueOnce({ id: 5, managedKey: 'team' })
      const result = await updateWorklogRulesApi('change', { id: 5, parentId: 1, item: 'team' })
      expect(result).toEqual({ id: 5, item: 'team' })
    })
  })
})
