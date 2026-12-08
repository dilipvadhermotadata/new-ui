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
import UpdateActionNode from '../update-action-node.vue'

const buildProvide = (canvasOverrides = {}, workflowType = 'normal') => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'updateAction' },
        nodeActionPropKey: 'update_entry',
      },
    },
    actionNodeSupportedActions: {
      updateAction: [
        {
          value: 'priority',
          label: 'Priority',
          supportedGroupTypes: ['update_entry'],
        },
        {
          value: 'requesterId',
          label: 'Requester',
          supportedGroupTypes: ['update_entry'],
        },
        {
          value: 'status',
          label: 'Status',
          propKey: 'update_entry',
          supportedGroupTypes: [],
        },
      ],
      service_catalog: [
        {
          value: 'priority',
          label: 'Priority',
          supportedGroupTypes: ['update_entry'],
        },
        {
          value: 'requesterId',
          label: 'Requester',
          supportedGroupTypes: ['update_entry'],
        },
      ],
    },
    setActionNodeSupportedActions: vi.fn(() => Promise.resolve()),
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...canvasOverrides,
  },
  workflowContext: {
    workflow: { moduleName: 'request', type: workflowType },
    subModuleName: '',
  },
})

describe('update-action-node.vue (extra coverage)', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── onMounted emits output-change ────────────────────────────────
  it('emits output-change on mount with model and type=record', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toMatchObject({ type: 'record' })
  })

  // ── handleDescriptionChange ───────────────────────────────────────
  it('handleDescriptionChange formats descriptions and emits description-change', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    state.handleDescriptionChange(['Set priority to high', 'Set status to open'])
    const emitted = w.emitted('description-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toContain('1. Set Set priority to high')
    expect(emitted[0][0]).toContain('2. Set Set status to open')
  })

  it('handleDescriptionChange filters out falsy descriptions', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    state.handleDescriptionChange(['valid desc', '', null, 'another'])
    const emitted = w.emitted('description-change')
    const result = emitted[emitted.length - 1][0]
    expect(result).toContain('1. Set valid desc')
    expect(result).toContain('2. Set another')
    expect(result).not.toContain('null')
  })

  it('handleDescriptionChange emits empty string when all descriptions are falsy', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    state.handleDescriptionChange(['', null, undefined])
    const emitted = w.emitted('description-change')
    expect(emitted[emitted.length - 1][0]).toBe('')
  })

  it('handleDescriptionChange with single description', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    state.handleDescriptionChange(['  set priority  '])
    const emitted = w.emitted('description-change')
    expect(emitted[emitted.length - 1][0]).toBe('1. Set set priority')
  })

  // ── updateOutputFromReference ─────────────────────────────────────
  it('updateOutputFromReference emits output-change with assetTypeId when present', async () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: {
        modelValue: { actions: [] },
        selectedExecutionReferenceOutput: { assetTypeId: 42 },
      },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    const beforeCount = (w.emitted('output-change') || []).length
    state.updateOutputFromReference()
    const afterEmits = w.emitted('output-change')
    expect(afterEmits.length).toBeGreaterThan(beforeCount)
    const lastEmit = afterEmits[afterEmits.length - 1][0]
    expect(lastEmit.assetTypeId).toBe(42)
    expect(lastEmit.type).toBe('record')
  })

  it('updateOutputFromReference emits output-change with serviceCatalogId when present', async () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: {
        modelValue: { actions: [] },
        selectedExecutionReferenceOutput: { serviceCatalogId: 99 },
      },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    const beforeCount = (w.emitted('output-change') || []).length
    state.updateOutputFromReference()
    const afterEmits = w.emitted('output-change')
    expect(afterEmits.length).toBeGreaterThan(beforeCount)
    const lastEmit = afterEmits[afterEmits.length - 1][0]
    expect(lastEmit.serviceCatalogId).toBe(99)
  })

  it('updateOutputFromReference does not emit extra when output has no assetTypeId or serviceCatalogId', async () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: {
        modelValue: { actions: [] },
        selectedExecutionReferenceOutput: { model: 'request' },
      },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    const beforeCount = (w.emitted('output-change') || []).length
    state.updateOutputFromReference()
    expect((w.emitted('output-change') || []).length).toBe(beforeCount)
  })

  // ── actions computed getter via vm ────────────────────────────────
  it('actions computed getter returns modelValue.actions via vm', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: { modelValue: { actions: [{ action: 'priority' }] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.actions).toEqual([{ action: 'priority' }])
  })

  it('actions computed getter returns empty array when modelValue.actions is undefined', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    expect(w.vm.actions).toEqual([])
  })

  it('actions computed setter emits update:modelValue with actionType via vm assignment', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    w.vm.actions = [{ action: 'status', value: 'open' }]
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0]).toMatchObject({
      actionType: 'updateRecordAction',
      actions: [{ action: 'status', value: 'open' }],
    })
  })

  // ── actionOptions computed (periodic workflow) ─────────────────────
  it('actionOptions keeps requesterId for periodic workflow', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide({}, 'periodic') },
    })
    const options = w.vm.actionOptions
    expect(options.find((o) => o.value === 'requesterId')).toBeDefined()
  })

  it('actionOptions keeps requesterId for non-periodic workflow', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide({}, 'normal') },
    })
    const options = w.vm.actionOptions
    expect(options.find((o) => o.value === 'requesterId')).toBeDefined()
  })

  it('actionOptions uses serviceCatalog key when selectedExecutionReferenceOutput has serviceCatalogId', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: {
        modelValue: { actions: [] },
        selectedExecutionReferenceOutput: { serviceCatalogId: 10 },
      },
      global: { provide: buildProvide() },
    })
    const options = w.vm.actionOptions
    // serviceCatalog requesterId is now retained (exclusion removed)
    expect(options.find((o) => o.value === 'requesterId')).toBeDefined()
  })

  it('actionOptions returns empty array when no matching key in actionNodeSupportedActions', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: { modelValue: { actions: [] } },
      global: {
        provide: buildProvide({
          actionNodeSupportedActions: {},
          selectedNode: {
            moduleName: 'request',
            attributes: { nodeActionCategory: { key: 'missingKey' } },
          },
        }),
      },
    })
    expect(w.vm.actionOptions).toEqual([])
  })

  // ── watch selectedExecutionReferenceOutput ────────────────────────
  it('watch on selectedExecutionReferenceOutput triggers updateOutputFromReference', async () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: {
        modelValue: { actions: [] },
        selectedExecutionReferenceOutput: {},
      },
      global: { provide: buildProvide() },
    })
    const beforeCount = (w.emitted('output-change') || []).length
    await w.setProps({ selectedExecutionReferenceOutput: { assetTypeId: 7 } })
    await w.vm.$nextTick()
    expect((w.emitted('output-change') || []).length).toBeGreaterThan(beforeCount)
  })

  // ── showLabels prop ───────────────────────────────────────────────
  it('mounts with showLabels=true', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: { modelValue: { actions: [] }, showLabels: true },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  // ── no canvasContext (undefined inject) ───────────────────────────
  it('mounts without canvasContext inject gracefully', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: { modelValue: { actions: [] } },
      global: {
        provide: {
          canvasContext: undefined,
          workflowContext: undefined,
        },
      },
    })
    expect(w.exists()).toBe(true)
  })

  // ── handleDescriptionChange empty array ───────────────────────────
  it('handleDescriptionChange with empty array emits empty string', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    state.handleDescriptionChange([])
    const emitted = w.emitted('description-change')
    expect(emitted[emitted.length - 1][0]).toBe('')
  })
})
