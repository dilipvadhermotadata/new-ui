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
vi.mock('@/constants', () => ({
  default: {
    SERVICE_CATALOG: 'service_catalog',
    ASSET: 'asset',
    ADMIN: 'admin',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    CMDB: 'cmdb',
  },
}))
vi.mock('@modules/advanced-workflow/advanced-workflow-api', async (importOriginal) => ({
  ...(await importOriginal()),
  getSupportedActionsDataApi: vi.fn(() => Promise.resolve([])),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import UpdateActionNode from '../update-action-node.vue'
import { getSupportedActionsDataApi } from '@modules/advanced-workflow/advanced-workflow-api'

const buildProvide = (canvasOverrides = {}, workflowType = 'normal') => ({
  canvasContext: {
    selectedNode: {
      id: 'n1',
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
          propKey: undefined,
        },
        {
          value: 'status',
          label: 'Status',
          supportedGroupTypes: ['update_entry'],
          propKey: undefined,
        },
        { value: 'requesterId', label: 'Requester', supportedGroupTypes: ['update_entry'] },
      ],
      service_catalog: [
        { value: 'priority', label: 'Priority', supportedGroupTypes: ['update_entry'] },
        { value: 'requesterId', label: 'Requester', supportedGroupTypes: ['update_entry'] },
      ],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...canvasOverrides,
  },
  workflowContext: {
    workflow: { moduleName: 'request', type: workflowType },
    subModuleName: '',
  },
})

const baseMount = (propsOverride = {}, provideOverride = buildProvide()) =>
  shallowMountWithPlugins(UpdateActionNode, {
    props: { modelValue: { actions: [] }, ...propsOverride },
    global: { provide: provideOverride },
  })

describe('update-action-node.vue mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- actions computed getter ---
  it('actions getter returns modelValue.actions', () => {
    const w = baseMount({ modelValue: { actions: [{ action: 'priority' }] } })
    expect(w.vm.$.setupState.actions).toHaveLength(1)
  })

  it('actions getter returns [] when modelValue.actions undefined', () => {
    const w = baseMount({ modelValue: {} })
    expect(w.vm.$.setupState.actions).toEqual([])
  })

  // --- actions computed setter ---
  it('actions setter emits update:modelValue with updateRecordAction', () => {
    const w = baseMount()
    w.vm.$.setupState.actions = [{ action: 'priority', value: 'high' }]
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].actionType).toBe('updateRecordAction')
  })

  // --- handleDescriptionChange ---
  it('handleDescriptionChange emits numbered description', () => {
    const w = baseMount()
    w.vm.$.setupState.handleDescriptionChange(['Priority to high', 'Status to open'])
    const emitted = w.emitted('description-change')
    expect(emitted).toBeTruthy()
    const desc = emitted.at(-1)[0]
    expect(desc).toContain('1. Set Priority to high')
    expect(desc).toContain('2. Set Status to open')
  })

  it('handleDescriptionChange filters falsy and trims', () => {
    const w = baseMount()
    w.vm.$.setupState.handleDescriptionChange(['  valid  ', '', null])
    const desc = w.emitted('description-change').at(-1)[0]
    expect(desc).toContain('1. Set valid')
    expect(desc).not.toContain('null')
  })

  it('handleDescriptionChange with all falsy emits empty string', () => {
    const w = baseMount()
    w.vm.$.setupState.handleDescriptionChange([null, '', undefined])
    expect(w.emitted('description-change').at(-1)[0]).toBe('')
  })

  // --- updateOutputFromReference ---
  it('updateOutputFromReference emits output-change with assetTypeId', () => {
    const w = baseMount({
      modelValue: { actions: [] },
      selectedExecutionReferenceOutput: { assetTypeId: 5 },
    })
    const state = w.vm.$.setupState
    const before = (w.emitted('output-change') || []).length
    state.updateOutputFromReference()
    const emits = w.emitted('output-change')
    expect(emits.length).toBeGreaterThan(before)
    expect(emits.at(-1)[0].assetTypeId).toBe(5)
  })

  it('updateOutputFromReference emits output-change with serviceCatalogId', () => {
    const w = baseMount({
      modelValue: { actions: [] },
      selectedExecutionReferenceOutput: { serviceCatalogId: 99 },
    })
    const state = w.vm.$.setupState
    state.updateOutputFromReference()
    const emits = w.emitted('output-change')
    const last = emits.at(-1)[0]
    expect(last.serviceCatalogId).toBe(99)
  })

  it('updateOutputFromReference does not emit extra when no ids', () => {
    const w = baseMount({
      modelValue: { actions: [] },
      selectedExecutionReferenceOutput: { model: 'request' },
    })
    const state = w.vm.$.setupState
    const before = (w.emitted('output-change') || []).length
    state.updateOutputFromReference()
    expect((w.emitted('output-change') || []).length).toBe(before)
  })

  // --- actionOptions ---
  it('actionOptions now includes requesterId (exclusion removed)', () => {
    const w = baseMount()
    const opts = w.vm.$.setupState.actionOptions || w.vm.actionOptions
    expect(opts.find((o) => o.value === 'requesterId')).toBeDefined()
  })

  it('actionOptions returns [] when key not found', () => {
    const provide = buildProvide({ actionNodeSupportedActions: {} })
    provide.canvasContext.selectedNode = {
      moduleName: 'request',
      attributes: { nodeActionCategory: { key: 'missingKey' } },
    }
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide },
    })
    expect(w.vm.actionOptions).toEqual([])
  })

  // --- onMounted emits output-change ---
  it('onMounted emits output-change', () => {
    const w = baseMount()
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toMatchObject({ type: 'record' })
  })

  // --- watch selectedExecutionReferenceOutput ---
  it('watch selectedExecutionReferenceOutput triggers updateOutputFromReference', async () => {
    const w = baseMount({ modelValue: { actions: [] }, selectedExecutionReferenceOutput: {} })
    const before = (w.emitted('output-change') || []).length
    await w.setProps({ selectedExecutionReferenceOutput: { assetTypeId: 7 } })
    await nextTick()
    await flushPromises()
    expect((w.emitted('output-change') || []).length).toBeGreaterThan(before)
  })

  // --- serviceCatalog branch in actionOptions ---
  it('actionOptions uses service_catalog key when selectedExecutionReferenceOutput has serviceCatalogId', () => {
    const w = shallowMountWithPlugins(UpdateActionNode, {
      props: {
        modelValue: { actions: [] },
        selectedExecutionReferenceOutput: { serviceCatalogId: 10 },
      },
      global: { provide: buildProvide() },
    })
    const opts = w.vm.actionOptions
    expect(opts.find((o) => o.value === 'requesterId')).toBeDefined()
  })
})

// The referenced record may come from a Get Record / Trigger (not a Create node), so the
// type-specific update fields must be fetched by the referenced record's asset/CI type id —
// mirroring the Create node — instead of assuming the global support data already has them.
describe('update-action-node.vue — asset/CMDB per-type field fetch', () => {
  beforeEach(() => vi.clearAllMocks())

  const assetProvide = () => {
    const p = buildProvide()
    p.canvasContext.selectedNode = {
      id: 'n1',
      moduleName: 'asset_hardware',
      attributes: {
        nodeActionCategory: { key: 'asset_hardware' },
        nodeActionPropKey: 'update_entry',
      },
    }
    return p
  }
  const cmdbProvide = () => {
    const p = buildProvide()
    p.canvasContext.selectedNode = {
      id: 'n1',
      moduleName: 'cmdb',
      attributes: { nodeActionCategory: { key: 'cmdb' }, nodeActionPropKey: 'update_entry' },
    }
    return p
  }

  it('fetches type-specific update fields via API for an asset reference', async () => {
    vi.mocked(getSupportedActionsDataApi).mockResolvedValueOnce([
      { value: 'assetName', supportedGroupTypes: ['update_entry'] },
    ])
    const w = baseMount(
      { modelValue: { actions: [] }, selectedExecutionReferenceOutput: { assetTypeId: 42 } },
      assetProvide()
    )
    await flushPromises()
    expect(getSupportedActionsDataApi).toHaveBeenCalledWith('asset_hardware', null, 42)
    expect(w.vm.actionOptions.map((o) => o.value)).toContain('assetName')
  })

  it('fetches type-specific update fields via API for a cmdb reference', async () => {
    vi.mocked(getSupportedActionsDataApi).mockResolvedValueOnce([
      { value: 'ciName', supportedGroupTypes: ['update_entry'] },
    ])
    const w = baseMount(
      { modelValue: { actions: [] }, selectedExecutionReferenceOutput: { ciTypeId: 7 } },
      cmdbProvide()
    )
    await flushPromises()
    expect(getSupportedActionsDataApi).toHaveBeenCalledWith('cmdb', null, 7)
    expect(w.vm.actionOptions.map((o) => o.value)).toContain('ciName')
  })

  it('resets to a single blank action when the referenced asset type changes', async () => {
    const w = baseMount(
      {
        modelValue: { actions: [{ action: 'x' }] },
        selectedExecutionReferenceOutput: { assetTypeId: 1 },
      },
      assetProvide()
    )
    await flushPromises()
    await w.setProps({ selectedExecutionReferenceOutput: { assetTypeId: 2 } })
    await flushPromises()
    const emits = w.emitted('update:modelValue') || []
    // One blank action row (has a guid, no picked field) — not an empty list.
    expect(
      emits.some(
        (e) =>
          Array.isArray(e[0].actions) &&
          e[0].actions.length === 1 &&
          e[0].actions[0].action === undefined
      )
    ).toBe(true)
  })

  it('does NOT call the API for a non-asset/cmdb node (falls back to global support data)', async () => {
    const w = baseMount({
      modelValue: { actions: [] },
      selectedExecutionReferenceOutput: { assetTypeId: 42 },
    })
    await flushPromises()
    expect(getSupportedActionsDataApi).not.toHaveBeenCalled()
    expect(w.vm.actionOptions.length).toBeGreaterThan(0)
  })
})
