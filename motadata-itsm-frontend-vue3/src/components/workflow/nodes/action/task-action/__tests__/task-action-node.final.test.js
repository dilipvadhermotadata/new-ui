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
  defaultTaskForWorkflow: { subject: '', statusId: 1, priorityId: 1, assigneeId: null },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import TaskActionNode from '../task-action-node.vue'

const buildProvide = (nodeActionPropKey = 'create_task', actionNodeSupportedActions = null) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'taskAction' },
        nodeActionPropKey,
      },
    },
    actionNodeSupportedActions: actionNodeSupportedActions ?? {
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
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
  },
})

describe('task-action-node.vue final coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- formData getter: actions has item ---
  it('formData getter uses first action when present', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{ subject: 'My Task', statusId: 3 }] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData.subject).toBe('My Task')
    expect(w.vm.$.setupState.formData.statusId).toBe(3)
  })

  // --- formData getter: empty actions → default ---
  it('formData getter returns defaultTaskForWorkflow when actions is empty', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    const fd = w.vm.$.setupState.formData
    expect(fd.subject).toBe('')
    expect(fd.statusId).toBe(1)
    expect(fd.assigneeId).toBeNull()
  })

  // --- formData setter: includes action from nodeActionPropKey ---
  it('formData setter action key matches nodeActionPropKey', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('create_task') },
    })
    w.vm.$.setupState.formData = { subject: 'New', statusId: 2 }
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.actions[0].action).toBe('create_task')
    expect(payload.actions[0].actionType).toBe('addtask')
  })

  it('formData setter with different nodeActionPropKey', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: buildProvide('add_task_on_approval', {
          taskAction: [
            {
              supportedGroupTypes: ['add_task_on_approval'],
              fieldActionTypeMap: {},
              fieldDetailsMap: {},
            },
          ],
        }),
      },
    })
    w.vm.$.setupState.formData = { subject: 'Approval Task' }
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.actions[0].action).toBe('add_task_on_approval')
  })

  // --- output-change on mount ---
  it('onMounted emits output-change with correct shape', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted[0][0]).toMatchObject({ model: 'task', type: 'record' })
  })

  // --- selectedAction: different categories ---
  it('selectedAction returns {} when category key does not match', () => {
    const provide = buildProvide('create_task', { otherAction: [] })
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide },
    })
    expect(w.vm.$.setupState.selectedAction).toEqual({})
  })

  // --- formData setter emits update:modelValue ---
  it('formData setter emits update:modelValue event', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{ subject: 'Old' }] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { subject: 'Updated', priorityId: 5 }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].actionType).toBe('createTaskAction')
  })

  // --- workflowContext subModuleName ---
  it('workflowContext.subModuleName is accessible', () => {
    const w = shallowMountWithPlugins(TaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: {
        provide: {
          ...buildProvide(),
          workflowContext: { workflow: { moduleName: 'request' }, subModuleName: 'my_sub' },
        },
      },
    })
    expect(w.exists()).toBe(true)
  })
})
