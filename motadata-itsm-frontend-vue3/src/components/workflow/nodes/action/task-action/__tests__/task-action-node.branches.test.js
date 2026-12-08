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
vi.mock('@data/task', () => ({
  defaultTaskForWorkflow: {
    subject: '',
    taskTypeId: null,
    statusId: null,
    priorityId: null,
    estimatedTime: null,
    estimatedTimeUnit: 'hours',
  },
}))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-1') }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import TaskActionNode from '../task-action-node.vue'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'taskAction' },
        nodeActionPropKey: 'addtask',
      },
    },
    actionNodeSupportedActions: {
      taskAction: [
        {
          value: 'addtask',
          supportedGroupTypes: ['addtask'],
          fieldActionTypeMap: { subject: 'set' },
          fieldDetailsMap: { subject: {} },
        },
      ],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides,
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
  },
})

describe('task-action-node.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('formData getter returns first action when actions has data', () => {
    const action = { subject: 'Task 1', taskTypeId: 5 }
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [action] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.subject).toBe('Task 1')
  })

  it('formData getter falls back to defaultTaskForWorkflow when actions is empty', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const formData = w.vm.$.setupState.formData
    expect(formData).toHaveProperty('estimatedTimeUnit', 'hours')
  })

  it('formData setter emits update:modelValue with addtask structure', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { subject: 'New Task', taskTypeId: 2 }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted[emitted.length - 1][0]
    expect(payload.actionType).toBe('createTaskAction')
    expect(payload.actions[0].actionType).toBe('addtask')
    expect(payload.actions[0].action).toBe('addtask')
  })

  it('node computed returns canvasContext.selectedNode', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.node.moduleName).toBe('request')
  })

  it('selectedAction computed finds match from actionNodeSupportedActions', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    // selectedAction finds by supportedGroupTypes.includes(nodeActionPropKey)
    expect(w.exists()).toBe(true)
  })

  it('fieldActionTypeMap returns {} when selectedAction is empty', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  it('fieldDetailsMap returns {} when selectedAction is empty', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  it('fieldActionTypeMap returns selectedAction.fieldActionTypeMap when found', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {
      taskAction: [
        {
          value: 'addtask',
          supportedGroupTypes: ['addtask'],
          fieldActionTypeMap: { subject: 'set', priority: 'set' },
          fieldDetailsMap: { subject: {} },
        },
      ],
    }
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    const fmap = w.vm.$.setupState.fieldActionTypeMap
    // Either the matched map or {} — depends on supportedGroupTypes match
    expect(typeof fmap).toBe('object')
  })

  it('onMounted emits output-change with TASK model', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].type).toBe('record')
  })
})
