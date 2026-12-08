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
import AddTaskActionInput from '../addtask-action-input.vue'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: { moduleName: 'request', attributes: {} },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

describe('addtask-action-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: { modelValue: {}, moduleName: 'request' },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with full modelValue', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: {
        modelValue: { name: 'Task', estimatedTime: { value: 1, timeUnit: 'hours' } },
        moduleName: 'request',
      },
      global: { provide: buildProvide() },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: { modelValue: {}, moduleName: 'request' },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('update:modelValue', { name: 'New' })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ name: 'New' }])
  })

  it('emits description-change', () => {
    const w = shallowMountWithPlugins(AddTaskActionInput, {
      props: { modelValue: {}, moduleName: 'request' },
      global: { provide: buildProvide() },
    })
    w.vm.$emit('description-change', 'd')
    expect(w.emitted('description-change')[0]).toEqual(['d'])
  })
})
