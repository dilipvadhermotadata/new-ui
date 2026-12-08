import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import CrossModuleActionInput from '../cross-module-action-input.vue'

function mount(mv = {}, extraProps = {}) {
  return mountWithPlugins(CrossModuleActionInput, {
    props: { modelValue: mv, ...extraProps },
    global: {
      stubs: {
        FlotoDropdownPicker: {
          name: 'FlotoDropdownPicker',
          template: '<div />',
          props: ['modelValue', 'asInput', 'placeholder', 'options'],
        },
        FlotoItemPicker: {
          name: 'FlotoItemPicker',
          template: '<div />',
          props: [
            'modelValue',
            'multiple',
            'placeholder',
            'module',
            'availableKeywords',
            'moduleName',
            'subModuleName',
            'keywordPlacement',
          ],
        },
        FlotoValueInput: {
          name: 'FlotoValueInput',
          template: '<div />',
          props: [
            'modelValue',
            'inputType',
            'availableKeywords',
            'moduleName',
            'subModuleName',
            'keywordPlacement',
          ],
        },
        FlotoFormItem: {
          name: 'FlotoFormItem',
          template: '<div><slot /></div>',
          props: ['id', 'rules', 'label', 'validationLabel', 'modelValue'],
        },
        MCheckbox: { name: 'MCheckbox', template: '<div />', props: ['checked'] },
      },
    },
  })
}

describe('cross-module-action-input.vue — mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    const w = mount()
    expect(w.exists()).toBe(true)
  })

  it('moduleOptions computed returns 4 modules', () => {
    const w = mount()
    const opts = w.vm.$.setupState.moduleOptions
    expect(opts.map((o) => o.value)).toEqual(['asset', 'ticket', 'change', 'problem'])
  })

  it('actionTypeOptions computed returns create/update/delete/relate', () => {
    const w = mount()
    const opts = w.vm.$.setupState.actionTypeOptions
    expect(opts.map((o) => o.value)).toEqual(['create', 'update', 'delete', 'relate'])
  })

  it('relationTypeOptions computed returns related/parent/child', () => {
    const w = mount()
    const opts = w.vm.$.setupState.relationTypeOptions
    expect(opts.map((o) => o.value)).toEqual(['related', 'parent', 'child'])
  })

  it('notificationOptionsList computed returns email/inApp/sms', () => {
    const w = mount()
    const opts = w.vm.$.setupState.notificationOptionsList
    expect(opts.map((o) => o.value)).toEqual(['email', 'inApp', 'sms'])
  })

  it('showFieldMappings is true when actionType is create', () => {
    const w = mount({ actionType: 'create' })
    expect(w.vm.$.setupState.showFieldMappings).toBe(true)
  })

  it('showFieldMappings is true when actionType is update', () => {
    const w = mount({ actionType: 'update' })
    expect(w.vm.$.setupState.showFieldMappings).toBe(true)
  })

  it('showFieldMappings is false when actionType is delete', () => {
    const w = mount({ actionType: 'delete' })
    expect(w.vm.$.setupState.showFieldMappings).toBe(false)
  })

  it('showRelationType is true when actionType is relate', () => {
    const w = mount({ actionType: 'relate' })
    expect(w.vm.$.setupState.showRelationType).toBe(true)
  })

  it('showRelationType is false when actionType is create', () => {
    const w = mount({ actionType: 'create' })
    expect(w.vm.$.setupState.showRelationType).toBe(false)
  })

  it('formData reactive deep watch emits update:modelValue on mutation', async () => {
    const w = mount({})
    const state = w.vm.$.setupState
    state.formData.targetModule = 'asset'
    await nextTick()
    await flushPromises()
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('emitted payload is a plain spread of formData', async () => {
    const w = mount({})
    const state = w.vm.$.setupState
    state.formData.targetModule = 'change'
    await nextTick()
    await flushPromises()
    const emitted = w.emitted('update:modelValue')
    expect(emitted.at(-1)[0].targetModule).toBe('change')
  })

  it('props.modelValue watch updates formData via Object.assign', async () => {
    const w = mount({ targetModule: null })
    await w.setProps({ modelValue: { targetModule: 'problem' } })
    await flushPromises()
    expect(w.vm.$.setupState.formData.targetModule).toBe('problem')
  })

  it('handleModuleChange resets actionType, targetItemIds, fieldMappings, relationType', () => {
    const w = mount({
      targetModule: 'asset',
      actionType: 'create',
      targetItemIds: [1],
      fieldMappings: { a: 'b' },
      relationType: 'related',
    })
    const state = w.vm.$.setupState
    state.handleModuleChange()
    expect(state.formData.actionType).toBeNull()
    expect(state.formData.targetItemIds).toEqual([])
    expect(state.formData.fieldMappings).toEqual({})
    expect(state.formData.relationType).toBeNull()
  })

  it('handleActionTypeChange resets targetItemIds, fieldMappings, relationType', () => {
    const w = mount({
      actionType: 'relate',
      targetItemIds: [5, 6],
      fieldMappings: { x: 'y' },
      relationType: 'parent',
    })
    const state = w.vm.$.setupState
    state.handleActionTypeChange()
    expect(state.formData.targetItemIds).toEqual([])
    expect(state.formData.fieldMappings).toEqual({})
    expect(state.formData.relationType).toBeNull()
  })

  it('mounts with showLabels=true', () => {
    const w = mount({}, { showLabels: true })
    expect(w.exists()).toBe(true)
  })

  it('mounts with fully populated modelValue', () => {
    const w = mount({
      targetModule: 'ticket',
      actionType: 'relate',
      targetItemIds: [1, 2],
      fieldMappings: {},
      relationType: 'child',
      notificationOptions: ['email', 'inApp'],
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with all notification options', () => {
    const w = mount({ notificationOptions: ['email', 'inApp', 'sms'] })
    expect(w.vm.$.setupState.formData.notificationOptions).toEqual(['email', 'inApp', 'sms'])
  })

  it('formData.notificationOptions mutation triggers emit', async () => {
    const w = mount({})
    const state = w.vm.$.setupState
    state.formData.notificationOptions = ['sms']
    await nextTick()
    await flushPromises()
    const emitted = w.emitted('update:modelValue')
    expect(emitted.at(-1)[0].notificationOptions).toEqual(['sms'])
  })

  it('formData initialises with default notificationOptions email', () => {
    const w = mount({})
    expect(w.vm.$.setupState.formData.notificationOptions).toEqual(['email'])
  })

  it('mounts with all optional props', () => {
    const w = mount(
      {},
      {
        showLabels: true,
        availableKeywords: [{ keyword: '$.req' }],
        moduleName: 'request',
        subModuleName: 'sub',
        keywordPlacement: 'top',
      }
    )
    expect(w.exists()).toBe(true)
  })

  it('handleModuleChange triggers emit via deep watch', async () => {
    const w = mount({ targetModule: 'asset', actionType: 'create' })
    const state = w.vm.$.setupState
    state.handleModuleChange()
    await nextTick()
    await flushPromises()
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })
})
