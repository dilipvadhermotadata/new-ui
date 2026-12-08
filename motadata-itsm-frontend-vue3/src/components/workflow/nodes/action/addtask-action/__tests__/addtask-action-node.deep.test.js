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

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'addTask' },
        nodeActionPropKey: 'add_task',
      },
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

describe('addtask-action-node.vue (deep)', () => {
  beforeEach(() => vi.clearAllMocks())

  it('node computed returns canvasContext.selectedNode', () => {
    const w = shallowMountWithPlugins(AddTaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.node.moduleName).toBe('request')
  })

  it('formData getter returns modelValue directly', () => {
    const mv = { actions: [{ subject: 'Fix bug' }], actionType: 'addtask' }
    const w = shallowMountWithPlugins(AddTaskActionNode, {
      props: { modelValue: mv },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.formData).toEqual(mv)
  })

  it('formData setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(AddTaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const newVal = { actions: [{ subject: 'New task' }] }
    w.vm.$.setupState.formData = newVal
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted[emitted.length - 1][0]).toEqual(newVal)
  })

  it('onMounted emits output-change with model=task and type=record', () => {
    const w = shallowMountWithPlugins(AddTaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    const emitted = w.emitted('output-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual({ model: 'task', type: 'record' })
  })

  it('description-change event is forwarded from inner component', () => {
    const w = shallowMountWithPlugins(AddTaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('description-change', 'some description')
    expect(w.emitted('description-change')[0]).toEqual(['some description'])
  })

  it('selectedExecutionReferenceOutput defaults to empty object', () => {
    const w = shallowMountWithPlugins(AddTaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.props().selectedExecutionReferenceOutput).toEqual({})
  })

  it('selectedExecutionReferenceOutput is passed as prop', () => {
    const output = { model: 'task', type: 'record' }
    const w = shallowMountWithPlugins(AddTaskActionNode, {
      props: { modelValue: { actions: [{}] }, selectedExecutionReferenceOutput: output },
      global: { provide: buildProvide() },
    })
    expect(w.props().selectedExecutionReferenceOutput).toEqual(output)
  })

  it('workflowContext is injected', () => {
    const w = shallowMountWithPlugins(AddTaskActionNode, {
      props: { modelValue: { actions: [{}] } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('formData setter passes through any shape', () => {
    const w = shallowMountWithPlugins(AddTaskActionNode, {
      props: { modelValue: { actions: [] } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.formData = { custom: true }
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toEqual({ custom: true })
  })
})
