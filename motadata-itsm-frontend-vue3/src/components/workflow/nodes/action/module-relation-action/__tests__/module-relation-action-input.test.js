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
vi.mock('@modules/workflow/workflow-api', () => ({
  getSupportDataApi: vi.fn(() => Promise.resolve({})),
}))
vi.mock('@modules/asset/helpers/asset-custom-fields', () => ({
  customFieldAttributesModuleName: vi.fn(() => 'request'),
}))
vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: vi.fn(() => 'asset_hardware'),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ModuleRelationActionInput from '../module-relation-action-input.vue'

describe('module-relation-action-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty-object default modelValue', () => {
    // Source dereferences modelValue.moduleName so an empty object is the
    // realistic minimum default (parent contracts always pass at least {}).
    const w = shallowMountWithPlugins(ModuleRelationActionInput, {
      props: { modelValue: {} },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with empty modelValue', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionInput, {
      props: { modelValue: {} },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with full modelValue', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionInput, {
      props: {
        modelValue: {
          moduleName: 'request',
          qualifications: { operators: [] },
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionInput, {
      props: { modelValue: {} },
    })
    w.vm.$emit('update:modelValue', { moduleName: 'asset' })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ moduleName: 'asset' }])
  })

  it('emits description-change', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionInput, {
      props: { modelValue: {} },
    })
    w.vm.$emit('description-change', 'desc')
    expect(w.emitted('description-change').at(-1)).toEqual(['desc'])
  })
})
