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
import UpdateActionNode from '../update-action-node.vue'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: overrides.moduleName || 'request',
      attributes: {
        nodeActionCategory: { key: overrides.categoryKey || 'updateAction' },
        nodeActionPropKey: overrides.propKey || 'update_entry',
      },
    },
    actionNodeSupportedActions: overrides.supportedActions || {},
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: {
      moduleName: overrides.moduleName || 'request',
      type: overrides.workflowType || 'event',
    },
    subModuleName: overrides.subModuleName || '',
  },
})

const baseMount = (propsOverride = {}, provideOverride = {}) =>
  shallowMountWithPlugins(UpdateActionNode, {
    props: {
      modelValue: { actions: [] },
      ...propsOverride,
    },
    global: {
      provide: buildProvide(provideOverride),
    },
  })

describe('update-action-node.vue deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── onMounted: emits output-change ────────────────────────────────────────
  it('onMounted emits output-change with model and type', async () => {
    const w = baseMount()
    await nextTick()
    expect(w.emitted('output-change')).toBeTruthy()
    const oc = w.emitted('output-change').at(-1)[0]
    expect(oc.type).toBe('record')
    expect(oc).toHaveProperty('model')
  })

  it('onMounted calls updateOutputFromReference', async () => {
    const w = baseMount({
      modelValue: { actions: [] },
      selectedExecutionReferenceOutput: { assetTypeId: 5 },
    })
    await nextTick()
    const emits = w.emitted('output-change')
    expect(emits.length).toBeGreaterThanOrEqual(1)
    // With assetTypeId, a second emit should include it
    const hasAssetTypeId = emits.some((call) => call[0].assetTypeId === 5)
    expect(hasAssetTypeId).toBe(true)
  })

  // ── actions computed getter ───────────────────────────────────────────────
  it('actions getter returns modelValue.actions', () => {
    const w = baseMount({ modelValue: { actions: [{ action: 'priority' }] } })
    // computed refs are auto-unwrapped in setupState
    expect(w.vm.$.setupState.actions).toHaveLength(1)
    expect(w.vm.$.setupState.actions[0].action).toBe('priority')
  })

  it('actions getter returns [] when modelValue.actions is undefined', () => {
    const w = baseMount({ modelValue: {} })
    expect(w.vm.$.setupState.actions).toEqual([])
  })

  // ── actions computed setter ───────────────────────────────────────────────
  it('actions setter emits update:modelValue with actionType=updateRecordAction', async () => {
    const w = baseMount({ modelValue: { actions: [] } })
    w.vm.$.setupState.actions = [{ action: 'status', value: 'open' }]
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.actions[0].action).toBe('status')
    expect(last.actionType).toBe('updateRecordAction')
  })

  it('actions setter preserves existing modelValue fields', async () => {
    const w = baseMount({ modelValue: { actions: [], existingField: 'keep' } })
    w.vm.$.setupState.actions = [{ action: 'priority' }]
    await nextTick()
    const last = w.emitted('update:modelValue').at(-1)[0]
    expect(last.existingField).toBe('keep')
  })

  // ── actionOptions computed ────────────────────────────────────────────────
  it('actionOptions excludes approval/priority_matrix but keeps requesterId for periodic workflow', () => {
    const supportedActions = {
      updateAction: [
        { value: 'priority', type: 'text', supportedGroupTypes: ['update_entry'] },
        { value: 'approval', type: 'approval', supportedGroupTypes: ['update_entry'] },
        { value: 'matrix', type: 'priority_matrix', supportedGroupTypes: ['update_entry'] },
        { value: 'requesterId', type: 'text', supportedGroupTypes: ['update_entry'] },
      ],
    }
    const w = baseMount(
      { modelValue: { actions: [] } },
      { workflowType: 'periodic', supportedActions }
    )
    const opts = w.vm.$.setupState.actionOptions
    expect(opts.map((o) => o.value)).not.toContain('approval')
    expect(opts.map((o) => o.value)).not.toContain('matrix')
    // requesterId exclusion was removed — it is now a selectable update action
    expect(opts.map((o) => o.value)).toContain('requesterId')
  })

  it('actionOptions for event workflow keeps requesterId alongside other types', () => {
    const supportedActions = {
      updateAction: [
        { value: 'priority', type: 'text', supportedGroupTypes: ['update_entry'] },
        { value: 'requesterId', type: 'text', supportedGroupTypes: ['update_entry'] },
      ],
    }
    const w = baseMount({ modelValue: { actions: [] } }, { workflowType: 'event', supportedActions })
    const opts = w.vm.$.setupState.actionOptions
    expect(opts.map((o) => o.value)).toContain('priority')
    expect(opts.map((o) => o.value)).toContain('requesterId')
  })

  it('actionOptions uses SERVICE_CATALOG key when serviceCatalogId is set', () => {
    const supportedActions = {
      service_catalog: [
        { value: 'sc_field', type: 'text', supportedGroupTypes: ['update_entry'] },
      ],
    }
    const w = baseMount(
      {
        modelValue: { actions: [] },
        selectedExecutionReferenceOutput: { serviceCatalogId: 1 },
      },
      { supportedActions }
    )
    const opts = w.vm.$.setupState.actionOptions
    expect(opts.map((o) => o.value)).toContain('sc_field')
  })

  it('actionOptions returns [] when no matching supported actions', () => {
    const w = baseMount({ modelValue: { actions: [] } }, { supportedActions: {} })
    expect(w.vm.$.setupState.actionOptions).toEqual([])
  })

  // ── selectedExecutionReferenceOutput watcher ──────────────────────────────
  it('selectedExecutionReferenceOutput watcher triggers updateOutputFromReference', async () => {
    const w = baseMount({ modelValue: { actions: [] }, selectedExecutionReferenceOutput: {} })
    await w.setProps({ selectedExecutionReferenceOutput: { assetTypeId: 10 } })
    await nextTick()
    const emits = w.emitted('output-change')
    const hasAssetTypeId = emits.some((call) => call[0].assetTypeId === 10)
    expect(hasAssetTypeId).toBe(true)
  })

  it('selectedExecutionReferenceOutput watcher handles serviceCatalogId', async () => {
    const w = baseMount({ modelValue: { actions: [] }, selectedExecutionReferenceOutput: {} })
    await w.setProps({ selectedExecutionReferenceOutput: { serviceCatalogId: 7 } })
    await nextTick()
    const emits = w.emitted('output-change')
    const hasCatalogId = emits.some((call) => call[0].serviceCatalogId === 7)
    expect(hasCatalogId).toBe(true)
  })

  it('updateOutputFromReference emits nothing when no assetTypeId or serviceCatalogId', async () => {
    const w = baseMount({ modelValue: { actions: [] }, selectedExecutionReferenceOutput: {} })
    const beforeCount = (w.emitted('output-change') || []).length
    await w.setProps({ selectedExecutionReferenceOutput: {} })
    await nextTick()
    const afterCount = (w.emitted('output-change') || []).length
    // No additional output-change emitted for empty output
    expect(afterCount).toBe(beforeCount)
  })

  // ── handleDescriptionChange ───────────────────────────────────────────────
  it('handleDescriptionChange emits description-change with numbered list', async () => {
    const w = baseMount()
    w.vm.$.setupState.handleDescriptionChange(['Set priority to high', 'Set status to open'])
    await nextTick()
    const desc = w.emitted('description-change').at(-1)[0]
    expect(desc).toContain('1. Set Set priority to high')
    expect(desc).toContain('2. Set Set status to open')
  })

  it('handleDescriptionChange filters falsy descriptions', async () => {
    const w = baseMount()
    w.vm.$.setupState.handleDescriptionChange(['Set priority', '', null, 'Set status'])
    await nextTick()
    const desc = w.emitted('description-change').at(-1)[0]
    expect(desc).toContain('1. Set Set priority')
    expect(desc).toContain('2. Set Set status')
    expect(desc).not.toContain('null')
  })

  it('handleDescriptionChange with empty array emits empty string', async () => {
    const w = baseMount()
    w.vm.$.setupState.handleDescriptionChange([])
    await nextTick()
    const desc = w.emitted('description-change').at(-1)[0]
    expect(desc).toBe('')
  })

  // ── actionOptions with propKey filter ─────────────────────────────────────
  it('actionOptions includes actions with propKey=update_entry', () => {
    const supportedActions = {
      updateAction: [
        { value: 'myfield', type: 'text', propKey: 'update_entry' },
      ],
    }
    const w = baseMount({ modelValue: { actions: [] } }, { supportedActions })
    const opts = w.vm.$.setupState.actionOptions
    expect(opts.map((o) => o.value)).toContain('myfield')
  })

  // ── node computed ─────────────────────────────────────────────────────────
  it('node computed returns canvasContext.selectedNode', () => {
    const w = baseMount()
    expect(w.vm.$.setupState.node).toBeDefined()
    expect(w.vm.$.setupState.node.moduleName).toBe('request')
  })
})
