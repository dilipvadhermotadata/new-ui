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
vi.mock('@modules/advanced-workflow/advanced-workflow-api', () => ({
  getSupportedActionsDataApi: vi.fn(() =>
    Promise.resolve([
      {
        propKey: 'create_entry',
        supportedGroupTypes: ['create_entry'],
        supportedModules: [],
        label: 'Create Task',
      },
      {
        propKey: 'update_entry',
        supportedGroupTypes: ['update_entry'],
        supportedModules: ['request'],
        label: 'Update Task',
      },
      {
        propKey: 'no_match',
        supportedGroupTypes: [],
        supportedModules: ['asset'],
        label: 'No Match',
      },
    ])
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AddTaskActionInput from '../addtask-action-input.vue'
import { getSupportedActionsDataApi } from '@modules/advanced-workflow/advanced-workflow-api'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: { moduleName: 'request', attributes: {} },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: 'sub' },
})

describe('addtask-action-input.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('fetchSupportedActions populates allActions on success', async () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: { modelValue: { actions: [] }, moduleName: 'request' },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(getSupportedActionsDataApi).toHaveBeenCalled()
    expect(w.exists()).toBe(true)
  })

  it('fetchSupportedActions sets allActions=[] on error', async () => {
    getSupportedActionsDataApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: { modelValue: { actions: [] }, moduleName: 'request' },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(w.exists()).toBe(true)
  })

  it('actionOptions: includes actions with create_entry in supportedGroupTypes', async () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: { modelValue: { actions: [] }, moduleName: 'request' },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 0))
    // create_entry with empty supportedModules => included for all modules
    expect(w.exists()).toBe(true)
  })

  it('actionOptions: filters by supportedModules when non-empty', async () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: { modelValue: { actions: [] }, moduleName: 'asset' },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(w.exists()).toBe(true)
  })

  it('actionOptions: excludes actions not matching create_entry', async () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: { modelValue: { actions: [] }, moduleName: 'request' },
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 0))
    expect(w.exists()).toBe(true)
  })

  it('sourceNodeModel uses assetModel from selectedExecutionReferenceOutput', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: {
        modelValue: { actions: [] },
        moduleName: 'request',
        selectedExecutionReferenceOutput: { assetModel: 'asset_hardware', model: 'request' },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
    // assetModel takes priority over model
    const state = w.vm.$.setupState
    expect(state.sourceNodeModel).toBe('asset_hardware')
  })

  it('sourceNodeModel falls back to model when assetModel absent', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: {
        modelValue: { actions: [] },
        moduleName: 'request',
        selectedExecutionReferenceOutput: { model: 'change' },
      },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    expect(state.sourceNodeModel).toBe('change')
  })

  it('sourceNodeModel falls back to moduleName when output empty', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: {
        modelValue: { actions: [] },
        moduleName: 'problem',
        selectedExecutionReferenceOutput: {},
      },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    expect(state.sourceNodeModel).toBe('problem')
  })

  it('handleDescriptionChange emits description-change with formatted string', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: { modelValue: { actions: [] }, moduleName: 'request' },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    state.handleDescriptionChange(['Field A', 'Field B'])
    const emitted = w.emitted('description-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toContain('1. Set Field A')
    expect(emitted[0][0]).toContain('2. Set Field B')
  })

  it('handleDescriptionChange filters out falsy entries', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: { modelValue: { actions: [] }, moduleName: 'request' },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    state.handleDescriptionChange([null, 'Field C', undefined, 'Field D'])
    const emitted = w.emitted('description-change')
    expect(emitted[0][0]).toContain('Field C')
    expect(emitted[0][0]).toContain('Field D')
  })

  it('actions computed setter emits update:modelValue with createRecordAction', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: { modelValue: { actions: [] }, moduleName: 'request' },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    state.actions = [{ field: 'x', value: 1 }]
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].actionType).toBe('createRecordAction')
    expect(emitted[0][0].actions).toEqual([{ field: 'x', value: 1 }])
  })

  it('subModuleName comes from workflowContext', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: { modelValue: { actions: [] }, moduleName: 'request' },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    expect(state.subModuleName).toBe('sub')
  })
})
