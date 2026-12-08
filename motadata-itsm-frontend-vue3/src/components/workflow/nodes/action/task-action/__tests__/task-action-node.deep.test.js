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
  defaultTaskForWorkflow: { subject: '', statusId: 1, priorityId: 1 },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import TaskActionNode from '../task-action-node.vue'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'taskAction' },
        nodeActionPropKey: 'create_task',
      },
    },
    actionNodeSupportedActions: {
      taskAction: [
        {
          supportedGroupTypes: ['create_task'],
          fieldActionTypeMap: { f1: 'text' },
          fieldDetailsMap: { f1: { id: 1 } },
        },
      ],
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides.canvasContext,
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    ...overrides.workflowContext,
  },
})

describe('task-action-node.vue (deep)', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- node computed ---

  it('node computed returns canvasContext.selectedNode', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.node.moduleName).toBe('request')
  })

  // --- selectedAction ---

  it('selectedAction finds matching action by supportedGroupTypes', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.selectedAction).toHaveProperty('fieldActionTypeMap')
  })

  it('selectedAction returns {} when no match', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  // --- fieldActionTypeMap ---

  it('fieldActionTypeMap returns from selectedAction', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({ f1: 'text' })
  })

  it('fieldActionTypeMap returns {} when selectedAction empty', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  // --- fieldDetailsMap ---

  it('fieldDetailsMap returns from selectedAction', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({ f1: { id: 1 } })
  })

  it('fieldDetailsMap returns {} when selectedAction empty', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {}
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  // --- formData computed ---

  it('formData getter returns first action when present', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{ subject: 'Test Task' }] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual({ subject: 'Test Task' })
  })

  it('formData getter returns defaultTaskForWorkflow when actions empty', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toMatchObject({ subject: '', statusId: 1, priorityId: 1 })
  })

  it('formData setter emits update:modelValue with createTaskAction shape', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { subject: 'New Task', statusId: 2 }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted[emitted.length - 1][0]
    expect(payload.actionType).toBe('createTaskAction')
    expect(payload.actions[0].actionType).toBe('addtask')
    expect(payload.actions[0].action).toBe('create_task')
    expect(payload.actions[0].subject).toBe('New Task')
    expect(payload.actions[0].statusId).toBe(2)
  })

  // --- onMounted ---

  it('onMounted emits output-change with model=task and type=record', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({ model: 'task', type: 'record' })
  })

  // --- fieldActionTypeMap with actual data in selectedAction ---

  it('fieldActionTypeMap returns {} when selectedAction has no fieldActionTypeMap', () => {
    const provide = buildProvide()
    provide.canvasContext.actionNodeSupportedActions = {
      taskAction: [
        {
          supportedGroupTypes: ['create_task'],
          // no fieldActionTypeMap
          fieldDetailsMap: {},
        },
      ],
    }
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })
})
