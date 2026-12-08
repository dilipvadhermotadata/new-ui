import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'

const ctl = vi.hoisted(() => ({ msp: { value: false } }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/state/msp-config', () => ({ useMspConfigComputed: () => ({ enableMsp: ctl.msp }) }))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ta:${v}` }))
vi.mock('@/filters/duration', () => ({ default: (v) => `dur:${v}` }))

import { useTicketFields } from '@/modules/ticket/composables/useTicketFields'

const makeProps = (over = {}) => ({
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
  ...over,
})
const make = (over = {}, opts = {}) => {
  const props = makeProps(over)
  const emit = vi.fn()
  const api = useTicketFields(props, {
    emit,
    searchQuery: ref(''),
    fieldFilter: ref('all'),
    isPinned: () => false,
    suggestedCategoryId: ref(42),
    ...opts,
  })
  return { props, emit, api }
}

describe('useTicketFields — field catalogue', () => {
  ctl.msp.value = true
  const keysFor = (moduleName) => {
    const { api } = make({ moduleName })
    return [...api.PRIMARY_FIELD_KEYS.value, ...api.SECONDARY_FIELD_KEYS.value]
  }

  it.each(['request', 'problem', 'change', 'release'])(
    'every %s field has a label, a component and a value key',
    (moduleName) => {
      const { api } = make({ moduleName })
      for (const key of keysFor(moduleName)) {
        expect(api.fieldLabel(key), key).toEqual(expect.any(String))
        expect(api.fieldComponent(key), key).toBeTruthy()
        expect(api.fieldProps(key), key).toEqual(expect.any(Object))
        expect(api.resolveLabel(key)).toBe(api.fieldLabel(key))
      }
    }
  )

  it('unknown keys have no label or component and no props', () => {
    const { api } = make()
    expect(api.fieldLabel('nope')).toBeUndefined()
    expect(api.fieldComponent('nope')).toBeUndefined()
    expect(api.fieldProps('nope')).toEqual({})
    expect(api.isFieldRequired('nope')).toBe(false)
    expect(api.isFieldRequired('currentStage')).toBe(false)
  })

  describe('dropdown fields', () => {
    const cases = [
      ['request', 'urgency', 'urgencyId'],
      ['request', 'impact', 'impactId'],
      ['request', 'category', 'categoryId'],
      ['request', 'department', 'departmentId'],
      ['request', 'company', 'companyId'],
      ['request', 'source', 'sourceId'],
      ['request', 'location', 'locationId'],
      ['request', 'vendor', 'vendorId'],
      ['request', 'supportLevel', 'supportLevel'],
      ['problem', 'businessService', 'businessServiceId'],
      ['change', 'changeRisk', 'riskTypeId'],
      ['change', 'changeReason', 'reasonType'],
      ['change', 'changeType', 'changeTypeId'],
      ['change', 'targetEnvironment', 'targetEnvironment'],
      ['change', 'changeImplementor', 'changeImplementor'],
      ['change', 'changeManager', 'changeManager'],
      ['change', 'changeReviewer', 'changeReviewer'],
      ['release', 'releaseRisk', 'riskTypeId'],
      ['release', 'releaseReason', 'reasonType'],
      ['release', 'releaseType', 'releaseTypeId'],
      ['release', 'affectedServices', 'affectedServices'],
      ['release', 'releaseEngineer', 'releaseEngineer'],
      ['release', 'releaseManager', 'releaseManager'],
      ['release', 'qaManager', 'qaManager'],
      ['release', 'releaseReviewer', 'releaseReviewer'],
    ]

    it.each(cases)(
      '%s / %s maps to %s and writes back through update',
      (moduleName, key, valueKey) => {
        const { api, emit } = make({ moduleName, modelValue: { [valueKey]: 9 } })
        expect(api.fieldValueKeyMap[key]).toBe(valueKey)
        const p = api.fieldProps(key)
        expect(p.modelValue).toBe(9)
        expect(p.asInput).toBe(false)
        p['onUpdate:modelValue'](5)
        expect(emit).toHaveBeenCalledWith('update:modelValue', { [valueKey]: 5 })
      }
    )

    it('forwards form-rule option filters and a clear rule', () => {
      const { api } = make({
        singleFieldRulesStateFn: () => ({
          hiddenOptionsKeys: [1],
          visibleOptionsKeys: [2],
          disable: true,
        }),
      })
      expect(api.fieldProps('urgency')).toMatchObject({
        hiddenOptionsKeys: [1],
        visibleOptionsKeys: [2],
        disabled: true,
      })
      expect(make().api.fieldProps('urgency')).toMatchObject({
        hiddenOptionsKeys: [],
        visibleOptionsKeys: [],
      })
    })

    it('allowClear follows required, except source which never clears', () => {
      const required = make({ isRequiredFn: () => true }).api
      expect(required.fieldProps('urgency').allowClear).toBe(false)
      expect(make().api.fieldProps('urgency').allowClear).toBe(true)
      expect(make().api.fieldProps('source').allowClear).toBe(false)
    })

    it('category and department show the full path, category carries the suggestion', () => {
      const { api } = make()
      expect(api.fieldProps('category')).toMatchObject({
        fullPath: true,
        moduleName: 'request',
        suggestedValue: 42,
      })
      expect(api.fieldProps('department')).toMatchObject({ fullPath: true })
      expect(api.fieldProps('department')).not.toHaveProperty('suggestedValue')
      expect(api.fieldProps('urgency')).not.toHaveProperty('fullPath')
    })

    it('technician-style roles carry module, filter data and mandatory selection', () => {
      const { api } = make({
        moduleName: 'change',
        isRequiredFn: (k) => k === 'changeManager',
        singleFieldRulesStateFn: () => ({ filterData: { a: 1 } }),
      })
      expect(api.fieldProps('changeManager')).toMatchObject({
        moduleName: 'change',
        'filter-data': { a: 1 },
        mandatorySelection: true,
      })
      expect(api.fieldProps('changeReviewer').mandatorySelection).toBe(false)
      expect(make({ moduleName: 'change' }).api.fieldProps('changeManager')['filter-data']).toEqual(
        {}
      )
    })

    it('affected services allow several values', () => {
      expect(make({ moduleName: 'release' }).api.fieldProps('affectedServices').multiple).toBe(true)
    })
  })

  describe('stage-aware disabling', () => {
    const disabled = (over, key) => make(over).api.fieldProps(key).disabled

    it('change type locks at Approval unless referred back', () => {
      expect(disabled({ moduleName: 'change', changeStage: 'approval' }, 'changeType')).toBe(true)
      expect(
        disabled(
          {
            moduleName: 'change',
            changeStage: 'approval',
            resource: { approvalStatus: 'referred_back' },
          },
          'changeType'
        )
      ).toBe(false)
      expect(disabled({ moduleName: 'release', changeStage: 'approval' }, 'releaseType')).toBe(true)
    })

    it('release engineer locks in Testing', () => {
      expect(disabled({ moduleName: 'release', changeStage: 'testing' }, 'releaseEngineer')).toBe(
        true
      )
      expect(disabled({ moduleName: 'release', changeStage: 'planning' }, 'releaseEngineer')).toBe(
        false
      )
    })

    it.each(['build', 'testing', 'deployment'])('release manager locks in %s', (changeStage) => {
      expect(disabled({ moduleName: 'release', changeStage }, 'releaseManager')).toBe(true)
    })

    it('reviewers are editable in Review even when the ticket is disabled, otherwise follow disabled', () => {
      expect(
        disabled({ moduleName: 'change', changeStage: 'review', disabled: true }, 'changeReviewer')
      ).toBe(false)
      expect(
        disabled(
          { moduleName: 'release', changeStage: 'review', disabled: true },
          'releaseReviewer'
        )
      ).toBe(false)
      expect(
        disabled(
          { moduleName: 'change', changeStage: 'planning', disabled: true },
          'changeReviewer'
        )
      ).toBe(true)
      expect(
        disabled(
          {
            moduleName: 'change',
            changeStage: 'planning',
            singleFieldRulesStateFn: () => ({ disable: true }),
          },
          'changeReviewer'
        )
      ).toBe(true)
      expect(disabled({ moduleName: 'change', changeStage: 'planning' }, 'changeReviewer')).toBe(
        false
      )
    })
  })

  describe('bespoke fields', () => {
    it('current stage pill shows the stage label, or dashes with none', () => {
      expect(
        make({ moduleName: 'change', changeStage: 'planning' }).api.fieldProps('currentStage')
      ).toMatchObject({
        label: expect.any(String),
        accent: true,
        dot: true,
        truncate: true,
      })
      expect(make({ moduleName: 'change' }).api.currentStageLabel.value).toBe('---')
      expect(make({ moduleName: 'request' }).api.PRIMARY_FIELD_KEYS.value).not.toContain(
        'currentStage'
      )
      expect(make({ moduleName: 'release' }).api.PRIMARY_FIELD_KEYS.value).toContain('currentStage')
    })

    it('request status is disabled by the ticket, closure or rule, and not stage-scoped', () => {
      const status = (over) => make(over).api.fieldProps('status')
      expect(status({}).disabled).toBe(false)
      expect(status({ disabled: true }).disabled).toBe(true)
      expect(status({ isTicketClosed: true }).disabled).toBe(true)
      expect(status({ singleFieldRulesStateFn: () => ({ disable: true }) }).disabled).toBe(true)
      expect(status({ changeStage: 'planning' }).stage).toBeUndefined()
      expect(status({}).coloredText).toBeUndefined()
    })

    it('change status ignores the ticket flag, is scoped to the stage and locks as coloured text', () => {
      const status = (over) =>
        make({ moduleName: 'change', changeStage: 'planning', ...over }).api.fieldProps('status')
      expect(status({ disabled: true }).disabled).toBe(false)
      expect(status({}).stage).toBe('planning')
      expect(status({ isTicketClosed: true }).disabled).toBe(true)
      expect(status({ resource: { prevStatusId: 3 } })).toMatchObject({
        disabled: true,
        coloredText: true,
      })
      expect(status({ changeStage: 'approval' })).toMatchObject({
        disabled: true,
        coloredText: true,
      })
      expect(status({ singleFieldRulesStateFn: () => ({ disable: true }) }).disabled).toBe(true)
    })

    it('status, priority, assignee and group write their own keys', () => {
      const { api, emit } = make({
        modelValue: { statusId: 1, priorityId: 2, technicianId: 3, groupId: 4 },
      })
      api.fieldProps('status')['onUpdate:modelValue'](10)
      api.fieldProps('priority')['onUpdate:modelValue'](20)
      api.fieldProps('assignee')['onUpdate:modelValue'](30)
      api.fieldProps('group')['onUpdate:modelValue'](40)
      expect(emit.mock.calls.map((c) => c[1])).toEqual([
        { statusId: 10 },
        { priorityId: 20 },
        { technicianId: 30 },
        { groupId: 40 },
      ])
      expect(api.fieldProps('assignee')).toMatchObject({
        modelValue: 3,
        groupId: 4,
        changeTechnicianOnGroupChange: true,
      })
    })

    it('priority, assignee and group honour disable and mandatory rules', () => {
      const { api } = make({
        disabled: true,
        isRequiredFn: (k) => k === 'technicianId' || k === 'groupId',
        singleFieldRulesStateFn: () => ({ filterData: { x: 1 } }),
      })
      expect(api.fieldProps('priority').disabled).toBe(true)
      expect(api.fieldProps('assignee')).toMatchObject({
        disabled: true,
        mandatorySelection: true,
        'filter-data': { x: 1 },
      })
      expect(api.fieldProps('group')).toMatchObject({ disabled: true, mandatorySelection: true })
      expect(make().api.fieldProps('assignee')['filter-data']).toEqual({})
    })

    it('tags and cc emails are required/disabled by rules and write back', () => {
      const { api, emit } = make({
        isRequiredFn: (k) => k === 'tags',
        singleFieldRulesStateFn: (k) => ({ disable: k === 'ccEmailSet' }),
        modelValue: { tags: ['a'], ccEmailSet: ['x@y.z'] },
      })
      expect(api.fieldProps('tags')).toMatchObject({ modelValue: ['a'], required: true })
      expect(api.fieldProps('tags').disabled).toBeFalsy()
      expect(api.fieldProps('ccEmailSet')).toMatchObject({
        modelValue: ['x@y.z'],
        type: 'email',
        disabled: true,
      })
      api.fieldProps('tags')['onUpdate:modelValue'](['b'])
      api.fieldProps('ccEmailSet')['onUpdate:modelValue'](['q@w.e'])
      expect(emit.mock.calls.map((c) => c[1])).toEqual([{ tags: ['b'] }, { ccEmailSet: ['q@w.e'] }])
    })

    it('nature of problem offers proactive / reactive and stores null when cleared', () => {
      const { api, emit } = make({
        moduleName: 'problem',
        modelValue: { natureOfProblem: 'proactive' },
      })
      const p = api.fieldProps('natureOfProblem')
      expect(p.options.map((o) => o.key)).toEqual(['proactive', 'reactive'])
      expect(p.modelValue).toBe('proactive')
      p['onUpdate:modelValue']('')
      expect(emit).toHaveBeenCalledWith('update:modelValue', { natureOfProblem: null })
      expect(
        make({ moduleName: 'problem', isRequiredFn: () => true }).api.fieldProps('natureOfProblem')
          .allowClear
      ).toBe(false)
    })

    it.each([
      [true, 'true'],
      [false, 'false'],
      [undefined, undefined],
      [null, undefined],
    ])('known error %s shows as %s and writes a boolean', (stored, shown) => {
      const { api, emit } = make({ moduleName: 'problem', modelValue: { knownError: stored } })
      const p = api.fieldProps('knownError')
      expect(p.modelValue).toBe(shown)
      p['onUpdate:modelValue']('true')
      p['onUpdate:modelValue']('false')
      expect(emit.mock.calls.map((c) => c[1])).toEqual([
        { knownError: true },
        { knownError: false },
      ])
    })
  })

  describe('system fields', () => {
    const sys = (resource, key, over = {}) => make({ resource, ...over }).api.fieldProps(key)

    it('exposes labels and components for every system field', () => {
      const { api } = make({
        resource: {
          transitionModelId: 1,
          templateId: 1,
          incomingMailbox: 'a',
          messengerConfigId: 1,
          requestType: 'x',
          ticketAge: 1,
          resolvedAt: 1,
          closedAt: 1,
        },
        isTicketClosed: true,
      })
      expect(api.systemFieldKeys.value.length).toBeGreaterThan(15)
      for (const key of api.systemFieldKeys.value) {
        expect(api.systemFieldLabel(key), key).toEqual(expect.any(String))
        expect(api.systemFieldComponent(key), key).toBeTruthy()
        expect(api.systemFieldProps(key), key).toEqual(expect.any(Object))
      }
    })

    it('current SLA, transition model and template read from the resource', () => {
      expect(sys({ violatedSlaId: 3 }, 'currentSla')).toEqual({ slaId: 3, moduleName: 'request' })
      expect(sys({ transitionModelId: 5 }, 'transitionModel')).toMatchObject({
        modelValue: 5,
        moduleName: 'request',
        disabled: true,
      })
      expect(sys({ transitionModelId: 5, serviceCatalogId: 8 }, 'transitionModel')).toMatchObject({
        moduleName: 'service_catalog',
        serviceCatalogId: 8,
      })
      expect(sys({ templateId: 6 }, 'template')).toMatchObject({ modelValue: 6, textOnly: true })
    })

    it('escalation levels fall back to dashes', () => {
      expect(sys({}, 'resolutionEscalation').text).toBe('---')
      expect(sys({ escalationLevel: 'L2' }, 'resolutionEscalation').text).toBe('L2')
      expect(sys({}, 'responseEscalation').text).toBe('---')
      expect(sys({ escalationResponseLevel: 'L1' }, 'responseEscalation').text).toBe('L1')
    })

    it('first response due falls back to the old value when the new one is negative', () => {
      expect(sys({ responseDue: 100 }, 'firstResponseDueBy').text).toBe('dt:100')
      expect(sys({ responseDue: -1, oldResponseDue: 55 }, 'firstResponseDueBy').text).toBe('dt:55')
      expect(sys({}, 'firstResponseDate').text).toBe('---')
      expect(sys({ firstResponseTime: 7 }, 'firstResponseDate').text).toBe('dt:7')
    })

    it('dates show a date and, where relevant, how long ago', () => {
      expect(sys({ createdAt: 1 }, 'createdDate').text).toBe('dt:1')
      expect(sys({ updatedAt: 2 }, 'lastUpdatedDate')).toEqual({ text: 'dt:2', subText: 'ta:2' })
      expect(sys({ resolvedAt: 3 }, 'lastResolvedTime')).toEqual({ text: 'dt:3', subText: 'ta:3' })
      expect(sys({ closedAt: 4 }, 'lastClosedTime')).toEqual({ text: 'dt:4', subText: 'ta:4' })
      expect(sys({}, 'lastApprovedDate').text).toBe('---')
      expect(sys({ approvedAt: 5 }, 'lastApprovedDate').text).toBe('dt:5')
      expect(sys({}, 'lastSignedDate').text).toBe('---')
      expect(sys({ lastDigitalSignatureApprovedDate: 6 }, 'lastSignedDate').text).toBe('dt:6')
    })

    it('resolution and closed durations', () => {
      expect(sys({ resolutionTime: 0 }, 'resolutionTime').text).toBe('0 seconds')
      expect(sys({ resolutionTime: 90 }, 'resolutionTime').text).toBe('dur:90')
      expect(sys({}, 'closedTimeDuration').text).toBe('0 seconds')
      expect(sys({ lastClosedTime: 50, createdAt: 100 }, 'closedTimeDuration').text).toBe(
        '0 seconds'
      )
      expect(sys({ lastClosedTime: 500, createdAt: 100 }, 'closedTimeDuration').text).toBe(
        'dur:400'
      )
      expect(sys({ lastClosedTime: 500 }, 'closedTimeDuration').text).toBe('0 seconds')
    })

    it('mailbox, request type, age, messenger and user fields', () => {
      expect(sys({ incomingMailbox: 'm@x.io' }, 'incomingMailbox')).toMatchObject({
        modelValue: ['m@x.io'],
        disabled: true,
      })
      expect(sys({ requestType: 'incident' }, 'requestType').text).toBe('incident')
      expect(sys({ ticketAge: 9, statusId: 2 }, 'requestAge')).toMatchObject({
        modelValue: 9,
        statusId: 2,
        isShowAge: true,
      })
      expect(sys({ messengerConfigId: 4 }, 'messengerConfig')).toMatchObject({
        modelValue: 4,
        disabled: true,
      })
      expect(sys({ createdBy: 3 }, 'createdBy')).toEqual({ userId: 3, showAvatar: true })
      expect(sys({ lastUpdatedByData: { id: 1 } }, 'lastUpdatedBy')).toEqual({
        user: { id: 1 },
        showAvatar: true,
      })
    })

    describe('gating', () => {
      const keys = (over) => make(over).api.systemFieldKeys.value

      it('request-only audit fields', () => {
        const req = keys({
          resource: { incomingMailbox: 'a', messengerConfigId: 1, requestType: 'x' },
        })
        expect(req).toEqual(
          expect.arrayContaining([
            'incomingMailbox',
            'messengerConfig',
            'requestType',
            'firstResponseDate',
          ])
        )
        const prob = keys({
          moduleName: 'problem',
          resource: { incomingMailbox: 'a', messengerConfigId: 1, requestType: 'x' },
        })
        expect(prob).not.toEqual(expect.arrayContaining(['incomingMailbox']))
        expect(prob).not.toContain('messengerConfig')
        expect(prob).not.toContain('requestType')
        expect(keys({})).not.toContain('incomingMailbox')
        expect(keys({})).not.toContain('messengerConfig')
        expect(keys({})).not.toContain('requestType')
      })

      it('age is shown for request, problem and change with an age only', () => {
        expect(keys({ resource: { ticketAge: 1 } })).toContain('requestAge')
        expect(keys({ moduleName: 'problem', resource: { ticketAge: 1 } })).toContain('requestAge')
        expect(keys({ moduleName: 'change', resource: { ticketAge: 1 } })).toContain('requestAge')
        expect(keys({ moduleName: 'release', resource: { ticketAge: 1 } })).not.toContain(
          'requestAge'
        )
        expect(keys({})).not.toContain('requestAge')
      })

      it('signed date only for request and change', () => {
        expect(keys({})).toContain('lastSignedDate')
        expect(keys({ moduleName: 'change' })).toContain('lastSignedDate')
        expect(keys({ moduleName: 'problem' })).not.toContain('lastSignedDate')
      })

      it('resolved / closed times need the timestamp', () => {
        expect(keys({})).not.toContain('lastResolvedTime')
        expect(keys({ resource: { resolvedAt: 1, closedAt: 1 } })).toEqual(
          expect.arrayContaining(['lastResolvedTime', 'lastClosedTime'])
        )
      })

      it('resolution time needs a closed or resolved request or problem', () => {
        expect(keys({})).not.toContain('resolutionTime')
        expect(keys({ isTicketResolve: true })).toContain('resolutionTime')
        expect(keys({ isTicketClosed: true, moduleName: 'problem' })).toContain('resolutionTime')
        expect(keys({ isTicketClosed: true, moduleName: 'change' })).not.toContain('resolutionTime')
      })

      it('closed duration needs a closed request or problem', () => {
        expect(keys({ isTicketResolve: true })).not.toContain('closedTimeDuration')
        expect(keys({ isTicketClosed: true })).toContain('closedTimeDuration')
        expect(keys({ isTicketClosed: true, moduleName: 'release' })).not.toContain(
          'closedTimeDuration'
        )
      })

      it('transition model and template honour the hidden-field list', () => {
        const resource = { transitionModelId: 1, templateId: 2 }
        expect(keys({ resource })).toEqual(expect.arrayContaining(['transitionModel', 'template']))
        expect(keys({ resource, hiddenFields: ['transitionModelId', 'templateId'] })).not.toEqual(
          expect.arrayContaining(['transitionModel'])
        )
        expect(keys({ resource, hiddenFields: ['templateId'] })).not.toContain('template')
      })
    })
  })

  describe('visibility and ordering', () => {
    it('hidden and not-allowed fields drop out; company only with MSP', () => {
      expect(make({ hiddenFields: ['urgencyId'] }).api.PRIMARY_FIELD_KEYS.value).not.toContain(
        'urgency'
      )
      expect(make({ allowedFields: ['urgencyId'] }).api.PRIMARY_FIELD_KEYS.value).toEqual([
        'urgency',
      ])
      expect(make().api.SECONDARY_FIELD_KEYS.value).toContain('company')
      ctl.msp.value = false
      expect(make().api.SECONDARY_FIELD_KEYS.value).not.toContain('company')
      ctl.msp.value = true
    })

    it('required asterisk uses the field value key', () => {
      const { api } = make({ isRequiredFn: (k) => k === 'urgencyId' })
      expect(api.isFieldRequired('urgency')).toBe(true)
      expect(api.isFieldRequired('impact')).toBe(false)
    })

    it('search matches labels case-insensitively', () => {
      const searchQuery = ref('URGE')
      const { api } = make({}, { searchQuery })
      expect(api.isVisible('urgency')).toBe(true)
      expect(api.isVisible('impact')).toBe(false)
    })

    it.each([
      ['empty', { urgencyId: undefined }, true],
      ['empty', { urgencyId: 3 }, false],
      ['filled', { urgencyId: 3 }, true],
      ['filled', {}, false],
    ])('%s filter with %j -> %s', (filter, modelValue, expected) => {
      const { api } = make({ modelValue }, { fieldFilter: ref(filter) })
      expect(api.isVisible('urgency')).toBe(expected)
    })

    it('required filter keeps only mandated fields, and checks the current stage by its label', () => {
      const { api } = make(
        { isRequiredFn: (k) => k === 'urgencyId' },
        { fieldFilter: ref('required') }
      )
      expect(api.isVisible('urgency')).toBe(true)
      expect(api.isVisible('impact')).toBe(false)
      const stage = make(
        { moduleName: 'change', changeStage: 'planning' },
        { fieldFilter: ref('filled') }
      )
      expect(stage.api.isVisible('currentStage')).toBe(true)
      expect(
        make({ moduleName: 'change' }, { fieldFilter: ref('empty') }).api.isVisible('currentStage')
      ).toBe(true)
    })

    it('system fields: search by label, gate and filters', () => {
      const search = ref('created_date')
      const { api } = make({ resource: {} }, { searchQuery: search })
      expect(api.isFieldVisible('createdDate')).toBe(true)
      expect(api.isFieldVisible('lastUpdatedDate')).toBe(false)
      expect(make({}).api.isFieldVisible('lastResolvedTime')).toBe(false)
      expect(make({}, { fieldFilter: ref('required') }).api.isFieldVisible('createdDate')).toBe(
        false
      )
      expect(make({}, { fieldFilter: ref('empty') }).api.isFieldVisible('createdDate')).toBe(true)
    })

    it('pinned, unpinned primary/secondary/system keys partition by isPinned', () => {
      const { api } = make({}, { isPinned: (k) => k === 'urgency' || k === 'createdDate' })
      expect(api.pinnedTicketFieldKeys.value).toEqual(['urgency', 'createdDate'])
      expect(api.unpinnedPrimaryKeys.value).not.toContain('urgency')
      expect(api.unpinnedSystemKeys.value).not.toContain('createdDate')
      expect(api.unpinnedSecondaryKeys.value.length).toBeGreaterThan(0)
      expect(api.ticketFieldKeys.value).toEqual([
        ...api.PRIMARY_FIELD_KEYS.value,
        ...api.SECONDARY_FIELD_KEYS.value,
      ])
    })

    it('handleFieldChange emits the patch', () => {
      const { api, emit } = make()
      api.handleFieldChange({ a: 1 })
      expect(emit).toHaveBeenCalledWith('update:modelValue', { a: 1 })
    })
  })
})
