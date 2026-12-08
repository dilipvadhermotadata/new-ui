import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@constants', () => ({
  default: {
    CMDB: 'cmdb',
    CI: 'ci',
    PURCHASE: 'purchase',
    ASSET: 'asset',
    KNOWLEDGE: 'knowledge',
  },
}))

const mockRequiredNoteRulesApi = vi.fn().mockResolvedValue({ items: [], ruleInfo: {} })
const mockDialogRulesApi = vi.fn().mockResolvedValue({ items: [], ruleInfo: {} })
const mockWorklogRulesApi = vi.fn().mockResolvedValue({ item: '' })
const mockAssetCustomRulesApi = vi.fn().mockResolvedValue({})

vi.mock('../api.js', () => ({
  requiredNoteRulesApi: (...args) => mockRequiredNoteRulesApi(...args),
  dialogRulesApi: (...args) => mockDialogRulesApi(...args),
  worklogRulesApi: (...args) => mockWorklogRulesApi(...args),
  assetCustomRulesApi: (...args) => mockAssetCustomRulesApi(...args),
}))

import { useCustomRulesStore } from '../customRulesStore.js'

describe('useCustomRulesStore', () => {
  let store

  beforeEach(() => {
    vi.clearAllMocks()
    mockRequiredNoteRulesApi.mockResolvedValue({ items: [], ruleInfo: {} })
    mockDialogRulesApi.mockResolvedValue({ items: [], ruleInfo: {} })
    mockWorklogRulesApi.mockResolvedValue({ item: '' })
    mockAssetCustomRulesApi.mockResolvedValue({})
    const pinia = createPinia()
    setActivePinia(pinia)
    store = useCustomRulesStore()
  })

  describe('initial state', () => {
    it('has empty fields object', () => {
      expect(store.fields).toEqual({})
    })

    it('has empty qualifiedFields object', () => {
      expect(store.qualifiedFields).toEqual({})
    })

    it('has empty dialogFields object', () => {
      expect(store.dialogFields).toEqual({})
    })

    it('has empty qualifiedDialogFields object', () => {
      expect(store.qualifiedDialogFields).toEqual({})
    })

    it('has empty worklogAccess object', () => {
      expect(store.worklogAccess).toEqual({})
    })

    it('has empty assetManualUpdateRules object', () => {
      expect(store.assetManualUpdateRules).toEqual({})
    })
  })

  describe('getters', () => {
    it('getFields returns empty array for unknown module', () => {
      expect(store.getFields('request')).toEqual([])
    })

    it('getFields returns stored fields for a module', () => {
      store.$patch({ fields: { request: ['status', 'priority'] } })
      expect(store.getFields('request')).toEqual(['status', 'priority'])
    })

    it('getQualifiedFields returns empty object for unknown module', () => {
      expect(store.getQualifiedFields('request')).toEqual({})
    })

    it('getQualifiedFields returns stored qualified fields', () => {
      store.$patch({ qualifiedFields: { request: { status: [1, 2] } } })
      expect(store.getQualifiedFields('request')).toEqual({ status: [1, 2] })
    })

    it('fieldRequiresNote returns false when field not in list', () => {
      expect(store.fieldRequiresNote('request', 'status')).toBe(false)
    })

    it('fieldRequiresNote returns true when field is in list', () => {
      store.$patch({ fields: { request: ['status'] } })
      expect(store.fieldRequiresNote('request', 'status')).toBe(true)
    })

    it('getDialogFields returns empty array for unknown module', () => {
      expect(store.getDialogFields('request')).toEqual([])
    })

    it('getDialogFields returns stored dialog fields', () => {
      store.$patch({ dialogFields: { problem: ['assignee'] } })
      expect(store.getDialogFields('problem')).toEqual(['assignee'])
    })

    it('fieldDialog returns false when field not in list', () => {
      expect(store.fieldDialog('request', 'assignee')).toBe(false)
    })

    it('fieldDialog returns true when field is in list', () => {
      store.$patch({ dialogFields: { request: ['assignee'] } })
      expect(store.fieldDialog('request', 'assignee')).toBe(true)
    })

    it('getWorklogAccess returns empty string for unknown module', () => {
      expect(store.getWorklogAccess('request')).toBe('')
    })

    it('getWorklogAccess returns stored access level', () => {
      store.$patch({ worklogAccess: { request: 'all' } })
      expect(store.getWorklogAccess('request')).toBe('all')
    })

    it('asset_hardwareAskForApproval returns undefined when not set', () => {
      expect(store.asset_hardwareAskForApproval).toBeUndefined()
    })

    it('asset_hardwareAskForApproval returns value when set', () => {
      store.$patch({ assetManualUpdateRules: { askApprovalForHardwareAsset: true } })
      expect(store.asset_hardwareAskForApproval).toBe(true)
    })

    it('asset_non_itAskForApproval returns value when set', () => {
      store.$patch({ assetManualUpdateRules: { askApprovalForNonITAsset: false } })
      expect(store.asset_non_itAskForApproval).toBe(false)
    })
  })

  describe('fetch action - non-asset module', () => {
    it('fetches all three APIs in parallel for request module', async () => {
      mockRequiredNoteRulesApi.mockResolvedValueOnce({ items: ['1', '2'], ruleInfo: { status: [1] } })
      mockDialogRulesApi.mockResolvedValueOnce({ items: ['3'], ruleInfo: {} })
      mockWorklogRulesApi.mockResolvedValueOnce({ item: 'all' })

      await store.fetch('request')

      expect(mockRequiredNoteRulesApi).toHaveBeenCalledWith('request', {})
      expect(mockDialogRulesApi).toHaveBeenCalledWith('request', {})
      expect(mockWorklogRulesApi).toHaveBeenCalledWith('request', {})
    })

    it('stores fields as strings', async () => {
      mockRequiredNoteRulesApi.mockResolvedValueOnce({ items: [1, 2], ruleInfo: {} })
      mockDialogRulesApi.mockResolvedValueOnce({ items: [], ruleInfo: {} })
      mockWorklogRulesApi.mockResolvedValueOnce({ item: '' })

      await store.fetch('request')

      expect(store.fields['request']).toEqual(['1', '2'])
    })

    it('stores qualifiedFields from noteData.ruleInfo', async () => {
      mockRequiredNoteRulesApi.mockResolvedValueOnce({ items: [], ruleInfo: { status: [1, 2] } })
      mockDialogRulesApi.mockResolvedValueOnce({ items: [], ruleInfo: {} })
      mockWorklogRulesApi.mockResolvedValueOnce({ item: '' })

      await store.fetch('request')

      expect(store.qualifiedFields['request']).toEqual({ status: [1, 2] })
    })

    it('stores dialogFields as strings', async () => {
      mockRequiredNoteRulesApi.mockResolvedValueOnce({ items: [], ruleInfo: {} })
      mockDialogRulesApi.mockResolvedValueOnce({ items: [5, 6], ruleInfo: {} })
      mockWorklogRulesApi.mockResolvedValueOnce({ item: '' })

      await store.fetch('request')

      expect(store.dialogFields['request']).toEqual(['5', '6'])
    })

    it('stores worklogAccess item', async () => {
      mockRequiredNoteRulesApi.mockResolvedValueOnce({ items: [], ruleInfo: {} })
      mockDialogRulesApi.mockResolvedValueOnce({ items: [], ruleInfo: {} })
      mockWorklogRulesApi.mockResolvedValueOnce({ item: 'restricted' })

      await store.fetch('request')

      expect(store.worklogAccess['request']).toBe('restricted')
    })

    it('skips worklog API for purchase module', async () => {
      mockRequiredNoteRulesApi.mockResolvedValueOnce({ items: [], ruleInfo: {} })
      mockDialogRulesApi.mockResolvedValueOnce({ items: [], ruleInfo: {} })

      await store.fetch('purchase')

      expect(mockWorklogRulesApi).not.toHaveBeenCalled()
    })

    it('returns early for knowledge module without calling any APIs', async () => {
      await store.fetch('knowledge')

      expect(mockRequiredNoteRulesApi).not.toHaveBeenCalled()
      expect(mockDialogRulesApi).not.toHaveBeenCalled()
      expect(mockWorklogRulesApi).not.toHaveBeenCalled()
      expect(mockAssetCustomRulesApi).not.toHaveBeenCalled()
    })
  })

  describe('fetch action - skip guard', () => {
    it('skips fetch when fields already exist for module and force is not set', async () => {
      store.$patch({ fields: { request: ['status'] } })
      await store.fetch('request')
      expect(mockRequiredNoteRulesApi).not.toHaveBeenCalled()
    })

    it('refetches when force is true even if data exists', async () => {
      store.$patch({ fields: { request: ['status'] } })
      mockRequiredNoteRulesApi.mockResolvedValueOnce({ items: ['priority'], ruleInfo: {} })
      mockDialogRulesApi.mockResolvedValueOnce({ items: [], ruleInfo: {} })
      mockWorklogRulesApi.mockResolvedValueOnce({ item: '' })
      await store.fetch('request', { force: true })
      expect(mockRequiredNoteRulesApi).toHaveBeenCalled()
      expect(store.fields['request']).toEqual(['priority'])
    })
  })

  describe('fetchDialog action - skip guard', () => {
    it('skips fetchDialog when dialogFields already exist for module and force is not set', async () => {
      store.$patch({ dialogFields: { problem: ['assignee'] } })
      await store.fetchDialog('problem')
      expect(mockDialogRulesApi).not.toHaveBeenCalled()
    })

    it('refetches dialog when force is true even if data exists', async () => {
      store.$patch({ dialogFields: { problem: ['assignee'] } })
      mockDialogRulesApi.mockResolvedValueOnce({ items: ['status'], ruleInfo: { status: [1] } })
      await store.fetchDialog('problem', { force: true })
      expect(mockDialogRulesApi).toHaveBeenCalled()
      expect(store.dialogFields['problem']).toEqual(['status'])
    })
  })

  describe('fetch action - asset module', () => {
    it('calls assetCustomRulesApi for asset module', async () => {
      mockAssetCustomRulesApi.mockResolvedValueOnce({ askApprovalForHardwareAsset: true })
      await store.fetch('asset')
      expect(mockAssetCustomRulesApi).toHaveBeenCalled()
      expect(mockRequiredNoteRulesApi).not.toHaveBeenCalled()
    })

    it('stores asset custom rules in assetManualUpdateRules', async () => {
      mockAssetCustomRulesApi.mockResolvedValueOnce({ askApprovalForHardwareAsset: true })
      await store.fetch('asset')
      expect(store.assetManualUpdateRules.askApprovalForHardwareAsset).toBe(true)
    })
  })

  describe('fetchDialog action', () => {
    it('calls dialogRulesApi and updates dialogFields', async () => {
      mockDialogRulesApi.mockResolvedValueOnce({ items: ['field1'], ruleInfo: { status: [2] } })
      await store.fetchDialog('problem')
      expect(mockDialogRulesApi).toHaveBeenCalledWith('problem', {})
      expect(store.dialogFields['problem']).toEqual(['field1'])
      expect(store.qualifiedDialogFields['problem']).toEqual({ status: [2] })
    })
  })

  describe('destroy action', () => {
    it('resets all state to initial values', () => {
      store.$patch({
        fields: { request: ['status'] },
        qualifiedFields: { request: { status: [1] } },
        dialogFields: { request: ['assignee'] },
        qualifiedDialogFields: { request: {} },
        worklogAccess: { request: 'all' },
        assetManualUpdateRules: { askApprovalForHardwareAsset: true },
      })

      store.destroy()

      expect(store.fields).toEqual({})
      expect(store.qualifiedFields).toEqual({})
      expect(store.dialogFields).toEqual({})
      expect(store.qualifiedDialogFields).toEqual({})
      expect(store.worklogAccess).toEqual({})
      expect(store.assetManualUpdateRules).toEqual({})
    })
  })
})
