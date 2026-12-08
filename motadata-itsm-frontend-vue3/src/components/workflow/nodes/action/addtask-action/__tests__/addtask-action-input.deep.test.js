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
vi.mock('@/constants', () => ({
  default: {
    TASK: 'task',
    SERVICE_CATALOG: 'service_catalog',
    ASSET: 'asset',
  },
}))

let mockActions = []
vi.mock('@modules/advanced-workflow/advanced-workflow-api', () => ({
  getSupportedActionsDataApi: vi.fn(() => Promise.resolve(mockActions)),
}))
vi.mock('../update-action/update-action-list.vue', () => ({
  default: {
    name: 'UpdateActionList',
    template: '<div class="ual-stub" />',
    props: ['modelValue', 'actionOptions', 'moduleName', 'subModuleName'],
    emits: ['update:modelValue', 'description-change'],
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AddTaskActionInput from '../addtask-action-input.vue'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: { nodeActionCategory: { key: 'act' }, nodeActionPropKey: 'k' },
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides,
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

const baseProps = (overrides = {}) => ({
  modelValue: { actions: [] },
  moduleName: 'task',
  ...overrides,
})

describe('addtask-action-input.vue deep coverage', () => {
  beforeEach(() => {
    mockActions = []
    vi.clearAllMocks()
  })

  // --- actions computed ---
  it('actions getter returns modelValue.actions', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps({ modelValue: { actions: [{ action: 'a' }] } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.actions).toHaveLength(1)
  })

  it('actions getter falls back to [] when modelValue.actions is undefined', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.actions).toEqual([])
  })

  it('actions setter emits update:modelValue with actionType', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.actions = [{ action: 'priority', value: 'high' }]
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].actionType).toBe('createRecordAction')
    expect(emitted[emitted.length - 1][0].actions).toHaveLength(1)
  })

  // --- subModuleName computed ---
  it('subModuleName returns workflowContext.subModuleName', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps(),
      global: {
        provide: {
          ...buildProvide(),
          workflowContext: { workflow: { moduleName: 'request' }, subModuleName: 'asset_hardware' },
        },
      },
    })
    expect(w.vm.$.setupState.subModuleName).toBe('asset_hardware')
  })

  // --- sourceNodeModel computed ---
  it('sourceNodeModel uses assetModel when present', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps({
        selectedExecutionReferenceOutput: { assetModel: 'asset_hardware' },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.sourceNodeModel).toBe('asset_hardware')
  })

  it('sourceNodeModel uses model when assetModel absent', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps({
        selectedExecutionReferenceOutput: { model: 'incident' },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.sourceNodeModel).toBe('incident')
  })

  it('sourceNodeModel falls back to moduleName', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps({ selectedExecutionReferenceOutput: {}, moduleName: 'request' }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.sourceNodeModel).toBe('request')
  })

  // --- actionOptions computed ---
  it('actionOptions filters by create_entry supportedGroupTypes', async () => {
    mockActions = [
      { value: 'a', supportedGroupTypes: ['create_entry'], supportedModules: [] },
      { value: 'b', supportedGroupTypes: ['update_entry'], supportedModules: [] },
    ]
    const { getSupportedActionsDataApi } = await import('@modules/advanced-workflow/advanced-workflow-api')
    getSupportedActionsDataApi.mockResolvedValueOnce(mockActions)

    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()
    const opts = w.vm.$.setupState.actionOptions
    expect(opts.every((o) => o.supportedGroupTypes.includes('create_entry'))).toBe(true)
  })

  it('actionOptions filters by propKey create_entry', async () => {
    mockActions = [
      { value: 'c', propKey: 'create_entry', supportedGroupTypes: [], supportedModules: [] },
    ]
    const { getSupportedActionsDataApi } = await import('@modules/advanced-workflow/advanced-workflow-api')
    getSupportedActionsDataApi.mockResolvedValueOnce(mockActions)

    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()
    const opts = w.vm.$.setupState.actionOptions
    expect(opts.length).toBeGreaterThanOrEqual(1)
  })

  it('actionOptions filters by supportedModules when non-empty', async () => {
    mockActions = [
      { value: 'd', supportedGroupTypes: ['create_entry'], supportedModules: ['task'] },
      { value: 'e', supportedGroupTypes: ['create_entry'], supportedModules: ['incident'] },
    ]
    const { getSupportedActionsDataApi } = await import('@modules/advanced-workflow/advanced-workflow-api')
    getSupportedActionsDataApi.mockResolvedValueOnce(mockActions)

    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps({ moduleName: 'task' }),
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()
    const opts = w.vm.$.setupState.actionOptions
    // only 'd' matches task
    expect(opts.every((o) => !o.supportedModules.length || o.supportedModules.includes('task'))).toBe(true)
  })

  // --- fetchSupportedActions ---
  it('fetchSupportedActions populates allActions on success', async () => {
    mockActions = [{ value: 'x', supportedGroupTypes: ['create_entry'], supportedModules: [] }]
    const { getSupportedActionsDataApi } = await import('@modules/advanced-workflow/advanced-workflow-api')
    getSupportedActionsDataApi.mockResolvedValueOnce(mockActions)

    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()
    expect(w.vm.$.setupState.allActions).toHaveLength(1)
  })

  it('fetchSupportedActions sets allActions to [] on failure', async () => {
    const { getSupportedActionsDataApi } = await import('@modules/advanced-workflow/advanced-workflow-api')
    getSupportedActionsDataApi.mockRejectedValueOnce(new Error('fail'))

    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 10))
    await nextTick()
    expect(w.vm.$.setupState.allActions).toEqual([])
  })

  // --- handleDescriptionChange ---
  it('handleDescriptionChange emits description-change with numbered list', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.handleDescriptionChange(['Set priority', 'Set status'])
    const emitted = w.emitted('description-change')
    expect(emitted).toBeTruthy()
    const desc = emitted[emitted.length - 1][0]
    expect(desc).toContain('1. Set Set priority')
    expect(desc).toContain('2. Set Set status')
  })

  it('handleDescriptionChange filters null/undefined entries', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.handleDescriptionChange([null, 'Set priority', undefined])
    const emitted = w.emitted('description-change')
    expect(emitted[emitted.length - 1][0]).not.toContain('null')
    expect(emitted[emitted.length - 1][0]).toContain('Set priority')
  })

  it('handleDescriptionChange with empty array emits empty string', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.handleDescriptionChange([])
    const emitted = w.emitted('description-change')
    expect(emitted[emitted.length - 1][0]).toBe('')
  })
})
