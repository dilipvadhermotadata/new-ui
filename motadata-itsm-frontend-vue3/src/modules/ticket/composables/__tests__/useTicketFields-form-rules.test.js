import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/msp-config', () => ({
  useMspConfigComputed: () => ({ enableMsp: ref(false) }),
}))
vi.mock('@/components/detail-field-row/readonly-field-value.vue', () => ({ default: {} }))
vi.mock('@/components/sla-name.vue', () => ({ default: {} }))
vi.mock('@/components/data-picker/vendor-picker.vue', () => ({ default: {} }))
vi.mock('@/components/data-picker/company-picker.vue', () => ({ default: {} }))
vi.mock('@/components/data-picker/release-risk-type-picker.vue', () => ({ default: {} }))
vi.mock('@/components/data-picker/release-reason-type-picker.vue', () => ({ default: {} }))
vi.mock('@/components/data-picker/release-type-picker.vue', () => ({ default: {} }))
vi.mock('@/components/data-picker/messenger-app-config-picker.vue', () => ({ default: {} }))

import { useTicketFields } from '@/modules/ticket/composables/useTicketFields'

// The pre-v2 primary-row.vue bound every one of these to the field's rule
// state; the v2 sidebar dropped them for status, priority, group and assignee.
function setup({ rules = {}, required = [], moduleName = 'request', disabled = false } = {}) {
  const props = {
    moduleName,
    disabled,
    isTicketClosed: false,
    changeStage: undefined,
    resource: { id: 1 },
    modelValue: { statusId: 9, priorityId: 1, technicianId: 0, groupId: 0 },
    hiddenFields: [],
    allowedFields: undefined,
    isRequiredFn: (key) => required.includes(key),
    singleFieldRulesStateFn: (key) => rules[key] || {},
  }
  return useTicketFields(props, {
    emit: vi.fn(),
    searchQuery: ref(''),
    fieldFilter: ref('all'),
    isPinned: () => false,
    suggestedCategoryId: ref(undefined),
  })
}

describe('useTicketFields — form rules on status / priority / group / assignee', () => {
  it('disables the request status picker when a rule disables statusId', () => {
    const { fieldProps } = setup({ rules: { statusId: { disable: true } } })
    expect(fieldProps('status').disabled).toBe(true)
  })

  it('keeps the request status picker editable without a rule', () => {
    const { fieldProps } = setup()
    expect(fieldProps('status').disabled).toBe(false)
  })

  it('applies disable and hidden/visible options to priority', () => {
    const { fieldProps } = setup({
      rules: { priorityId: { disable: true, hiddenOptionsKeys: [4], visibleOptionsKeys: [1] } },
    })
    const p = fieldProps('priority')
    expect(p.disabled).toBe(true)
    expect(p.hiddenOptionsKeys).toEqual([4])
    expect(p.visibleOptionsKeys).toEqual([1])
  })

  it('applies disable, options and mandatory selection to technician group', () => {
    const { fieldProps } = setup({
      rules: { groupId: { disable: true, hiddenOptionsKeys: [7] } },
      required: ['groupId'],
    })
    const p = fieldProps('group')
    expect(p.disabled).toBe(true)
    expect(p.hiddenOptionsKeys).toEqual([7])
    expect(p.mandatorySelection).toBe(true)
  })

  it('applies disable, mandatory selection and filter data to assignee', () => {
    const filterData = { userField: 'departmentId', requestField: 'departmentId' }
    const { fieldProps } = setup({
      rules: { technicianId: { disable: true, filterData } },
      required: ['technicianId'],
    })
    const p = fieldProps('assignee')
    expect(p.disabled).toBe(true)
    expect(p.mandatorySelection).toBe(true)
    expect(p['filter-data']).toEqual(filterData)
  })

  it('still disables everything when the ticket itself is disabled', () => {
    const { fieldProps } = setup({ disabled: true })
    expect(fieldProps('priority').disabled).toBe(true)
    expect(fieldProps('group').disabled).toBe(true)
    expect(fieldProps('assignee').disabled).toBe(true)
  })
})

describe('useTicketFields — problem fields', () => {
  it('applies disable and hidden/visible options to nature of problem', () => {
    const { fieldProps } = setup({
      moduleName: 'problem',
      rules: {
        natureOfProblem: {
          disable: true,
          hiddenOptionsKeys: ['reactive'],
          visibleOptionsKeys: ['proactive'],
        },
      },
    })
    const p = fieldProps('natureOfProblem')
    expect(p.disabled).toBe(true)
    expect(p.hiddenOptionsKeys).toEqual(['reactive'])
    expect(p.visibleOptionsKeys).toEqual(['proactive'])
  })

  it('applies disable to known error', () => {
    const { fieldProps } = setup({
      moduleName: 'problem',
      rules: { knownError: { disable: true } },
    })
    expect(fieldProps('knownError').disabled).toBe(true)
  })

  it('keeps nature of problem and known error editable without a rule', () => {
    const { fieldProps } = setup({ moduleName: 'problem' })
    expect(fieldProps('natureOfProblem').disabled).toBe(false)
    expect(fieldProps('knownError').disabled).toBe(false)
  })
})

describe('useTicketFields — change technician roles', () => {
  it('blocks the Unassigned option on a required implementer, manager and reviewer', () => {
    const { fieldProps } = setup({
      moduleName: 'change',
      required: ['changeImplementor', 'changeManager', 'changeReviewer'],
    })
    expect(fieldProps('changeImplementor').mandatorySelection).toBe(true)
    expect(fieldProps('changeManager').mandatorySelection).toBe(true)
    expect(fieldProps('changeReviewer').mandatorySelection).toBe(true)
  })

  it('leaves the roles clearable when not required', () => {
    const { fieldProps } = setup({ moduleName: 'change' })
    expect(fieldProps('changeImplementor').mandatorySelection).toBe(false)
  })
})

describe('useTicketFields — isFieldRequired', () => {
  it('marks a field required by a rule or the form', () => {
    const { isFieldRequired } = setup({ required: ['departmentId', 'groupId'] })
    expect(isFieldRequired('department')).toBe(true)
    expect(isFieldRequired('group')).toBe(true)
    expect(isFieldRequired('location')).toBe(false)
  })

  it('marks status, priority, urgency and impact only when a form rule mandates them', () => {
    // isRequiredFn folds in form-rule `mandatory`; here priority/impact are mandated.
    const { isFieldRequired } = setup({ required: ['priorityId', 'impactId'] })
    expect(isFieldRequired('status')).toBe(false)
    expect(isFieldRequired('priority')).toBe(true)
    expect(isFieldRequired('urgency')).toBe(false)
    expect(isFieldRequired('impact')).toBe(true)
  })

  it('returns false for keys without a value field', () => {
    const { isFieldRequired } = setup({ required: ['anything'] })
    expect(isFieldRequired('unknownKey')).toBe(false)
  })
})
