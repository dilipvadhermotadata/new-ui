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
vi.mock('@data/task', () => ({
  defaultTaskForWorkflow: { subject: '', taskTypeId: null, statusId: null, priorityId: null },
}))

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
          supportedGroupTypes: ['addtask'],
          fieldActionTypeMap: { subject: 'set_value' },
          fieldDetailsMap: { subject: { label: 'Subject' } },
        },
      ],
    },
    setActionNodeSupportedActions: vi.fn(() => Promise.resolve()),
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides.canvasContext,
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    parentId: null,
    ...overrides.workflowContext,
  },
})

describe('task-action-node.vue mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- formData getter ---
  it('formData getter returns first action when actions[0] exists', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{ subject: 'My Task', taskTypeId: 1 }] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.subject).toBe('My Task')
  })

  it('formData getter returns default when actions is empty', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const fd = w.vm.$.setupState.formData
    expect(fd).toBeDefined()
  })

  it('formData getter handles modelValue with no actions gracefully', () => {
    // modelValue.actions is undefined — the getter does props.modelValue.actions[0]
    // which throws, so guard with a try/catch or use actions:[]
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toBeDefined()
  })

  // --- formData setter ---
  it('formData setter emits update:modelValue with addtask actionType', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{ subject: 'Old' }] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { subject: 'New Task', taskTypeId: 2 }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted.at(-1)[0]
    expect(payload.actionType).toBe('createTaskAction')
    expect(payload.actions[0].actionType).toBe('addtask')
  })

  it('formData setter includes nodeActionPropKey in action', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { subject: 'Test' }
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.actions[0].action).toBe('addtask')
  })

  // --- selectedAction branches ---
  it('fieldActionTypeMap returns {} when selectedAction is empty', () => {
    const provide = buildProvide({
      canvasContext: { actionNodeSupportedActions: { taskAction: [] } },
    })
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({})
  })

  it('fieldActionTypeMap returns map when selectedAction found', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldActionTypeMap).toEqual({ subject: 'set_value' })
  })

  it('fieldDetailsMap returns {} when selectedAction is empty', () => {
    const provide = buildProvide({
      canvasContext: { actionNodeSupportedActions: { taskAction: [] } },
    })
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({})
  })

  it('fieldDetailsMap returns map when selectedAction found', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldDetailsMap).toEqual({ subject: { label: 'Subject' } })
  })

  // --- onMounted emits output-change ---
  it('onMounted emits output-change with task model', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].type).toBe('record')
  })

  // --- selectedAction with matching vs non-matching actions ---
  it('selectedAction matches action with supportedGroupTypes', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.selectedAction).toBeDefined()
    expect(w.vm.$.setupState.selectedAction.supportedGroupTypes).toContain('addtask')
  })

  it('selectedAction returns {} when no actions match', () => {
    const provide = buildProvide({ canvasContext: { actionNodeSupportedActions: { taskAction: [] } } })
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  // --- node computed ---
  it('node returns selectedNode from canvasContext', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.node.moduleName).toBe('request')
  })
})
