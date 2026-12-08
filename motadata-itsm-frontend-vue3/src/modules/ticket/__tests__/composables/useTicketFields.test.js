import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/msp-config', () => ({
  useMspConfigComputed: () => ({ enableMsp: { value: false } }),
}))
vi.mock('@/utils/status', () => ({
  stageConstants: {
    APPROVAL: 'approval',
    REVIEW: 'review',
    BUILD: 'build',
    TESTING: 'testing',
    DEPLOYMENT: 'deployment',
    PLANNING: 'planning',
  },
  changeStages: () => [{ text: 'Planning', key: 'planning' }],
  releaseStages: () => [{ text: 'Planning', key: 'planning' }],
  ticketStageLabel: (moduleName, stageKey) =>
    stageKey === 'planning' ? 'Planning' : stageKey || '',
}))
vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    SERVICE_CATALOG: 'service_catalog',
  },
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ta:${v}` }))
vi.mock('@/filters/duration', () => ({ default: (v) => `dur:${v}` }))

import { useTicketFields } from '@/modules/ticket/composables/useTicketFields'

function makeProps(overrides = {}) {
  return {
    moduleName: 'request',
    modelValue: {},
    resource: {},
    disabled: false,
    changeStage: undefined,
    isTicketClosed: false,
    isTicketResolve: false,
    hiddenFields: [],
    allowedFields: undefined,
    isRequiredFn: () => false,
    singleFieldRulesStateFn: () => ({}),
    ...overrides,
  }
}

function makeApi(props, opts = {}) {
  return useTicketFields(props, {
    emit: vi.fn(),
    searchQuery: ref(''),
    fieldFilter: ref('all'),
    isPinned: () => false,
    suggestedCategoryId: ref(undefined),
    ...opts,
  })
}

describe('useTicketFields — systemFieldGateOk', () => {
  it('gates transitionModel on transitionModelId presence', () => {
    const props = makeProps({ resource: { transitionModelId: null } })
    expect(makeApi(props).systemFieldKeys.value).not.toContain('transitionModel')
    props.resource.transitionModelId = 42
    expect(makeApi(props).systemFieldKeys.value).toContain('transitionModel')
  })

  it('gates responseEscalation to the REQUEST module only', () => {
    const requestProps = makeProps({ moduleName: 'request' })
    expect(makeApi(requestProps).systemFieldKeys.value).toContain('responseEscalation')
    const changeProps = makeProps({ moduleName: 'change' })
    expect(makeApi(changeProps).systemFieldKeys.value).not.toContain('responseEscalation')
  })

  it('gates incomingMailbox on REQUEST module plus a set mailbox', () => {
    const props = makeProps({ moduleName: 'request', resource: { incomingMailbox: '' } })
    expect(makeApi(props).systemFieldKeys.value).not.toContain('incomingMailbox')
    props.resource.incomingMailbox = 'support@x.com'
    expect(makeApi(props).systemFieldKeys.value).toContain('incomingMailbox')
    const problemProps = makeProps({
      moduleName: 'problem',
      resource: { incomingMailbox: 'support@x.com' },
    })
    expect(makeApi(problemProps).systemFieldKeys.value).not.toContain('incomingMailbox')
  })

  it('gates requestAge to REQUEST/PROBLEM/CHANGE with a ticketAge set', () => {
    const props = makeProps({ moduleName: 'problem', resource: { ticketAge: 0 } })
    expect(makeApi(props).systemFieldKeys.value).not.toContain('requestAge')
    props.resource.ticketAge = 100
    expect(makeApi(props).systemFieldKeys.value).toContain('requestAge')
    const releaseProps = makeProps({ moduleName: 'release', resource: { ticketAge: 100 } })
    expect(makeApi(releaseProps).systemFieldKeys.value).not.toContain('requestAge')
  })

  it('gates lastResolvedTime on resolvedAt > 0', () => {
    const props = makeProps({ resource: { resolvedAt: 0 } })
    expect(makeApi(props).systemFieldKeys.value).not.toContain('lastResolvedTime')
    props.resource.resolvedAt = 12345
    expect(makeApi(props).systemFieldKeys.value).toContain('lastResolvedTime')
  })

  it('gates lastSignedDate to REQUEST/CHANGE modules only', () => {
    expect(makeApi(makeProps({ moduleName: 'request' })).systemFieldKeys.value).toContain(
      'lastSignedDate'
    )
    expect(makeApi(makeProps({ moduleName: 'problem' })).systemFieldKeys.value).not.toContain(
      'lastSignedDate'
    )
  })

  it('gates resolutionTime on REQUEST/PROBLEM plus closed-or-resolved state', () => {
    const notDoneProps = makeProps({ moduleName: 'request' })
    expect(makeApi(notDoneProps).systemFieldKeys.value).not.toContain('resolutionTime')
    const closedProps = makeProps({ moduleName: 'request', isTicketClosed: true })
    expect(makeApi(closedProps).systemFieldKeys.value).toContain('resolutionTime')
    const resolvedProps = makeProps({ moduleName: 'problem', isTicketResolve: true })
    expect(makeApi(resolvedProps).systemFieldKeys.value).toContain('resolutionTime')
    const changeProps = makeProps({ moduleName: 'change', isTicketClosed: true })
    expect(makeApi(changeProps).systemFieldKeys.value).not.toContain('resolutionTime')
  })

  it('gates closedTimeDuration on REQUEST/PROBLEM plus isTicketClosed', () => {
    const props = makeProps({ moduleName: 'request', isTicketClosed: false })
    expect(makeApi(props).systemFieldKeys.value).not.toContain('closedTimeDuration')
    props.isTicketClosed = true
    expect(makeApi(props).systemFieldKeys.value).toContain('closedTimeDuration')
  })
})

describe('useTicketFields — closedTimeDurationText', () => {
  it('reports 0 seconds when lastClosedTime or createdAt is missing', () => {
    const api = makeApi(makeProps({ resource: { createdAt: 100 } }))
    expect(api.fieldProps('closedTimeDuration').text).toBe('0 seconds')
  })

  it('reports 0 seconds when lastClosedTime is not after createdAt', () => {
    const api = makeApi(makeProps({ resource: { createdAt: 100, lastClosedTime: 100 } }))
    expect(api.fieldProps('closedTimeDuration').text).toBe('0 seconds')
  })

  it('reports the humanized duration when lastClosedTime is after createdAt', () => {
    const api = makeApi(makeProps({ resource: { createdAt: 100, lastClosedTime: 500 } }))
    expect(api.fieldProps('closedTimeDuration').text).toBe('dur:400')
  })
})

describe('useTicketFields — isVisible / isFieldVisible', () => {
  it('filters business fields by label, case-insensitively', () => {
    const searchQuery = ref('CATEG')
    const api = makeApi(makeProps({ moduleName: 'request' }), { searchQuery })
    expect(api.isVisible('category')).toBe(true)
    expect(api.isVisible('vendor')).toBe(false)
  })

  // Callers key isRequiredFn by paramName — it reads the form field's
  // `required` and the form rule's `mandatory`, both of which are stored under
  // `categoryId`, not the FIELD_DEFS key `category`.
  it('the "required" fieldFilter asks the required-fn by paramName', () => {
    const fieldFilter = ref('required')
    const asked = []
    const isRequiredFn = (paramName) => {
      asked.push(paramName)
      return paramName === 'categoryId'
    }
    const api = makeApi(makeProps({ isRequiredFn }), { fieldFilter })
    expect(api.isVisible('category')).toBe(true)
    expect(api.isVisible('vendor')).toBe(false)
    expect(asked).toContain('categoryId')
  })

  it('the "empty" fieldFilter keeps fields without a value, "filled" keeps the rest', () => {
    const fieldFilter = ref('empty')
    const api = makeApi(makeProps({ modelValue: { categoryId: 10 } }), { fieldFilter })
    expect(api.isVisible('category')).toBe(false)
    expect(api.isVisible('vendor')).toBe(true)
    fieldFilter.value = 'filled'
    expect(api.isVisible('category')).toBe(true)
    expect(api.isVisible('vendor')).toBe(false)
  })

  it('special-cases currentStage emptiness against currentStageLabel instead of modelValue', () => {
    const fieldFilter = ref('empty')
    const withStage = makeApi(makeProps({ moduleName: 'change', changeStage: 'planning' }), {
      fieldFilter,
    })
    expect(withStage.isVisible('currentStage')).toBe(false)
    const withoutStage = makeApi(makeProps({ moduleName: 'change' }), { fieldFilter })
    expect(withoutStage.isVisible('currentStage')).toBe(true)
  })

  it('isFieldVisible excludes system fields that fail their gate regardless of search', () => {
    const api = makeApi(makeProps({ moduleName: 'change', resource: { resolvedAt: 0 } }))
    expect(api.isFieldVisible('lastResolvedTime')).toBe(false)
  })

  it('isFieldVisible applies search filtering to system fields too', () => {
    const searchQuery = ref('created_by')
    const api = makeApi(makeProps({ moduleName: 'request' }), { searchQuery })
    expect(api.isFieldVisible('createdBy')).toBe(true)
    expect(api.isFieldVisible('lastUpdatedBy')).toBe(false)
  })
})

describe('useTicketFields — pinning partitions', () => {
  it('pulls pinned business and system fields into pinnedTicketFieldKeys', () => {
    const isPinned = (key) => key === 'status' || key === 'createdBy'
    const api = makeApi(makeProps({ moduleName: 'request' }), { isPinned })
    expect(api.pinnedTicketFieldKeys.value).toEqual(expect.arrayContaining(['status', 'createdBy']))
  })

  it('excludes a pinned-but-not-visible field from pinnedTicketFieldKeys', () => {
    const isPinned = (key) => key === 'lastResolvedTime'
    const api = makeApi(makeProps({ moduleName: 'request', resource: { resolvedAt: 0 } }), {
      isPinned,
    })
    expect(api.pinnedTicketFieldKeys.value).not.toContain('lastResolvedTime')
  })

  it('splits unpinned business fields into primary/secondary and excludes pinned ones', () => {
    const isPinned = (key) => key === 'status' || key === 'category'
    const api = makeApi(makeProps({ moduleName: 'request' }), { isPinned })
    expect(api.unpinnedPrimaryKeys.value).not.toContain('status')
    expect(api.unpinnedPrimaryKeys.value).toContain('priority')
    expect(api.unpinnedSecondaryKeys.value).not.toContain('category')
    expect(api.unpinnedSecondaryKeys.value).toContain('vendor')
  })

  it('excludes pinned system fields from unpinnedSystemKeys', () => {
    const isPinned = (key) => key === 'createdBy'
    const api = makeApi(makeProps({ moduleName: 'request' }), { isPinned })
    expect(api.unpinnedSystemKeys.value).not.toContain('createdBy')
    expect(api.unpinnedSystemKeys.value).toContain('lastUpdatedBy')
  })
})

describe('useTicketFields — handleFieldChange', () => {
  it('emits update:modelValue with the given patch', () => {
    const emit = vi.fn()
    const api = makeApi(makeProps(), { emit })
    api.handleFieldChange({ priorityId: 3 })
    expect(emit).toHaveBeenCalledWith('update:modelValue', { priorityId: 3 })
  })
})

describe('useTicketFields — dropdownProps', () => {
  it('builds category props: allowClear when not required, rule passthrough, and update wiring', () => {
    const emit = vi.fn()
    const isRequiredFn = () => false
    const singleFieldRulesStateFn = (key) =>
      key === 'categoryId' ? { hiddenOptionsKeys: ['h1'], visibleOptionsKeys: ['v1'] } : {}
    const api = makeApi(
      makeProps({ modelValue: { categoryId: 7 }, isRequiredFn, singleFieldRulesStateFn }),
      { emit }
    )
    const p = api.fieldProps('category')
    expect(p.modelValue).toBe(7)
    expect(p.allowClear).toBe(true)
    expect(p.hiddenOptionsKeys).toEqual(['h1'])
    expect(p.visibleOptionsKeys).toEqual(['v1'])
    p['onUpdate:modelValue'](55)
    expect(emit).toHaveBeenCalledWith('update:modelValue', { categoryId: 55 })
  })

  it('disallows clearing category when it is required', () => {
    const api = makeApi(makeProps({ isRequiredFn: (key) => key === 'categoryId' }))
    expect(api.fieldProps('category').allowClear).toBe(false)
  })
})

// The sidebar picker is the only way to move a Change/Release between stage
// statuses, so its gates cannot be the same as an ordinary field's.
describe('useTicketFields — status field', () => {
  const statusProps = (overrides = {}) => makeApi(makeProps(overrides)).fieldProps('status')

  describe('on modules without stages', () => {
    it('locks with the record when the form is read-only or the ticket is closed', () => {
      expect(statusProps({ disabled: true }).disabled).toBe(true)
      expect(statusProps({ isTicketClosed: true }).disabled).toBe(true)
      expect(statusProps().disabled).toBe(false)
    })

    it('shows every status, unscoped by stage', () => {
      expect(statusProps({ changeStage: 'planning' }).stage).toBeUndefined()
    })

    it('never renders as coloured text', () => {
      expect(statusProps({ disabled: true }).coloredText).toBeUndefined()
    })
  })

  describe('on change and release', () => {
    const changeProps = (overrides = {}) =>
      statusProps({ moduleName: 'change', changeStage: 'build', ...overrides })

    // `disabled` folds in detail.vue's isChangeDisabled, which is true for the
    // approval and review stages. Honouring it here parked a Change in
    // "Review: Failed" with no way out.
    it('ignores the record-level field lock, which would strand the stage', () => {
      expect(changeProps({ disabled: true }).disabled).toBe(false)
    })

    it('still locks on a closed ticket', () => {
      expect(changeProps({ isTicketClosed: true }).disabled).toBe(true)
    })

    it('still honours a statusId form rule', () => {
      const rules = (key) => (key === 'statusId' ? { disable: true } : {})
      expect(changeProps({ singleFieldRulesStateFn: rules }).disabled).toBe(true)
    })

    // A rejected stage leaves prevStatusId set; the only way forward is the
    // Back to Planning card, not the picker.
    it('locks and colours the value once a stage has been rejected', () => {
      const p = changeProps({ resource: { prevStatusId: 9 } })
      expect(p.disabled).toBe(true)
      expect(p.coloredText).toBe(true)
    })

    // Approvals drive the status in that stage, so it reads as a value rather
    // than a greyed-out input.
    it('locks and colours the value throughout the approval stage', () => {
      const p = changeProps({ changeStage: 'approval' })
      expect(p.disabled).toBe(true)
      expect(p.coloredText).toBe(true)
    })

    it('leaves the picker live and uncoloured in an ordinary stage', () => {
      const p = changeProps()
      expect(p.disabled).toBe(false)
      expect(p.coloredText).toBeUndefined()
    })

    // Without this the picker offers every stage's statuses at once.
    it('scopes the options to the current stage', () => {
      expect(changeProps().stage).toBe('build')
      expect(statusProps({ moduleName: 'release', changeStage: 'review' }).stage).toBe('review')
    })

    it('carries the form rule option filters through', () => {
      const rules = (key) =>
        key === 'statusId' ? { hiddenOptionsKeys: ['h'], visibleOptionsKeys: ['v'] } : {}
      const p = changeProps({ singleFieldRulesStateFn: rules })
      expect(p.hiddenOptionsKeys).toEqual(['h'])
      expect(p.visibleOptionsKeys).toEqual(['v'])
    })

    it('defaults the option filters to empty lists when no rule applies', () => {
      const p = changeProps()
      expect(p.hiddenOptionsKeys).toEqual([])
      expect(p.visibleOptionsKeys).toEqual([])
    })
  })

  it('emits the picked status back to the record', () => {
    const emit = vi.fn()
    const api = makeApi(makeProps({ moduleName: 'change', changeStage: 'build' }), { emit })
    api.fieldProps('status')['onUpdate:modelValue'](12)
    expect(emit).toHaveBeenCalledWith('update:modelValue', { statusId: 12 })
  })
})

// The stage row is a read-only pill on the detail surface, not the plain
// readonly value the other system fields render.
describe('useTicketFields — current stage field', () => {
  it('renders the stage as a pill carrying the stage label', () => {
    const api = makeApi(makeProps({ moduleName: 'change', changeStage: 'planning' }))
    expect(api.fieldComponent('currentStage')).toBe('FlotoPill')
    const pillProps = api.fieldProps('currentStage')
    expect(pillProps.label).toBe('Planning')
    expect(pillProps.accent).toBe(true)
  })
})
