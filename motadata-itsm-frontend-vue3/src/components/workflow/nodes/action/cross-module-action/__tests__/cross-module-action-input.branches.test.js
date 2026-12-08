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

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CrossModuleActionInput from '../cross-module-action-input.vue'

describe('cross-module-action-input.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    const w = shallowMountWithPlugins(CrossModuleActionInput, {
      props: { modelValue: {} },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with targetModule set', () => {
    const w = shallowMountWithPlugins(CrossModuleActionInput, {
      props: { modelValue: { targetModule: 'asset' } },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with actionType=create (showFieldMappings=true)', () => {
    const w = shallowMountWithPlugins(CrossModuleActionInput, {
      props: { modelValue: { targetModule: 'ticket', actionType: 'create' } },
    })
    expect(w.vm.$.setupState.showFieldMappings).toBe(true)
  })

  it('mounts with actionType=update (showFieldMappings=true)', () => {
    const w = shallowMountWithPlugins(CrossModuleActionInput, {
      props: { modelValue: { targetModule: 'ticket', actionType: 'update' } },
    })
    expect(w.vm.$.setupState.showFieldMappings).toBe(true)
  })

  it('mounts with actionType=delete (showFieldMappings=false)', () => {
    const w = shallowMountWithPlugins(CrossModuleActionInput, {
      props: { modelValue: { targetModule: 'ticket', actionType: 'delete' } },
    })
    expect(w.vm.$.setupState.showFieldMappings).toBe(false)
  })

  it('mounts with actionType=relate (showRelationType=true)', () => {
    const w = shallowMountWithPlugins(CrossModuleActionInput, {
      props: { modelValue: { targetModule: 'ticket', actionType: 'relate' } },
    })
    expect(w.vm.$.setupState.showRelationType).toBe(true)
  })

  it('showRelationType is false for non-relate actionType', () => {
    const w = shallowMountWithPlugins(CrossModuleActionInput, {
      props: { modelValue: { actionType: 'create' } },
    })
    expect(w.vm.$.setupState.showRelationType).toBe(false)
  })

  it('moduleOptions returns 4 modules', () => {
    const w = shallowMountWithPlugins(CrossModuleActionInput, {
      props: { modelValue: {} },
    })
    expect(w.vm.$.setupState.moduleOptions).toHaveLength(4)
  })

  it('actionTypeOptions returns 4 types', () => {
    const w = shallowMountWithPlugins(CrossModuleActionInput, {
      props: { modelValue: {} },
    })
    expect(w.vm.$.setupState.actionTypeOptions).toHaveLength(4)
  })

  it('relationTypeOptions returns 3 types', () => {
    const w = shallowMountWithPlugins(CrossModuleActionInput, {
      props: { modelValue: {} },
    })
    expect(w.vm.$.setupState.relationTypeOptions).toHaveLength(3)
  })

  it('notificationOptionsList returns 3 options', () => {
    const w = shallowMountWithPlugins(CrossModuleActionInput, {
      props: { modelValue: {} },
    })
    expect(w.vm.$.setupState.notificationOptionsList).toHaveLength(3)
  })

  it('handleModuleChange resets actionType, targetItemIds, fieldMappings, relationType', () => {
    const w = shallowMountWithPlugins(CrossModuleActionInput, {
      props: {
        modelValue: {
          targetModule: 'asset',
          actionType: 'create',
          targetItemIds: [1, 2],
          fieldMappings: { a: 'b' },
          relationType: 'related',
        },
      },
    })
    const fn = w.vm.$.setupState.handleModuleChange
    expect(() => fn()).not.toThrow()
    expect(w.vm.$.setupState.formData.actionType).toBeNull()
    expect(w.vm.$.setupState.formData.targetItemIds).toEqual([])
  })

  it('handleActionTypeChange resets targetItemIds, fieldMappings, relationType', () => {
    const w = shallowMountWithPlugins(CrossModuleActionInput, {
      props: {
        modelValue: {
          actionType: 'relate',
          targetItemIds: [1],
          fieldMappings: { x: 'y' },
          relationType: 'parent',
        },
      },
    })
    const fn = w.vm.$.setupState.handleActionTypeChange
    expect(() => fn()).not.toThrow()
    expect(w.vm.$.setupState.formData.targetItemIds).toEqual([])
    expect(w.vm.$.setupState.formData.relationType).toBeNull()
  })

  it('emits update:modelValue when formData watch fires', async () => {
    const w = shallowMountWithPlugins(CrossModuleActionInput, {
      props: { modelValue: {} },
    })
    w.vm.$.setupState.formData.targetModule = 'change'
    await w.vm.$nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('watch on props.modelValue updates formData via Object.assign', async () => {
    const w = shallowMountWithPlugins(CrossModuleActionInput, {
      props: { modelValue: { targetModule: null } },
    })
    await w.setProps({ modelValue: { targetModule: 'problem' } })
    expect(w.vm.$.setupState.formData.targetModule).toBe('problem')
  })

  it('mounts with showLabels=true', () => {
    const w = shallowMountWithPlugins(CrossModuleActionInput, {
      props: { modelValue: {}, showLabels: true },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with all notification options pre-set', () => {
    const w = shallowMountWithPlugins(CrossModuleActionInput, {
      props: {
        modelValue: { notificationOptions: ['email', 'inApp', 'sms'] },
      },
    })
    expect(w.exists()).toBe(true)
  })
})
