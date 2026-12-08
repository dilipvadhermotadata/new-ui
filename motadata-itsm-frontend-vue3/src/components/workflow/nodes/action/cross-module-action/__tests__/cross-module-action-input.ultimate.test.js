import { describe, it, expect, vi, beforeEach, nextTick } from 'vitest'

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

function mount(modelValue = {}) {
  return shallowMountWithPlugins(CrossModuleActionInput, {
    props: { modelValue },
  })
}

describe('cross-module-action-input.vue — ultimate coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    expect(mount().exists()).toBe(true)
  })

  it('mounts with full modelValue', () => {
    const w = mount({
      targetModule: 'asset',
      actionType: 'create',
      targetItemIds: [1, 2],
      fieldMappings: { a: 'b' },
      relationType: 'related',
      notificationOptions: ['email', 'sms'],
    })
    expect(w.exists()).toBe(true)
  })

  it('moduleOptions returns 4 options', () => {
    const w = mount()
    const opts = w.vm.$.setupState.moduleOptions
    expect(opts).toHaveLength(4)
    expect(opts.map((o) => o.value)).toEqual(['asset', 'ticket', 'change', 'problem'])
  })

  it('actionTypeOptions returns 4 options', () => {
    const w = mount()
    const opts = w.vm.$.setupState.actionTypeOptions
    expect(opts).toHaveLength(4)
    expect(opts.map((o) => o.value)).toEqual(['create', 'update', 'delete', 'relate'])
  })

  it('relationTypeOptions returns 3 options', () => {
    const w = mount()
    const opts = w.vm.$.setupState.relationTypeOptions
    expect(opts).toHaveLength(3)
    expect(opts.map((o) => o.value)).toEqual(['related', 'parent', 'child'])
  })

  it('notificationOptionsList returns 3 options', () => {
    const w = mount()
    const opts = w.vm.$.setupState.notificationOptionsList
    expect(opts).toHaveLength(3)
    expect(opts.map((o) => o.value)).toEqual(['email', 'inApp', 'sms'])
  })

  it('showFieldMappings is true when actionType=create', () => {
    const w = mount({ actionType: 'create' })
    expect(w.vm.$.setupState.showFieldMappings).toBe(true)
  })

  it('showFieldMappings is true when actionType=update', () => {
    const w = mount({ actionType: 'update' })
    expect(w.vm.$.setupState.showFieldMappings).toBe(true)
  })

  it('showFieldMappings is false when actionType=delete', () => {
    const w = mount({ actionType: 'delete' })
    expect(w.vm.$.setupState.showFieldMappings).toBe(false)
  })

  it('showRelationType is true when actionType=relate', () => {
    const w = mount({ actionType: 'relate' })
    expect(w.vm.$.setupState.showRelationType).toBe(true)
  })

  it('showRelationType is false for other actionTypes', () => {
    const w = mount({ actionType: 'create' })
    expect(w.vm.$.setupState.showRelationType).toBe(false)
  })

  it('handleModuleChange resets actionType targetItemIds fieldMappings relationType', () => {
    const w = mount({
      targetModule: 'asset',
      actionType: 'create',
      targetItemIds: [1],
      fieldMappings: { x: 'y' },
      relationType: 'parent',
    })
    const state = w.vm.$.setupState
    state.handleModuleChange()
    expect(state.formData.actionType).toBeNull()
    expect(state.formData.targetItemIds).toEqual([])
    expect(state.formData.fieldMappings).toEqual({})
    expect(state.formData.relationType).toBeNull()
  })

  it('handleActionTypeChange resets targetItemIds fieldMappings relationType', () => {
    const w = mount({
      actionType: 'relate',
      targetItemIds: [1],
      fieldMappings: { x: 'y' },
      relationType: 'parent',
    })
    const state = w.vm.$.setupState
    state.handleActionTypeChange()
    expect(state.formData.targetItemIds).toEqual([])
    expect(state.formData.fieldMappings).toEqual({})
    expect(state.formData.relationType).toBeNull()
  })

  it('formData initializes with defaults from modelValue', () => {
    const w = mount({ targetModule: 'problem', relationType: 'child' })
    expect(w.vm.$.setupState.formData.targetModule).toBe('problem')
    expect(w.vm.$.setupState.formData.relationType).toBe('child')
  })

  it('availableFields is empty', () => {
    expect(mount().vm.$.setupState.availableFields).toEqual([])
  })
})
