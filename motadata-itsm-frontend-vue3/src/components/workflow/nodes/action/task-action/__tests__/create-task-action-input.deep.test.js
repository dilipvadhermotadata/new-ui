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
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'create-task-guid') }))
vi.mock('@components/task/utils.js', () => ({
  getValidationRulesForEstimatedTime: vi.fn((unit) => ({ min: 0, unit })),
}))
vi.mock('@/state/form', () => ({
  useFormComputed: vi.fn(() => ({ taskFields: vi.fn(() => []) })),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CreateTaskActionInput from '../create-task-action-input.vue'
import { getValidationRulesForEstimatedTime } from '@components/task/utils.js'

const buildProvide = (overrides = {}) => ({
  canvasContext: {
    selectedNode: { moduleName: 'request', attributes: {} },
    ensurePickerData: vi.fn(),
    allNodes: [],
    ...overrides,
  },
  workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
})

const baseProps = (overrides = {}) => ({
  modelValue: {},
  ...overrides,
})

describe('create-task-action-input.vue (deep)', () => {
  beforeEach(() => vi.clearAllMocks())

  // --- onMounted ensurePickerData ---

  it('onMounted calls ensurePickerData with required pickers', () => {
    const provide = buildProvide()
    shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps(),
      global: { provide },
    })
    expect(provide.canvasContext.ensurePickerData).toHaveBeenCalledWith([
      'taskStatus', 'priority', 'technicianGroup', 'technician',
    ])
  })

  it('does not throw when ensurePickerData absent', () => {
    const provide = {
      canvasContext: { selectedNode: { moduleName: 'request', attributes: {} } },
      workflowContext: { workflow: { moduleName: 'request' }, subModuleName: '' },
    }
    expect(() =>
      shallowMountWithPlugins(CreateTaskActionInput, {
        props: baseProps(),
        global: { provide },
      })
    ).not.toThrow()
  })

  // --- groupIdValueOriginType ---

  it('groupIdValueOriginType returns explicit value', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: { groupIdValueOriginType: 'reference' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.groupIdValueOriginType).toBe('reference')
  })

  it('groupIdValueOriginType detects reference from string', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: { groupId: '$.ReferenceValueRest.group' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.groupIdValueOriginType).toBe('reference')
  })

  it('groupIdValueOriginType defaults to direct', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.groupIdValueOriginType).toBe('direct')
  })

  // --- setGroupIdValueOriginType ---

  it('setGroupIdValueOriginType emits update:modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.setGroupIdValueOriginType('reference')
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ groupIdValueOriginType: 'reference' })
  })

  // --- technicianIdValueOriginType ---

  it('technicianIdValueOriginType returns explicit value', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: { technicianIdValueOriginType: 'reference' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianIdValueOriginType).toBe('reference')
  })

  it('technicianIdValueOriginType detects reference from string', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: { technicianId: '$.ReferenceValueRest.tech' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianIdValueOriginType).toBe('reference')
  })

  it('technicianIdValueOriginType defaults to direct', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianIdValueOriginType).toBe('direct')
  })

  // --- setTechnicianIdValueOriginType ---

  it('setTechnicianIdValueOriginType emits update:modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.setTechnicianIdValueOriginType('reference')
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ technicianIdValueOriginType: 'reference' })
  })

  // --- subject computed ---

  it('subject getter reads modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: { subject: 'My task' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.subject).toBe('My task')
  })

  it('subject setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.subject = 'Fix bug'
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ subject: 'Fix bug' })
  })

  // --- technicianId computed ---

  it('technicianId getter reads modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: { technicianId: 5 } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.technicianId).toBe(5)
  })

  it('technicianId setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.technicianId = 9
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ technicianId: 9 })
  })

  // --- groupId computed ---

  it('groupId getter reads modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: { groupId: 3 } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.groupId).toBe(3)
  })

  it('groupId setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.groupId = 7
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ groupId: 7 })
  })

  // --- taskTypeId computed ---

  it('taskTypeId getter reads modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: { taskTypeId: 2 } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.taskTypeId).toBe(2)
  })

  it('taskTypeId setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.taskTypeId = 4
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ taskTypeId: 4 })
  })

  // --- statusId computed ---

  it('statusId getter reads modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: { statusId: 1 } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.statusId).toBe(1)
  })

  it('statusId setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.statusId = 3
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ statusId: 3 })
  })

  // --- priorityId computed ---

  it('priorityId getter reads modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: { priorityId: 2 } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.priorityId).toBe(2)
  })

  it('priorityId setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.priorityId = 4
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ priorityId: 4 })
  })

  // --- notifyBeforeHours computed ---

  it('notifyBeforeHours getter reads modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: { notifyBeforeHours: 2 } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.notifyBeforeHours).toBe(2)
  })

  it('notifyBeforeHours setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.notifyBeforeHours = 3
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ notifyBeforeHours: 3 })
  })

  // --- notifyBeforeHoursTimeUnit computed ---

  it('notifyBeforeHoursTimeUnit defaults to hours', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.notifyBeforeHoursTimeUnit).toBe('hours')
  })

  it('notifyBeforeHoursTimeUnit reads modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: { notifyBeforeHoursTimeUnit: 'days' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.notifyBeforeHoursTimeUnit).toBe('days')
  })

  it('notifyBeforeHoursTimeUnit setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.notifyBeforeHoursTimeUnit = 'minutes'
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ notifyBeforeHoursTimeUnit: 'minutes' })
  })

  // --- estimatedTime computed ---

  it('estimatedTime getter reads modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: { estimatedTime: 4 } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.estimatedTime).toBe(4)
  })

  it('estimatedTime setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.estimatedTime = 8
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ estimatedTime: 8 })
  })

  // --- estimatedTimeUnit computed ---

  it('estimatedTimeUnit defaults to hours', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.estimatedTimeUnit).toBe('hours')
  })

  it('estimatedTimeUnit reads from modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: { estimatedTimeUnit: 'minutes' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.estimatedTimeUnit).toBe('minutes')
  })

  it('estimatedTimeUnit setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.estimatedTimeUnit = 'minutes'
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ estimatedTimeUnit: 'minutes' })
  })

  // --- taskDescription computed ---

  it('taskDescription getter reads modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: { taskDescription: '<p>desc</p>' } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.taskDescription).toBe('<p>desc</p>')
  })

  it('taskDescription setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.taskDescription = '<p>new</p>'
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ taskDescription: '<p>new</p>' })
  })

  // --- associateParentEntity computed ---

  it('associateParentEntity getter reads modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: { associateParentEntity: true } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.associateParentEntity).toBe(true)
  })

  it('associateParentEntity setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.associateParentEntity = true
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ associateParentEntity: true })
  })

  // --- notifyBeforeHoursValidations ---

  it('notifyBeforeHoursValidations calls getValidationRulesForEstimatedTime with timeUnit', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: { notifyBeforeHoursTimeUnit: 'days' } }),
      global: { provide: buildProvide() },
    })
    const validations = w.vm.$.setupState.notifyBeforeHoursValidations
    expect(getValidationRulesForEstimatedTime).toHaveBeenCalledWith('days')
    expect(validations).toMatchObject({ unit: 'days' })
  })

  it('notifyBeforeHoursValidations uses default hours when unit not set', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    const validations = w.vm.$.setupState.notifyBeforeHoursValidations
    expect(getValidationRulesForEstimatedTime).toHaveBeenCalledWith('hours')
    expect(validations).toMatchObject({ unit: 'hours' })
  })

  // --- fieldValueDetails computed ---

  it('fieldValueDetails getter reads modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: { fieldValueDetails: { f1: 'v1' } } }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.fieldValueDetails).toEqual({ f1: 'v1' })
  })

  it('fieldValueDetails setter emits update:modelValue', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: {} }),
      global: { provide: buildProvide() },
    })
    w.vm.$.setupState.fieldValueDetails = { f1: 'new' }
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ fieldValueDetails: { f1: 'new' } })
  })

  // --- customFields computed ---

  it('customFields calls formState.taskFields()', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps(),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.customFields).toEqual([])
  })

  // --- null modelValue ---

  it('handles null modelValue for all getters', () => {
    const w = shallowMountWithPlugins(CreateTaskActionInput, {
      props: baseProps({ modelValue: null }),
      global: { provide: buildProvide() },
    })
    expect(w.vm.$.setupState.subject).toBeUndefined()
    expect(w.vm.$.setupState.technicianId).toBeUndefined()
    expect(w.vm.$.setupState.groupId).toBeUndefined()
    expect(w.vm.$.setupState.statusId).toBeUndefined()
    expect(w.vm.$.setupState.priorityId).toBeUndefined()
    expect(w.vm.$.setupState.estimatedTimeUnit).toBe('hours')
    expect(w.vm.$.setupState.notifyBeforeHoursTimeUnit).toBe('hours')
  })
})
