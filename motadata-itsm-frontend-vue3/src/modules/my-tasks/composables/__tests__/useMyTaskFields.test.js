import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/constants', () => ({ default: { PROJECT: 'project' } }))
vi.mock('@/state/task/helpers', () => ({
  useTaskComputed: () => ({
    taskTypeOptions: ref([{ id: 9, systemName: 'Milestone' }]),
  }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ hasProjectRequesterLicense: ref(false) }),
}))

const mockCanAssignTask = vi.fn(() => true)
const mockCanUpdateTask = vi.fn(() => true)
const mockCanUpdateTaskPriority = vi.fn(() => true)
const mockCanUpdateTaskStatus = vi.fn(() => true)
vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({
    canAssignTask: (...a) => mockCanAssignTask(...a),
    canUpdateTask: (...a) => mockCanUpdateTask(...a),
    canUpdateTaskPriority: (...a) => mockCanUpdateTaskPriority(...a),
    canUpdateTaskStatus: (...a) => mockCanUpdateTaskStatus(...a),
  }),
}))

import { useMyTaskFields } from '@/modules/my-tasks/composables/useMyTaskFields'
import ReadonlyFieldValue from '@/components/detail-field-row/readonly-field-value.vue'

const ALL_SYSTEM_FIELDS = [
  'statusId',
  'priorityId',
  'taskTypeId',
  'groupId',
  'technicianId',
  'startTime',
  'endTime',
  'completion',
  'duration',
  'estimatedTime',
]

function makeProps(overrides = {}) {
  return {
    resource: {},
    disabled: false,
    allowedSystemFields: ALL_SYSTEM_FIELDS,
    singleFieldRulesStateFn: () => ({}),
    ...overrides,
  }
}

function makeApi(props, opts = {}) {
  return useMyTaskFields(props, {
    emit: vi.fn(),
    searchQuery: ref(''),
    ...opts,
  })
}

function allVisibleKeys(api) {
  return api.fieldKeys.value
}

describe('useMyTaskFields — editable picker fields stay editable', () => {
  it('statusId renders the real FlotoStatusPicker, not a read-only value', () => {
    const api = makeApi(makeProps({ resource: { statusId: 2 } }))
    expect(api.fieldComponent('statusId')).toBe('FlotoStatusPicker')
    const p = api.fieldProps('statusId')
    expect(p.moduleName).toBe('task')
    expect(p.modelValue).toBe(2)
  })

  it('statusId onUpdate:modelValue routes through handleFieldChange', () => {
    const emit = vi.fn()
    const api = makeApi(makeProps(), { emit })
    api.fieldProps('statusId')['onUpdate:modelValue'](5)
    expect(emit).toHaveBeenCalledWith('update:modelValue', { statusId: 5 })
  })

  it('statusId is disabled when canUpdateTaskStatus is false', () => {
    mockCanUpdateTaskStatus.mockReturnValueOnce(false)
    const api = makeApi(makeProps())
    expect(api.fieldProps('statusId').disabled).toBe(true)
  })

  it('priorityId renders FlotoPriorityPicker', () => {
    const api = makeApi(makeProps({ resource: { priorityId: 3 } }))
    expect(api.fieldComponent('priorityId')).toBe('FlotoPriorityPicker')
    expect(api.fieldProps('priorityId').modelValue).toBe(3)
  })

  it('taskTypeId is disabled for a project milestone task', () => {
    const api = makeApi(makeProps({ resource: { moduleName: 'project', taskTypeId: 9 } }))
    expect(api.fieldProps('taskTypeId').disabled).toBe(true)
  })

  it('taskTypeId is not disabled by milestone logic for a non-milestone task', () => {
    const api = makeApi(makeProps({ resource: { moduleName: 'project', taskTypeId: 1 } }))
    expect(api.fieldProps('taskTypeId').disabled).toBe(false)
  })

  it('groupId uses FlotoTechnicianGroupPicker by default', () => {
    const api = makeApi(makeProps())
    expect(api.fieldComponent('groupId')).toBe('FlotoTechnicianGroupPicker')
  })

  it('groupId swaps to FlotoUserGroupPicker for a project task with requester license', async () => {
    vi.resetModules()
    vi.doMock('@/state/license/helpers', () => ({
      useLicenseComputed: () => ({ hasProjectRequesterLicense: ref(true) }),
    }))
    const { useMyTaskFields: freshUseMyTaskFields } =
      await import('@/modules/my-tasks/composables/useMyTaskFields')
    const api = freshUseMyTaskFields(makeProps({ resource: { moduleName: 'project' } }), {
      emit: vi.fn(),
      searchQuery: ref(''),
    })
    expect(api.fieldComponent('groupId')).toBe('FlotoUserGroupPicker')
    vi.doUnmock('@/state/license/helpers')
  })

  it('technicianId uses FlotoTechnicianPicker and keeps unassigned selectable', () => {
    const api = makeApi(makeProps({ resource: { technicianId: 7 } }))
    expect(api.fieldComponent('technicianId')).toBe('FlotoTechnicianPicker')
    expect(api.fieldProps('technicianId').keepUnassigned).toBe(true)
    expect(api.fieldProps('technicianId').modelValue).toBe(7)
  })
})

describe('useMyTaskFields — read-only start/end date', () => {
  it('renders a plain read-only range, not a picker', () => {
    const api = makeApi(makeProps({ resource: { timeRange: { startTime: 100, endTime: 200 } } }))
    expect(api.fieldComponent('startEndDate')).toBe(ReadonlyFieldValue)
    expect(api.fieldProps('startEndDate').text).toBe('dt:100 - dt:200')
  })

  it('falls back to --- when neither date is set', () => {
    const api = makeApi(makeProps({ resource: { timeRange: {} } }))
    expect(api.fieldProps('startEndDate').text).toBe('---')
  })
})

describe('useMyTaskFields — Project-only fields (ported from tags-row.vue)', () => {
  it('are hidden for a non-Project task', () => {
    const api = makeApi(makeProps({ resource: { moduleName: 'request' } }))
    expect(allVisibleKeys(api)).not.toContain('completion')
    expect(allVisibleKeys(api)).not.toContain('duration')
    expect(allVisibleKeys(api)).not.toContain('estimatedTime')
  })

  it('are shown for a Project task with matching text to tags-row.vue', () => {
    const api = makeApi(
      makeProps({
        resource: {
          moduleName: 'project',
          completion: 40,
          duration: 3,
          estimatedTime: 2,
          estimatedTimeUnit: 'hours',
        },
      })
    )
    expect(allVisibleKeys(api)).toEqual(
      expect.arrayContaining(['completion', 'duration', 'estimatedTime'])
    )
    expect(api.fieldProps('completion').text).toBe('40 %')
    expect(api.fieldProps('estimatedTime').text).toBe('2 hours')
  })
})

describe('useMyTaskFields — allowedSystemFields gating (portal field access)', () => {
  it('hides a field entirely when it is not in allowedSystemFields', () => {
    const api = makeApi(makeProps({ allowedSystemFields: ['statusId'] }))
    expect(allVisibleKeys(api)).toEqual(['statusId'])
  })
})

describe('useMyTaskFields — search', () => {
  it('filters by label, case-insensitively', () => {
    const api = makeApi(makeProps(), { searchQuery: ref('PRIOR') })
    expect(allVisibleKeys(api)).toEqual(['priorityId'])
  })

  it('keeps FIELD_DEFS order when no query is set', () => {
    const api = makeApi(makeProps())
    expect(allVisibleKeys(api)).toEqual([
      'statusId',
      'priorityId',
      'taskTypeId',
      'groupId',
      'technicianId',
      'startEndDate',
    ])
  })
})
