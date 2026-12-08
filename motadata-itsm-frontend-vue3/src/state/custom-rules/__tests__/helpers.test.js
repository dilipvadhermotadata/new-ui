import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@constants', () => ({
  default: {
    CMDB: 'cmdb',
    CI: 'ci',
    PURCHASE: 'purchase',
    ASSET: 'asset',
  },
}))

vi.mock('../api.js', () => ({
  requiredNoteRulesApi: vi.fn().mockResolvedValue({ items: [], ruleInfo: {} }),
  dialogRulesApi: vi.fn().mockResolvedValue({ items: [], ruleInfo: {} }),
  worklogRulesApi: vi.fn().mockResolvedValue({ item: '' }),
  assetCustomRulesApi: vi.fn().mockResolvedValue({}),
}))

import { useCustomRulesComputed, useCustomRulesMethods } from '../helpers.js'
import { useCustomRulesStore } from '../customRulesStore.js'

describe('Custom Rules Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    const pinia = createPinia()
    setActivePinia(pinia)
  })

  describe('useCustomRulesComputed', () => {
    it('fields ref is reactive to store changes', () => {
      const store = useCustomRulesStore()
      const { fields } = useCustomRulesComputed()
      expect(fields.value).toEqual({})
      store.$patch({ fields: { request: ['status'] } })
      expect(fields.value).toEqual({ request: ['status'] })
    })

    it('qualifiedFields ref is reactive to store changes', () => {
      const store = useCustomRulesStore()
      const { qualifiedFields } = useCustomRulesComputed()
      expect(qualifiedFields.value).toEqual({})
      store.$patch({ qualifiedFields: { request: { status: [1] } } })
      expect(qualifiedFields.value).toEqual({ request: { status: [1] } })
    })

    it('dialogFields ref is reactive', () => {
      const store = useCustomRulesStore()
      const { dialogFields } = useCustomRulesComputed()
      expect(dialogFields.value).toEqual({})
      store.$patch({ dialogFields: { problem: ['assignee'] } })
      expect(dialogFields.value).toEqual({ problem: ['assignee'] })
    })

    it('worklogAccess ref is reactive', () => {
      const store = useCustomRulesStore()
      const { worklogAccess } = useCustomRulesComputed()
      expect(worklogAccess.value).toEqual({})
      store.$patch({ worklogAccess: { request: 'all' } })
      expect(worklogAccess.value).toEqual({ request: 'all' })
    })

    it('assetManualUpdateRules ref is reactive', () => {
      const store = useCustomRulesStore()
      const { assetManualUpdateRules } = useCustomRulesComputed()
      expect(assetManualUpdateRules.value).toEqual({})
      store.$patch({ assetManualUpdateRules: { askApprovalForHardwareAsset: true } })
      expect(assetManualUpdateRules.value).toEqual({ askApprovalForHardwareAsset: true })
    })

    it('asset_hardwareAskForApproval ref is reactive', () => {
      const store = useCustomRulesStore()
      const { asset_hardwareAskForApproval } = useCustomRulesComputed()
      expect(asset_hardwareAskForApproval.value).toBeUndefined()
      store.$patch({ assetManualUpdateRules: { askApprovalForHardwareAsset: true } })
      expect(asset_hardwareAskForApproval.value).toBe(true)
    })

    it('asset_non_itAskForApproval ref is reactive', () => {
      const store = useCustomRulesStore()
      const { asset_non_itAskForApproval } = useCustomRulesComputed()
      store.$patch({ assetManualUpdateRules: { askApprovalForNonITAsset: false } })
      expect(asset_non_itAskForApproval.value).toBe(false)
    })

    it('exposes getter functions directly', () => {
      const computed = useCustomRulesComputed()
      expect(typeof computed.getFields).toBe('function')
      expect(typeof computed.getQualifiedFields).toBe('function')
      expect(typeof computed.fieldRequiresNote).toBe('function')
      expect(typeof computed.getDialogFields).toBe('function')
      expect(typeof computed.getQualifiedDialogFields).toBe('function')
      expect(typeof computed.fieldDialog).toBe('function')
      expect(typeof computed.getWorklogAccess).toBe('function')
    })

    it('getFields returns correct data via store getter', () => {
      const store = useCustomRulesStore()
      store.$patch({ fields: { request: ['status', 'priority'] } })
      const { getFields } = useCustomRulesComputed()
      expect(getFields('request')).toEqual(['status', 'priority'])
    })

    it('fieldRequiresNote returns true when field is present', () => {
      const store = useCustomRulesStore()
      store.$patch({ fields: { request: ['status'] } })
      const { fieldRequiresNote } = useCustomRulesComputed()
      expect(fieldRequiresNote('request', 'status')).toBe(true)
    })
  })

  describe('useCustomRulesMethods', () => {
    it('exposes fetchCustomRules function', () => {
      const methods = useCustomRulesMethods()
      expect(typeof methods.fetchCustomRules).toBe('function')
    })

    it('exposes fetchDialogRules function', () => {
      const methods = useCustomRulesMethods()
      expect(typeof methods.fetchDialogRules).toBe('function')
    })

    it('exposes destroyCustomRules function', () => {
      const methods = useCustomRulesMethods()
      expect(typeof methods.destroyCustomRules).toBe('function')
    })

    it('destroyCustomRules clears all store state', () => {
      const store = useCustomRulesStore()
      store.$patch({
        fields: { request: ['status'] },
        dialogFields: { request: ['assignee'] },
        worklogAccess: { request: 'all' },
      })
      const { destroyCustomRules } = useCustomRulesMethods()
      destroyCustomRules()
      expect(store.fields).toEqual({})
      expect(store.dialogFields).toEqual({})
      expect(store.worklogAccess).toEqual({})
    })

    it('fetchCustomRules calls requiredNoteRulesApi, dialogRulesApi, worklogRulesApi', async () => {
      const { requiredNoteRulesApi, dialogRulesApi, worklogRulesApi } = await import('../api.js')
      const { fetchCustomRules } = useCustomRulesMethods()
      await fetchCustomRules('request')
      expect(requiredNoteRulesApi).toHaveBeenCalledWith('request', {})
      expect(dialogRulesApi).toHaveBeenCalledWith('request', {})
      expect(worklogRulesApi).toHaveBeenCalledWith('request', {})
    })
  })
})
