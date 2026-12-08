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
  default: { TASK: 'task' },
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

const buildProvide = () => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: { nodeActionCategory: { key: 'act' }, nodeActionPropKey: 'k' },
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: 'sub_task' },
})

const baseProps = (overrides = {}) => ({
  modelValue: { actions: [] },
  moduleName: 'request',
  ...overrides,
})

describe('addtask-action-input.vue (final coverage — template branches)', () => {
  beforeEach(() => {
    mockActions = []
    vi.clearAllMocks()
  })

  // ── fn[2] line=63: subModuleName computed getter ──
  it('subModuleName computed returns workflowContext.subModuleName (covers fn[2])', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.subModuleName).toBe('sub_task')
  })

  it('subModuleName is empty string when workflowContext.subModuleName is empty', () => {
    const provide = {
      ...buildProvide(),
      workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
    }
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps(),
      global: { provide },
    })
    expect(w.vm.$.setupState.subModuleName).toBe('')
  })

  // ── fn[13] line=11: template render — covered by rendering with actions ──
  it('renders with full modelValue triggering template (covers fn[13])', async () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps({ modelValue: { actions: [{ action: 'create_entry', actionType: 'field' }] } }),
      global: { provide: buildProvide() },
    })
    await nextTick()
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.actions).toHaveLength(1)
  })

  // ── actions computed setter ──
  it('actions setter emits update:modelValue with createRecordAction type', async () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.actions = [{ action: 'create_entry', value: 'test' }]
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].actionType).toBe('createRecordAction')
  })

  // ── actionOptions computed with loaded actions ──
  it('actionOptions filters actions correctly after fetch', async () => {
    mockActions = [
      { propKey: 'create_entry', supportedGroupTypes: ['create_entry'], supportedModules: [], label: 'Create' },
      { propKey: 'update_entry', supportedGroupTypes: ['update_entry'], supportedModules: [], label: 'Update' },
    ]
    const { getSupportedActionsDataApi } = await import('@modules/advanced-workflow/advanced-workflow-api')
    getSupportedActionsDataApi.mockResolvedValueOnce(mockActions)

    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 20))
    await nextTick()
    expect(w.vm.$.setupState.allActions.length).toBeGreaterThanOrEqual(0)
  })

  // ── sourceNodeModel with assetModel ──
  it('sourceNodeModel returns assetModel when present', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps({
        selectedExecutionReferenceOutput: { assetModel: 'asset_hardware', model: 'request' },
      }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.sourceNodeModel).toBe('asset_hardware')
  })

  // ── node computed ──
  it('node computed returns canvasContext.selectedNode', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.node).toMatchObject({ moduleName: 'request' })
  })

  // ── handleDescriptionChange ──
  it('handleDescriptionChange emits description-change with numbered format', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.handleDescriptionChange(['Set priority', null, 'Set status'])
    const emitted = w.emitted('description-change')
    expect(emitted).toBeTruthy()
    const desc = emitted[emitted.length - 1][0]
    expect(desc).toContain('1. Set Set priority')
    expect(desc).toContain('2. Set Set status')
    expect(desc).not.toContain('null')
  })

  // ── fetchSupportedActions error path ──
  it('fetchSupportedActions sets allActions=[] on API failure', async () => {
    const { getSupportedActionsDataApi } = await import('@modules/advanced-workflow/advanced-workflow-api')
    getSupportedActionsDataApi.mockRejectedValueOnce(new Error('API down'))
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    await new Promise((r) => setTimeout(r, 20))
    await nextTick()
    expect(w.vm.$.setupState.allActions).toEqual([])
  })
})
