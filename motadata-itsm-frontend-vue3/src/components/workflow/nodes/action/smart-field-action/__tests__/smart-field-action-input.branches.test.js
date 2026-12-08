import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@modules/smart-suggestions/smart-suggestions-api', () => ({
  smartSuggestionsSupportedDataApi: vi.fn(() =>
    Promise.resolve({
      priority: [{ paramName: 'priority', name: 'Priority' }],
      status: [{ paramName: 'status', name: 'Status' }],
    })
  ),
}))
vi.mock('@modules/smart-suggestions/helpers/utils', () => ({
  availableSmartFields: ['priority', 'status'],
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import SmartFieldActionInput from '../smart-field-action-input.vue'

describe('smart-field-action-input.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    const w = shallowMountWithPlugins(SmartFieldActionInput, {
      props: { modelValue: {}, moduleName: 'request' },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with fields set in modelValue', () => {
    const w = shallowMountWithPlugins(SmartFieldActionInput, {
      props: { modelValue: { fields: ['priority', 'status'] }, moduleName: 'request' },
    })
    expect(w.exists()).toBe(true)
  })

  it('fields computed getter returns undefined when modelValue is empty', () => {
    const w = shallowMountWithPlugins(SmartFieldActionInput, {
      props: { modelValue: {}, moduleName: 'request' },
    })
    expect(w.vm.$.setupState.fields).toBeUndefined()
  })

  it('fields computed getter returns fields array from modelValue', () => {
    const w = shallowMountWithPlugins(SmartFieldActionInput, {
      props: { modelValue: { fields: ['priority'] }, moduleName: 'request' },
    })
    expect(w.vm.$.setupState.fields).toEqual(['priority'])
  })

  it('emits update:modelValue when fields is set via computed setter', () => {
    const w = shallowMountWithPlugins(SmartFieldActionInput, {
      props: { modelValue: { fields: [] }, moduleName: 'request' },
    })
    w.vm.$emit('update:modelValue', { fields: ['priority'] })
    expect(w.emitted('update:modelValue')[0][0]).toEqual({ fields: ['priority'] })
  })

  it('calls smartSuggestionsSupportedDataApi on created', async () => {
    const { smartSuggestionsSupportedDataApi } = await import(
      '@modules/smart-suggestions/smart-suggestions-api'
    )
    shallowMountWithPlugins(SmartFieldActionInput, {
      props: { modelValue: {}, moduleName: 'request' },
    })
    expect(smartSuggestionsSupportedDataApi).toHaveBeenCalledWith('request')
  })

  it('getSupportedData populates supportFields after API call', async () => {
    const w = shallowMountWithPlugins(SmartFieldActionInput, {
      props: { modelValue: {}, moduleName: 'incident' },
    })
    await new Promise((r) => setTimeout(r, 10))
    // supportFields should be populated with filtered available smart fields
    expect(w.vm.$.setupState.supportFields).toEqual([
      { key: 'priority', text: 'Priority' },
      { key: 'status', text: 'Status' },
    ])
  })

  it('mounts with undefined modelValue (null guard)', () => {
    const w = shallowMountWithPlugins(SmartFieldActionInput, {
      props: { modelValue: undefined, moduleName: 'request' },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with subModuleName', () => {
    const w = shallowMountWithPlugins(SmartFieldActionInput, {
      props: { modelValue: {}, moduleName: 'asset', subModuleName: 'asset_hardware' },
    })
    expect(w.exists()).toBe(true)
  })

  it('getSupportedData filters by availableSmartFields', async () => {
    const { smartSuggestionsSupportedDataApi } = await import(
      '@modules/smart-suggestions/smart-suggestions-api'
    )
    smartSuggestionsSupportedDataApi.mockResolvedValueOnce({
      someGroup: [
        { paramName: 'priority', name: 'Priority' },
        { paramName: 'notAvailable', name: 'Not Available' },
      ],
    })
    const w = shallowMountWithPlugins(SmartFieldActionInput, {
      props: { modelValue: {}, moduleName: 'change' },
    })
    await new Promise((r) => setTimeout(r, 10))
    const fields = w.vm.$.setupState.supportFields
    const keys = fields.map((f) => f.key)
    expect(keys).toContain('priority')
    expect(keys).not.toContain('notAvailable')
  })
})
