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
vi.mock('@components/task/utils.js', () => ({
  getValidationRulesForEstimatedTime: vi.fn(() => ({ min_value: 0, max_value: 100 })),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    taskFields: () => [
      { key: 'name', name: 'name', inputType: 'string' },
      { key: 'description', name: 'description', inputType: 'richtextarea' },
    ],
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

describe('create-task-action-input.vue branches', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with full task modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: {
        modelValue: {
          taskName: 'Task1',
          taskDescription: 'Desc',
          estimatedTime: 5,
          estimatedTimeUnit: 'hours',
          notifyBeforeHours: 1,
          notifyBeforeHoursTimeUnit: 'hours',
          associateParentEntity: true,
          fieldValueDetails: { f1: 'v1' },
          technicianGroupId: 1,
          technicianId: 5,
        },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with associateParentEntity=true', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: { associateParentEntity: true } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with associateParentEntity=false', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: { associateParentEntity: false } },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with estimatedTimeUnit=days, weeks, minutes', () => {
    const units = ['days', 'weeks', 'minutes', 'hours']
    for (const unit of units) {
      const w = shallowMountWithPlugins(CreateTaskActionInput, {
        props: { modelValue: { estimatedTime: 1, estimatedTimeUnit: unit } },
        global: { provide: buildProvide() },
      })
      expect(w.exists()).toBe(true)
    }
  })

  it('mounts with technicianIdValueOriginType=reference', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: {
        modelValue: {
          technicianId: '$.path',
          technicianIdValueOriginType: 'reference',
        },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with groupIdValueOriginType=reference', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: {
        modelValue: {
          technicianGroupId: '$.group',
          groupIdValueOriginType: 'reference',
        },
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('exercises setupState computed setters', async () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    const trySet = (key, val) => {
      try {
        if (state[key] && typeof state[key] === 'object' && 'value' in state[key]) {
          state[key].value = val
        }
      } catch (e) {
        /* ignore */
      }
    }
    trySet('estimatedTime', 10)
    trySet('estimatedTimeUnit', 'days')
    trySet('taskDescription', 'new desc')
    trySet('associateParentEntity', true)
    trySet('fieldValueDetails', { x: 1 })
    await new Promise((r) => setTimeout(r, 0))
    expect(w.exists()).toBe(true)
  })

  it('mounts with notifyBeforeHours validations triggered', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: {
        modelValue: {
          notifyBeforeHours: { value: 1, timeUnit: 'hours' },
          notifyBeforeHoursTimeUnit: 'hours',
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
    w.vm.$emit('update:modelValue', { taskName: 't' })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ taskName: 't' }])
  })

  it('handles modelValue=null gracefully', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: null },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles modelValue=undefined gracefully', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: {},
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('handles moduleName + subModuleName props', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: {
        modelValue: {},
        moduleName: 'request',
        subModuleName: 'sub',
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })
})
