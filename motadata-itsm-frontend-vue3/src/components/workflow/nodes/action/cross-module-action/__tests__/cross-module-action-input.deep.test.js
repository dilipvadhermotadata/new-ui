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

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CrossModuleActionInput from '../cross-module-action-input.vue'

function mount(modelValue = {}, extraProps = {}) {
  return shallowMountWithPlugins(CrossModuleActionInput, {
    props: { modelValue, ...extraProps },
  })
}

describe('cross-module-action-input.vue — deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── mounting ──────────────────────────────────────────────────────────────
  it('mounts with empty modelValue', () => {
    expect(mount().exists()).toBe(true)
  })

  it('mounts with full modelValue', () => {
    const w = mount({
      targetModule: 'ticket',
      actionType: 'create',
      targetItemIds: [1],
      fieldMappings: { f1: 'v1' },
      relationType: 'related',
      notificationOptions: ['email', 'sms'],
    })
    expect(w.exists()).toBe(true)
  })

  // ── formData initialisation ───────────────────────────────────────────────
  it('initialises formData with defaults', () => {
    const w = mount({})
    const { formData } = w.vm.$.setupState
    expect(formData.targetModule).toBeNull()
    expect(formData.notificationOptions).toEqual(['email'])
  })

  it('initialises formData from modelValue', () => {
    const w = mount({ targetModule: 'asset', actionType: 'update' })
    const { formData } = w.vm.$.setupState
    expect(formData.targetModule).toBe('asset')
    expect(formData.actionType).toBe('update')
  })

  // ── computed moduleOptions ────────────────────────────────────────────────
  it('moduleOptions returns 4 module options', () => {
    const w = mount()
    const opts = w.vm.$.setupState.moduleOptions
    expect(opts).toHaveLength(4)
    expect(opts.map((o) => o.value)).toEqual(['asset', 'ticket', 'change', 'problem'])
  })

  // ── computed actionTypeOptions ────────────────────────────────────────────
  it('actionTypeOptions returns 4 options', () => {
    const w = mount()
    const opts = w.vm.$.setupState.actionTypeOptions
    expect(opts).toHaveLength(4)
    expect(opts.map((o) => o.value)).toEqual(['create', 'update', 'delete', 'relate'])
  })

  // ── computed relationTypeOptions ──────────────────────────────────────────
  it('relationTypeOptions returns 3 options', () => {
    const w = mount()
    const opts = w.vm.$.setupState.relationTypeOptions
    expect(opts).toHaveLength(3)
    expect(opts.map((o) => o.value)).toEqual(['related', 'parent', 'child'])
  })

  // ── computed notificationOptionsList ─────────────────────────────────────
  it('notificationOptionsList returns 3 options', () => {
    const w = mount()
    const opts = w.vm.$.setupState.notificationOptionsList
    expect(opts).toHaveLength(3)
    expect(opts.map((o) => o.value)).toEqual(['email', 'inApp', 'sms'])
  })

  // ── computed showFieldMappings ────────────────────────────────────────────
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

  it('showFieldMappings is false when actionType is null', () => {
    const w = mount({})
    expect(w.vm.$.setupState.showFieldMappings).toBe(false)
  })

  // ── computed showRelationType ─────────────────────────────────────────────
  it('showRelationType is true when actionType is relate', () => {
    const w = mount({ actionType: 'relate' })
    expect(w.vm.$.setupState.showRelationType).toBe(true)
  })

  it('showRelationType is false for other actionTypes', () => {
    const w = mount({ actionType: 'create' })
    expect(w.vm.$.setupState.showRelationType).toBe(false)
  })

  // ── watch formData → emit ─────────────────────────────────────────────────
  it('emits update:modelValue when formData changes', async () => {
    const w = mount({})
    w.vm.$.setupState.formData.targetModule = 'asset'
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0]).toMatchObject({ targetModule: 'asset' })
  })

  // ── watch props.modelValue → formData ────────────────────────────────────
  it('updates formData when modelValue prop changes', async () => {
    const w = mount({})
    await w.setProps({ modelValue: { targetModule: 'ticket', actionType: 'delete' } })
    await nextTick()
    expect(w.vm.$.setupState.formData.targetModule).toBe('ticket')
    expect(w.vm.$.setupState.formData.actionType).toBe('delete')
  })

  // ── handleModuleChange ────────────────────────────────────────────────────
  it('handleModuleChange resets actionType, targetItemIds, fieldMappings, relationType', () => {
    const w = mount({
      targetModule: 'ticket',
      actionType: 'create',
      targetItemIds: [1],
      relationType: 'parent',
    })
    const { formData } = w.vm.$.setupState
    formData.actionType = 'create'
    formData.targetItemIds = [1]
    formData.fieldMappings = { f1: 'v' }
    formData.relationType = 'parent'

    w.vm.$.setupState.handleModuleChange()

    expect(formData.actionType).toBeNull()
    expect(formData.targetItemIds).toEqual([])
    expect(formData.fieldMappings).toEqual({})
    expect(formData.relationType).toBeNull()
  })

  // ── handleActionTypeChange ────────────────────────────────────────────────
  it('handleActionTypeChange resets targetItemIds, fieldMappings, relationType', () => {
    const w = mount({ actionType: 'create' })
    const { formData } = w.vm.$.setupState
    formData.targetItemIds = [5]
    formData.fieldMappings = { f1: 'v' }
    formData.relationType = 'child'

    w.vm.$.setupState.handleActionTypeChange()

    expect(formData.targetItemIds).toEqual([])
    expect(formData.fieldMappings).toEqual({})
    expect(formData.relationType).toBeNull()
  })

  // ── prop combinations ─────────────────────────────────────────────────────
  it('renders with all optional props', () => {
    const w = mount(
      {},
      {
        showLabels: true,
        availableKeywords: [{ keyword: 'kw' }],
        moduleName: 'incident',
        subModuleName: 'sub',
        keywordPlacement: 'topLeft',
        fieldActionTypeMap: { f: 'text' },
        fieldDetailsMap: { f: {} },
      }
    )
    expect(w.exists()).toBe(true)
  })
})
