import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
  },
}))

vi.mock('@constants', () => ({
  default: {
    CMDB: 'cmdb',
    CI: 'ci',
    PURCHASE: 'purchase',
    ASSET: 'asset',
  },
}))

vi.mock('@modules/custom-rules/custom-rules-api', () => ({
  transformAssetCustomRules: vi.fn((data) => data),
}))

import api from '@api'
import { transformAssetCustomRules } from '@modules/custom-rules/custom-rules-api'

describe('custom-rules/api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.get.mockResolvedValue({})
  })

  describe('transformRequiredNoteRules', () => {
    it('transforms a rule with rulePropInfo into ruleInfo map', async () => {
      const { transformRequiredNoteRules } = await import('../api.js')
      const rule = {
        id: 1,
        refId: 10,
        rulePropInfo: [
          { propKey: 'status', refIds: [1, 2] },
          { propKey: 'priority', refIds: [3] },
        ],
        propKeysForNotes: ['field1'],
        customfieldForNotes: ['cf_1'],
      }
      const result = transformRequiredNoteRules(rule)
      expect(result.id).toBe(1)
      expect(result.parentId).toBe(10)
      expect(result.items).toEqual(['field1', 'cf_1'])
      expect(result.ruleInfo).toEqual({ status: [1, 2], priority: [3] })
    })

    it('handles missing rulePropInfo gracefully', async () => {
      const { transformRequiredNoteRules } = await import('../api.js')
      const rule = { id: 2, refId: 20, propKeysForNotes: [], customfieldForNotes: [] }
      const result = transformRequiredNoteRules(rule)
      expect(result.ruleInfo).toEqual({})
      expect(result.items).toEqual([])
    })

    it('handles missing propKeysForNotes and customfieldForNotes', async () => {
      const { transformRequiredNoteRules } = await import('../api.js')
      const rule = { id: 3, refId: 30 }
      const result = transformRequiredNoteRules(rule)
      expect(result.items).toEqual([])
    })
  })

  describe('transformDialogRules', () => {
    it('transforms a dialog rule with rulePropInfo', async () => {
      const { transformDialogRules } = await import('../api.js')
      const rule = {
        id: 1,
        refId: 10,
        rulePropInfo: [{ propKey: 'status', refIds: [1] }],
        propKeysForDialog: ['field2'],
        customfieldForDialog: [],
      }
      const result = transformDialogRules(rule)
      expect(result.id).toBe(1)
      expect(result.parentId).toBe(10)
      expect(result.items).toEqual(['field2'])
      expect(result.ruleInfo).toEqual({ status: [1] })
    })

    it('handles missing fields gracefully', async () => {
      const { transformDialogRules } = await import('../api.js')
      const rule = { id: 4, refId: 40 }
      const result = transformDialogRules(rule)
      expect(result.items).toEqual([])
      expect(result.ruleInfo).toEqual({})
    })
  })

  describe('transformWorklogRules', () => {
    it('transforms worklog rule correctly', async () => {
      const { transformWorklogRules } = await import('../api.js')
      const rule = { id: 1, managedKey: 'all' }
      const result = transformWorklogRules(rule)
      expect(result.id).toBe(1)
      expect(result.item).toBe('all')
    })

    it('defaults item to empty string when managedKey is missing', async () => {
      const { transformWorklogRules } = await import('../api.js')
      const rule = { id: 2 }
      const result = transformWorklogRules(rule)
      expect(result.item).toBe('')
    })
  })

  describe('requiredNoteRulesApi', () => {
    it('calls correct endpoint for request module', async () => {
      api.get.mockResolvedValueOnce({ id: 1, rulePropInfo: [], propKeysForNotes: [] })
      const { requiredNoteRulesApi } = await import('../api.js')
      await requiredNoteRulesApi('request', null, 5)
      expect(api.get).toHaveBeenCalledWith(
        '/request/requirednoterule',
        expect.objectContaining({ params: { refId: 5 } })
      )
    })

    it('resolves CMDB to CI module', async () => {
      api.get.mockResolvedValueOnce({ id: 1, rulePropInfo: [], propKeysForNotes: [] })
      const { requiredNoteRulesApi } = await import('../api.js')
      await requiredNoteRulesApi('cmdb', null, 1)
      expect(api.get).toHaveBeenCalledWith('/ci/requirednoterule', expect.any(Object))
    })
  })

  describe('dialogRulesApi', () => {
    it('calls correct endpoint for problem module', async () => {
      api.get.mockResolvedValueOnce({ id: 1, rulePropInfo: [], propKeysForDialog: [] })
      const { dialogRulesApi } = await import('../api.js')
      await dialogRulesApi('problem', null, 3)
      expect(api.get).toHaveBeenCalledWith(
        '/problem/showdialogrule',
        expect.objectContaining({ params: { refId: 3 } })
      )
    })

    it('resolves CMDB to CI module', async () => {
      api.get.mockResolvedValueOnce({ id: 1, rulePropInfo: [], propKeysForDialog: [] })
      const { dialogRulesApi } = await import('../api.js')
      await dialogRulesApi('cmdb', null, 1)
      expect(api.get).toHaveBeenCalledWith('/ci/showdialogrule', expect.any(Object))
    })
  })

  describe('worklogRulesApi', () => {
    it('calls correct endpoint for change module', async () => {
      api.get.mockResolvedValueOnce({ id: 1, managedKey: 'all' })
      const { worklogRulesApi } = await import('../api.js')
      await worklogRulesApi('change')
      expect(api.get).toHaveBeenCalledWith('/change/worklogrule')
    })

    it('resolves CMDB to CI module', async () => {
      api.get.mockResolvedValueOnce({ id: 1, managedKey: 'all' })
      const { worklogRulesApi } = await import('../api.js')
      await worklogRulesApi('cmdb')
      expect(api.get).toHaveBeenCalledWith('/ci/worklogrule')
    })
  })

  describe('ticket rules on the support portal', () => {
    it.each(['request', 'change', 'release', 'project'])(
      'calls /cportal/%s/requirednoterule',
      async (model) => {
        const { isPortalLogin } = await import('@utils/auth')
        isPortalLogin.mockReturnValueOnce(true)
        api.get.mockResolvedValueOnce({ id: 1, rulePropInfo: [], propKeysForNotes: [] })
        const { requiredNoteRulesApi } = await import('../api.js')
        await requiredNoteRulesApi(model, null, 4)
        expect(api.get).toHaveBeenCalledWith(
          `/cportal/${model}/requirednoterule`,
          expect.objectContaining({ params: { refId: 4 } })
        )
      }
    )

    it.each(['request', 'change', 'release', 'project'])(
      'calls /cportal/showdialogrule/%s',
      async (model) => {
        const { isPortalLogin } = await import('@utils/auth')
        isPortalLogin.mockReturnValueOnce(true)
        api.get.mockResolvedValueOnce({ id: 1, rulePropInfo: [], propKeysForDialog: [] })
        const { dialogRulesApi } = await import('../api.js')
        await dialogRulesApi(model, null, 4)
        expect(api.get).toHaveBeenCalledWith(
          `/cportal/showdialogrule/${model}`,
          expect.objectContaining({ params: { refId: 4 } })
        )
      }
    )

    it.each(['request', 'change', 'release', 'project'])(
      'calls /cportal/worklogrule/%s',
      async (model) => {
        const { isPortalLogin } = await import('@utils/auth')
        isPortalLogin.mockReturnValueOnce(true)
        api.get.mockResolvedValueOnce({ id: 1, managedKey: 'all' })
        const { worklogRulesApi } = await import('../api.js')
        await worklogRulesApi(model)
        expect(api.get).toHaveBeenCalledWith(`/cportal/worklogrule/${model}`)
      }
    )
  })

  describe('assetCustomRulesApi', () => {
    it('calls /asset/customrule endpoint', async () => {
      api.get.mockResolvedValueOnce({ askApprovalForHardwareAsset: true })
      const { assetCustomRulesApi } = await import('../api.js')
      await assetCustomRulesApi()
      expect(api.get).toHaveBeenCalledWith('/asset/customrule')
    })

    it('calls /cportal/asset/customrule on the support portal', async () => {
      const { isPortalLogin } = await import('@utils/auth')
      isPortalLogin.mockReturnValueOnce(true)
      api.get.mockResolvedValueOnce({})
      const { assetCustomRulesApi } = await import('../api.js')
      await assetCustomRulesApi()
      expect(api.get).toHaveBeenCalledWith('/cportal/asset/customrule')
    })

    it('transforms response with transformAssetCustomRules', async () => {
      const rawData = { askApprovalForHardwareAsset: false }
      api.get.mockResolvedValueOnce(rawData)
      transformAssetCustomRules.mockReturnValueOnce({
        askApprovalForHardwareAsset: false,
        transformed: true,
      })
      const { assetCustomRulesApi } = await import('../api.js')
      const result = await assetCustomRulesApi()
      expect(transformAssetCustomRules).toHaveBeenCalledWith(rawData)
      expect(result.transformed).toBe(true)
    })
  })
})
