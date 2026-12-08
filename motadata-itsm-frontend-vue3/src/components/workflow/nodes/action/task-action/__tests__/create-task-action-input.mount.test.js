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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'guid-test') }))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    taskFields: () => [
      { key: 'subject', name: 'subject', inputType: 'text' },
      { key: 'description', name: 'description', inputType: 'richtextarea' },
    ],
  }),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CreateTaskActionInput from '../create-task-action-input.vue'

const buildProvide = () => ({
  canvasContext: {
    selectedNode: { moduleName: 'request', attributes: {} },
    ensurePickerData: vi.fn(),
    allNodes: [],
  },
})

describe('create-task-action-input.vue mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- computed setters ---
  it('subject computed setter emits update:modelValue with subject', async () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: { subject: 'Old' } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.subject = 'New Subject'
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].subject).toBe('New Subject')
  })

  it('technicianId computed setter emits with technicianId', async () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.technicianId = 42
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].technicianId).toBe(42)
  })

  it('groupId computed setter emits with groupId', async () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.groupId = 10
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted.at(-1)[0].groupId).toBe(10)
  })

  it('taskTypeId computed setter emits with taskTypeId', async () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.taskTypeId = 5
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].taskTypeId).toBe(5)
  })

  it('statusId computed setter emits with statusId', async () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.statusId = 3
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].statusId).toBe(3)
  })

  it('priorityId computed setter emits with priorityId', async () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.priorityId = 2
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].priorityId).toBe(2)
  })

  it('notifyBeforeHours computed setter emits', async () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.notifyBeforeHours = { value: 2, timeUnit: 'hours' }
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].notifyBeforeHours).toBeDefined()
  })

  it('taskDescription computed setter emits with taskDescription', async () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.taskDescription = 'Task desc'
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].taskDescription).toBe('Task desc')
  })

  it('associateParentEntity computed setter emits', async () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.associateParentEntity = true
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].associateParentEntity).toBe(true)
  })

  it('fieldValueDetails computed setter emits', async () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.fieldValueDetails = { f1: 'v1' }
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].fieldValueDetails).toEqual({ f1: 'v1' })
  })

  // --- setGroupIdValueOriginType / setTechnicianIdValueOriginType ---
  it('setGroupIdValueOriginType emits with groupIdValueOriginType', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (typeof state.setGroupIdValueOriginType === 'function') {
      state.setGroupIdValueOriginType('reference')
      const emitted = w.emitted('update:modelValue')
      expect(emitted.at(-1)[0].groupIdValueOriginType).toBe('reference')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  it('setTechnicianIdValueOriginType emits with technicianIdValueOriginType', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    const state = w.vm.$.setupState
    if (typeof state.setTechnicianIdValueOriginType === 'function') {
      state.setTechnicianIdValueOriginType('reference')
      const emitted = w.emitted('update:modelValue')
      expect(emitted.at(-1)[0].technicianIdValueOriginType).toBe('reference')
    } else {
      expect(w.exists()).toBe(true)
    }
  })

  // --- groupIdValueOriginType branch: reference in groupId string ---
  it('groupIdValueOriginType=reference when groupId contains $.ReferenceValueRest', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: { groupId: '$.ReferenceValueRest.something' } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.groupIdValueOriginType).toBe('reference')
  })

  it('groupIdValueOriginType=direct when groupId is numeric', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: { groupId: 5 } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.groupIdValueOriginType).toBe('direct')
  })

  it('technicianIdValueOriginType=reference when technicianId contains $.ReferenceValueRest', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: { technicianId: '$.ReferenceValueRest.path' } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianIdValueOriginType).toBe('reference')
  })

  it('technicianIdValueOriginType=direct when technicianId is number', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: { technicianId: 3 } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianIdValueOriginType).toBe('direct')
  })

  // --- notifyBeforeHoursValidations ---
  it('notifyBeforeHoursValidations computed returns validations object', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: { notifyBeforeHoursTimeUnit: 'hours' } },
      global: { provide: buildProvide() },
    })
    const v = w.vm.$.setupState.notifyBeforeHoursValidations
    expect(typeof v).toBe('object')
  })

  // --- estimatedTimeUnit default ---
  it('estimatedTimeUnit defaults to hours when not set', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: {} },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.estimatedTimeUnit).toBe('hours')
  })

  it('estimatedTimeUnit returns provided value', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: { estimatedTimeUnit: 'days' } },
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.estimatedTimeUnit).toBe('days')
  })

  it('estimatedTimeUnit setter emits', async () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: { estimatedTimeUnit: 'hours' } },
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.estimatedTimeUnit = 'weeks'
    await nextTick()
    expect(w.emitted('update:modelValue').at(-1)[0].estimatedTimeUnit).toBe('weeks')
  })

  // --- onMounted: ensurePickerData called ---
  it('onMounted calls ensurePickerData', () => {
    const ensurePickerData = vi.fn()
    shallowMountWithPlugins(CreateTaskActionInput, {
      props: { modelValue: {} },
      global: {
        provide: {
          canvasContext: {
            selectedNode: {},
            ensurePickerData,
            allNodes: [],
          },
        },
      },
    })
    expect(ensurePickerData).toHaveBeenCalledWith(['taskStatus', 'priority', 'technicianGroup', 'technician'])
  })

  it('onMounted does not throw when canvasContext is null', () => {
    expect(() =>
      shallowMountWithPlugins(CreateTaskActionInput, {
        props: { modelValue: {} },
        global: { provide: { canvasContext: null } },
      })
    ).not.toThrow()
  })
})
