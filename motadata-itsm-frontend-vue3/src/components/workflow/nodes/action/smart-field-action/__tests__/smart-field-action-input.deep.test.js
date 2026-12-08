import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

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
      category: [{ paramName: 'category', name: 'Category' }],
    })
  ),
}))
vi.mock('@modules/smart-suggestions/helpers/utils', () => ({
  availableSmartFields: ['priority', 'status'],
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import SmartFieldActionInput from '../smart-field-action-input.vue'

describe('smart-field-action-input.vue deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- fields computed getter ---
  it('fields getter returns modelValue.fields', () => {
    const w = shallowMountWithPlugins(SmartFieldActionInput, {
      props: { modelValue: { fields: ['priority', 'status'] }, moduleName: 'request' },
    })
    expect(w.vm.$.setupState.fields).toEqual(['priority', 'status'])
  })

  it('fields getter returns undefined when fields not in modelValue', () => {
    const w = shallowMountWithPlugins(SmartFieldActionInput, {
      props: { modelValue: {}, moduleName: 'request' },
    })
    expect(w.vm.$.setupState.fields).toBeUndefined()
  })

  it('fields getter returns undefined when modelValue is undefined', () => {
    const w = shallowMountWithPlugins(SmartFieldActionInput, {
      props: { modelValue: undefined, moduleName: 'request' },
    })
    expect(w.vm.$.setupState.fields).toBeUndefined()
  })

  // --- fields computed setter ---
  it('fields setter emits update:modelValue with new fields', () => {
    const w = shallowMountWithPlugins(SmartFieldActionInput, {
      props: { modelValue: { fields: [] }, moduleName: 'request' },
    })
    w.vm.$.setupState.fields = ['priority']
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].fields).toEqual(['priority'])
  })

  it('fields setter merges with existing modelValue', () => {
    const w = shallowMountWithPlugins(SmartFieldActionInput, {
      props: { modelValue: { fields: ['status'], extra: 'data' }, moduleName: 'request' },
    })
    w.vm.$.setupState.fields = ['priority', 'status']
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0].extra).toBe('data')
  })

  it('fields setter with undefined modelValue emits with empty base', () => {
    const w = shallowMountWithPlugins(SmartFieldActionInput, {
      props: { modelValue: undefined, moduleName: 'request' },
    })
    w.vm.$.setupState.fields = ['priority']
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0].fields).toEqual(['priority'])
  })

  // --- getSupportedData (called on created) ---
  it('getSupportedData calls smartSuggestionsSupportedDataApi on created', async () => {
    const { smartSuggestionsSupportedDataApi } = await import(
      '@modules/smart-suggestions/smart-suggestions-api'
    )
    shallowMountWithPlugins(SmartFieldActionInput, {
      props: { modelValue: {}, moduleName: 'request' },
    })
    expect(smartSuggestionsSupportedDataApi).toHaveBeenCalledWith('request')
  })

  it('getSupportedData populates supportFields filtered by availableSmartFields', async () => {
    const w = shallowMountWithPlugins(SmartFieldActionInput, {
      props: { modelValue: {}, moduleName: 'incident' },
    })
    await new Promise((r) => setTimeout(r, 20))
    await nextTick()
    const fields = w.vm.$.setupState.supportFields
    // Only priority and status are in availableSmartFields, category is filtered out
    expect(fields.map((f) => f.key)).toContain('priority')
    expect(fields.map((f) => f.key)).toContain('status')
    expect(fields.map((f) => f.key)).not.toContain('category')
  })

  it('getSupportedData maps keys to text correctly', async () => {
    const w = shallowMountWithPlugins(SmartFieldActionInput, {
      props: { modelValue: {}, moduleName: 'request' },
    })
    await new Promise((r) => setTimeout(r, 20))
    await nextTick()
    const fields = w.vm.$.setupState.supportFields
    const priorityField = fields.find((f) => f.key === 'priority')
    expect(priorityField).toBeTruthy()
    expect(priorityField.text).toBe('Priority')
  })

  it('getSupportedData handles empty API response', async () => {
    const { smartSuggestionsSupportedDataApi } = await import(
      '@modules/smart-suggestions/smart-suggestions-api'
    )
    smartSuggestionsSupportedDataApi.mockResolvedValueOnce({})
    const w = shallowMountWithPlugins(SmartFieldActionInput, {
      props: { modelValue: {}, moduleName: 'request' },
    })
    await new Promise((r) => setTimeout(r, 20))
    await nextTick()
    expect(w.vm.$.setupState.supportFields).toEqual([])
  })

  it('getSupportedData with different moduleName calls API correctly', async () => {
    const { smartSuggestionsSupportedDataApi } = await import(
      '@modules/smart-suggestions/smart-suggestions-api'
    )
    smartSuggestionsSupportedDataApi.mockResolvedValueOnce({})
    shallowMountWithPlugins(SmartFieldActionInput, {
      props: { modelValue: {}, moduleName: 'change' },
    })
    expect(smartSuggestionsSupportedDataApi).toHaveBeenCalledWith('change')
  })

  it('mounts with subModuleName prop', () => {
    const w = shallowMountWithPlugins(SmartFieldActionInput, {
      props: { modelValue: {}, moduleName: 'asset', subModuleName: 'asset_hardware' },
    })
    expect(w.exists()).toBe(true)
  })
})
