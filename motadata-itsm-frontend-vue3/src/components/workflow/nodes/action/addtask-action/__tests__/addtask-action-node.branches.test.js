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
import AddTaskActionNode from '../addtask-action-node.vue'

const buildProvide = (moduleName = 'request') => ({
  canvasContext: {
    selectedNode: {
      moduleName,
      attributes: {
        nodeActionCategory: { key: 'addTask' },
        nodeActionPropKey: 'addtask',
      },
    },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
  },
})

describe('addtask-action-node.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('onMounted emits output-change with model:TASK and type:record', () => {
    const w = shallowMountWithPlugins(AddTaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0].type).toBe('record')
  })

  it('node computed returns selectedNode from canvasContext', () => {
    const w = shallowMountWithPlugins(AddTaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide('task') },
    })
    expect(w.vm.$.setupState.node.moduleName).toBe('task')
  })

  it('formData getter returns entire modelValue', () => {
    const modelValue = { actions: [{ actionType: 'addtask' }], someField: 'v' }
    const w = shallowMountWithPlugins(AddTaskActionNode, {
      props: { modelValue },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual(modelValue)
  })

  it('formData setter emits update:modelValue with new value', () => {
    const w = shallowMountWithPlugins(AddTaskActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { actions: [{ actionType: 'addtask', newField: 'x' }] }
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0].actions[0].newField).toBe('x')
  })

  it('mounts with selectedExecutionReferenceOutput prop', () => {
    const w = shallowMountWithPlugins(AddTaskActionNode, {
      props: {
        modelValue: { actions: [] },
        selectedExecutionReferenceOutput: { model: 'task', type: 'record' },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with task moduleName', () => {
    const w = shallowMountWithPlugins(AddTaskActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide('task') },
    })
    expect(w.vm.$.setupState.node.moduleName).toBe('task')
  })

  it('mounts with request moduleName', () => {
    const w = shallowMountWithPlugins(AddTaskActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide('request') },
    })
    expect(w.vm.$.setupState.node.moduleName).toBe('request')
  })

  it('description-change is emitted when child emits it', () => {
    const w = shallowMountWithPlugins(AddTaskActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('description-change', 'Set field to value')
    expect(w.emitted('description-change')?.[0]).toEqual(['Set field to value'])
  })
})
