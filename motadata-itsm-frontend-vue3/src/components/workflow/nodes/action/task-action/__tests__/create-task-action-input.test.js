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
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    taskFields: () => [],
  }),
}))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-1') }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CreateTaskActionInput from '../create-task-action-input.vue'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: {
      moduleName: 'request',
      attributes: {
        nodeActionCategory: { key: 'someAction' },
        nodeActionPropKey: 'some_key',
      },
    },
    actionNodeSupportedActions: {},
    setActionNodeSupportedActions: vi.fn(() => Promise.resolve()),
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: {
    workflow: { moduleName: 'request' },
    subModuleName: '',
    parentId: null,
  },
})

describe('create-task-action-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue undefined', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: {},
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with empty modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with full modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: {
        modelValue: {
          title: 'Task title',
          description: 'Task description',
          taskTypeId: 1,
        },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { title: 'X' })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ title: 'X' }])
  })
})
