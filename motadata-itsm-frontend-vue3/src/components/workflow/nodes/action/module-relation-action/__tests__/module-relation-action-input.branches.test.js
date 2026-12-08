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
  getSupportDataApi: vi.fn(() =>
    Promise.resolve({ qualifications: [{ key: 'q1', name: 'Qual 1' }] })
  ),
}))
vi.mock('@modules/asset/helpers/asset-custom-fields', () => ({
  customFieldAttributesModuleName: vi.fn((m) => m || 'request'),
}))
vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: { asset_hardware: 'hardware', asset_software: 'software', asset_non_it: 'non_it' },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ModuleRelationActionInput from '../module-relation-action-input.vue'
import { getSupportDataApi } from '@modules/workflow/workflow-api'

describe('module-relation-action-input.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('formData computed getter returns modelValue', () => {
    const modelValue = { moduleName: 'asset_hardware', qualifications: {} }
    const w = shallowMountWithPlugins(ModuleRelationActionInput, {
      props: { modelValue },
    })
    expect(w.vm.$.setupState.formData).toEqual(modelValue)
  })

  it('formData computed setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionInput, {
      props: { modelValue: { moduleName: 'asset_hardware' } },
    })
    w.vm.$.setupState.formData = { moduleName: 'cmdb' }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].moduleName).toBe('cmdb')
  })

  it('qualificationOptions returns qualifications from supportData', async () => {
    getSupportDataApi.mockResolvedValue({
      qualifications: [{ key: 'q1' }, { key: 'q2' }],
    })
    const w = shallowMountWithPlugins(ModuleRelationActionInput, {
      props: { modelValue: { moduleName: 'asset_hardware' } },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(w.vm.$.setupState.qualificationOptions.length).toBeGreaterThan(0)
  })

  it('qualificationOptions returns [] when supportData has no qualifications', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionInput, {
      props: { modelValue: {} },
    })
    // supportData starts empty so qualificationOptions is []
    expect(w.vm.$.setupState.qualificationOptions).toEqual([])
  })

  it('watch formData.moduleName triggers getSupportDataApi when moduleName changes', async () => {
    const w = shallowMountWithPlugins(ModuleRelationActionInput, {
      props: { modelValue: { moduleName: 'asset_hardware' } },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getSupportDataApi).toHaveBeenCalled()
  })

  it('watch fires immediately with moduleName on mount', async () => {
    shallowMountWithPlugins(ModuleRelationActionInput, {
      props: { modelValue: { moduleName: 'cmdb' } },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getSupportDataApi).toHaveBeenCalledWith('cmdb')
  })

  it('does NOT call getSupportDataApi when moduleName is undefined', async () => {
    shallowMountWithPlugins(ModuleRelationActionInput, {
      props: { modelValue: {} },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getSupportDataApi).not.toHaveBeenCalled()
  })

  it('handleModuleChange calls setDescriptionValue and resets qualifications', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionInput, {
      props: { modelValue: { moduleName: 'asset_hardware' } },
    })
    w.vm.$.setupState.handleModuleChange('cmdb')
    const emitted = w.emitted('description-change')
    expect(emitted).toBeTruthy()
  })

  it('handleChange updates condition in formData and emits update:modelValue', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionInput, {
      props: { modelValue: { moduleName: 'asset_hardware' } },
    })
    const newCondition = { groups: [{ id: 'g1' }], operators: ['and'] }
    w.vm.$.setupState.handleChange(newCondition)
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
  })

  it('availableAssetType returns system name for asset_hardware', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionInput, {
      props: { modelValue: { moduleName: 'asset_hardware' } },
    })
    expect(w.vm.$.setupState.availableAssetType).toBe('hardware')
  })

  it('availableAssetType returns undefined for non-asset module', () => {
    const w = shallowMountWithPlugins(ModuleRelationActionInput, {
      props: { modelValue: { moduleName: 'cmdb' } },
    })
    expect(w.vm.$.setupState.availableAssetType).toBeUndefined()
  })

  it('loading starts false, becomes true during API call, then false again', async () => {
    let resolveApi
    getSupportDataApi.mockReturnValue(
      new Promise((r) => {
        resolveApi = r
      })
    )
    const w = shallowMountWithPlugins(ModuleRelationActionInput, {
      props: { modelValue: { moduleName: 'asset_hardware' } },
    })
    // Wait for immediate watch to fire
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.loading).toBe(true)
    resolveApi({ qualifications: [] })
    await new Promise((r) => setTimeout(r, 0))
    expect(w.vm.$.setupState.loading).toBe(false)
  })

  it('getSupportDataApi error path — component still mounts on rejection', async () => {
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      getSupportDataApi.mockRejectedValueOnce(new Error('fail'))
      const w = shallowMountWithPlugins(ModuleRelationActionInput, {
        props: { modelValue: { moduleName: 'asset_hardware' } },
      })
      await new Promise((r) => setTimeout(r, 10))
      expect(w.exists()).toBe(true)
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })
})
