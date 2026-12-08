import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// ── Mocks ────────────────────────────────────────────────────────────
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, named) => (named ? `${k}|${Object.values(named).join('|')}` : k),
    tc: (k) => k,
  }),
}))
vi.mock('@/composables/useCustomizableLayout', () => ({
  useCustomizableLayout: (_key, sections) => ({
    order: { value: sections },
    setOrder: vi.fn(),
    defaultOrder: () => sections,
  }),
}))
const pinnedState = { value: ['status', 'priority'] }
vi.mock('@/composables/usePinnedFields', () => ({
  usePinnedFields: () => ({
    pinned: pinnedState,
    pinnedCustomFieldKeys: {
      get value() {
        return pinnedState.value.filter((k) => k.startsWith('custom:'))
      },
    },
    isPinned: (k) => pinnedState.value.includes(k),
    togglePin: vi.fn(),
  }),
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
  changeStages: () => [
    { text: 'Submitted', key: 'submitted' },
    { text: 'Planning', key: 'planning' },
    { text: 'Approval', key: 'approval' },
    { text: 'Implementation', key: 'implementation' },
    { text: 'Review', key: 'review' },
  ],
  releaseStages: () => [
    { text: 'Submitted', key: 'submitted' },
    { text: 'Planning', key: 'planning' },
    { text: 'Approval', key: 'approval' },
    { text: 'Build', key: 'build' },
    { text: 'Testing', key: 'testing' },
    { text: 'Deployment', key: 'deployment' },
    { text: 'Review', key: 'review' },
  ],
  ticketStageLabel: (moduleName, stageKey) => {
    if (!stageKey) return ''
    if (stageKey === 'close') return 'Closed'
    return stageKey.charAt(0).toUpperCase() + stageKey.slice(1)
  },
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

// Empty by default, so the Request Information card stays dropped as the
// section-order tests below expect; flipped only where that card is the subject.
const mockModuleFields = { value: [] }
vi.mock('@/state/form', () => ({
  useFormComputed: () => ({ requestFields: () => mockModuleFields.value }),
}))
// The real auth store defaults loginType to 'support-portal', which keeps only
// `useOnPortal` custom fields; these tests run as a technician unless flipped.
const mockAuth = { isPortalLogin: { value: false }, user: { value: { id: 1 } } }
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => mockAuth,
}))

import PanelProperties from '@/modules/ticket/components/detail/sidebar-v2/panel-properties.vue'

const baseResource = { id: 1, statusId: 5, createdAt: 1, updatedAt: 2 }

function mountPanel(props = {}) {
  return shallowMount(PanelProperties, {
    props: {
      moduleName: 'request',
      resource: baseResource,
      modelValue: {},
      ...props,
    },
  })
}

const state = (wrapper) => wrapper.vm.$.setupState

describe('PanelProperties — field port', () => {
  it('exposes Change fields for the change module', () => {
    const keys = state(mountPanel({ moduleName: 'change' })).SECONDARY_FIELD_KEYS
    expect(keys).toEqual(
      expect.arrayContaining([
        'changeRisk',
        'changeReason',
        'changeType',
        'targetEnvironment',
        'changeImplementor',
        'changeManager',
        'changeReviewer',
      ])
    )
    // Release-only fields must not leak into a change ticket.
    expect(keys).not.toContain('releaseManager')
  })

  it('exposes Release fields for the release module', () => {
    const keys = state(mountPanel({ moduleName: 'release' })).SECONDARY_FIELD_KEYS
    expect(keys).toEqual(
      expect.arrayContaining([
        'releaseRisk',
        'releaseType',
        'affectedServices',
        'releaseEngineer',
        'releaseManager',
        'qaManager',
        'releaseReviewer',
      ])
    )
  })

  it('exposes Problem fields for the problem module', () => {
    const keys = state(mountPanel({ moduleName: 'problem' })).SECONDARY_FIELD_KEYS
    expect(keys).toEqual(
      expect.arrayContaining(['businessService', 'natureOfProblem', 'knownError'])
    )
  })

  it('maps every field to a value-key, label and component', () => {
    const s = state(mountPanel({ moduleName: 'change' }))
    for (const key of ['changeRisk', 'changeManager', 'changeType']) {
      expect(s.fieldValueKeyMap[key]).toBeTruthy()
      expect(s.fieldLabel(key)).toBeTruthy()
      expect(s.fieldComponent(key)).toBeTruthy()
    }
  })
})

describe('PanelProperties — stage-disable rules', () => {
  it('locks change/release type during the Approval stage (unless referred back)', () => {
    const s = state(mountPanel({ moduleName: 'change', changeStage: 'approval' }))
    expect(s.fieldProps('changeType').disabled).toBe(true)
  })

  it('keeps change type editable at Approval when referred back', () => {
    const s = state(
      mountPanel({
        moduleName: 'change',
        changeStage: 'approval',
        resource: { ...baseResource, approvalStatus: 'referred_back' },
      })
    )
    expect(s.fieldProps('changeType').disabled).toBe(false)
  })

  it('keeps the reviewer editable in the Review stage even when otherwise disabled', () => {
    const s = state(mountPanel({ moduleName: 'change', changeStage: 'review', disabled: true }))
    expect(s.fieldProps('changeReviewer').disabled).toBe(false)
  })

  it('locks the release manager during Build/Testing/Deployment', () => {
    const s = state(mountPanel({ moduleName: 'release', changeStage: 'testing' }))
    expect(s.fieldProps('releaseManager').disabled).toBe(true)
  })
})

describe('PanelProperties — requester allow-list', () => {
  it('shows every business field when allowedFields is undefined (technician)', () => {
    const s = state(mountPanel({ moduleName: 'request' }))
    expect(s.isFieldAllowed('category')).toBe(true)
    expect(s.isFieldAllowed('vendor')).toBe(true)
  })

  it('restricts business fields to the allow-list (portal)', () => {
    const s = state(mountPanel({ moduleName: 'request', allowedFields: ['categoryId'] }))
    expect(s.isFieldAllowed('category')).toBe(true)
    expect(s.isFieldAllowed('vendor')).toBe(false)
  })
})

describe('PanelProperties — Key Information field order', () => {
  it("shows the reference's seven always-visible fields, in order", () => {
    const s = state(mountPanel({ moduleName: 'request' }))
    expect(s.PRIMARY_FIELD_KEYS).toEqual([
      'status',
      'priority',
      'assignee',
      'group',
      'urgency',
      'impact',
      'tags',
    ])
  })

  it('leaves the rest behind "View more", in the reference\'s order', () => {
    const s = state(mountPanel({ moduleName: 'request' }))
    // `company` is MSP-gated off in this suite; the change/problem/release
    // fields are module-gated off. What remains is the reference's tail.
    expect(s.SECONDARY_FIELD_KEYS.slice(0, 6)).toEqual([
      'category',
      'department',
      'source',
      'location',
      'vendor',
      'supportLevel',
    ])
  })
})

describe('PanelProperties — custom-form card visibility', () => {
  // Form rules key custom fields by `id` (system fields go by paramName, but
  // none reach this card), which is what useFieldRule reads too.
  const rulesFn = (hidden) => (key) => (hidden.includes(key) ? { hide: true } : {})

  const cardShown = (fields, props = {}) => {
    mockModuleFields.value = fields
    return state(mountPanel({ moduleName: 'request', ...props })).hasAdditionalFields
  }

  afterEach(() => {
    mockModuleFields.value = []
    pinnedState.value = ['status', 'priority']
    mockAuth.isPortalLogin.value = false
  })

  it('shows for a plain custom field', () => {
    expect(cardShown([{ id: 10 }, { id: 11 }])).toBe(true)
  })

  it('counts only portal-enabled fields on the support portal', () => {
    mockAuth.isPortalLogin.value = true
    expect(cardShown([{ id: 10 }, { id: 11 }])).toBe(false)
    expect(cardShown([{ id: 10, useOnPortal: true }])).toBe(true)
  })

  it('skips a field the form config marks hidden, rules or not', () => {
    expect(cardShown([{ id: 10, markAsHidden: true }])).toBe(false)
    expect(cardShown([{ id: 10, markAsHidden: true }, { id: 11 }])).toBe(true)
  })

  it('skips fields a form rule hides', () => {
    const props = { isFormRulesAvailable: true, singleFieldRulesStateFn: rulesFn([10]) }
    expect(cardShown([{ id: 10 }, { id: 11 }], props)).toBe(true)
    expect(cardShown([{ id: 10 }], props)).toBe(false)
  })

  it('ignores the rule state when the module carries no form rules', () => {
    expect(cardShown([{ id: 10 }], { singleFieldRulesStateFn: rulesFn([10]) })).toBe(true)
  })

  it('counts a section by its children, and drops a hidden section whole', () => {
    const fields = [
      { id: 20, type: 'section', fields: [{ id: 21 }, { id: 22 }] },
      { id: 30, type: 'section', fields: [{ id: 11 }, { id: 12 }] },
    ]
    const props = (hidden) => ({
      isFormRulesAvailable: true,
      singleFieldRulesStateFn: rulesFn(hidden),
    })
    expect(cardShown(fields, props([21, 22, 11]))).toBe(true)
    expect(cardShown(fields, props([21, 22, 11, 12]))).toBe(false)
  })

  it('treats a missing field list as empty', () => {
    expect(cardShown(undefined)).toBe(false)
  })

  it('follows the panel search: hidden when nothing matches, shown when a field does', async () => {
    mockModuleFields.value = [{ id: 10, title: 'Cost Center' }]
    const wrapper = mountPanel({ moduleName: 'request' })
    state(wrapper).searchQuery = 'no such field'
    await wrapper.vm.$nextTick()
    expect(state(wrapper).hasAdditionalFields).toBe(false)
    state(wrapper).searchQuery = 'cost'
    await wrapper.vm.$nextTick()
    expect(state(wrapper).hasAdditionalFields).toBe(true)
  })

  it('drops the card once its only field is pinned, and lists that key for the Pinned card', () => {
    pinnedState.value = ['custom:10']
    expect(cardShown([{ id: 10 }])).toBe(false)
    expect(state(mountPanel({ moduleName: 'request' })).activePinnedCustomKeys).toEqual([
      'custom:10',
    ])
  })
})

describe('PanelProperties — custom-field sections', () => {
  afterEach(() => {
    mockModuleFields.value = []
    pinnedState.value = ['status', 'priority']
  })

  const sections = (props = {}) => {
    mockModuleFields.value = [{ id: 10, title: 'Cost Center' }]
    return mountPanel({ moduleName: 'request', ...props }).findAllComponents({
      name: 'AdditionalFieldsSection',
    })
  }

  it('renders the unpinned section read-only and relays its model updates', () => {
    mockModuleFields.value = [{ id: 10, title: 'Cost Center' }]
    const wrapper = mountPanel({ moduleName: 'request' })
    const [section] = wrapper.findAllComponents({ name: 'AdditionalFieldsSection' })
    expect(section.props('disabled')).toBe(true)
    section.vm.$emit('update:modelValue', { 10: 'x' })
    expect(wrapper.emitted('update:modelValue')).toEqual([[{ 10: 'x' }]])
  })

  it('relays updates from both the Pinned and the unpinned custom-field sections', () => {
    pinnedState.value = ['status', 'priority', 'custom:10']
    mockModuleFields.value = [
      { id: 10, title: 'Cost Center' },
      { id: 11, title: 'Owner' },
    ]
    const wrapper = mountPanel({ moduleName: 'request' })
    const found = wrapper.findAllComponents({ name: 'AdditionalFieldsSection' })
    expect(found).toHaveLength(2)
    found[0].vm.$emit('update:modelValue', { a: 1 })
    found[1].vm.$emit('update:modelValue', { b: 2 })
    expect(wrapper.emitted('update:modelValue')).toEqual([[{ a: 1 }], [{ b: 2 }]])
  })

  it('marks a field required by its asterisk or by a form rule keyed on its id', () => {
    const [section] = sections({
      isFormRulesAvailable: true,
      singleFieldRulesStateFn: (id) => (id === 11 ? { mandatory: true } : {}),
    })
    const isRequired = section.props('isFieldRequiredFn')
    expect(isRequired({ id: 10, required: true })).toBe(true)
    expect(isRequired({ id: 11 })).toBe(true)
    expect(isRequired({ id: 10 })).toBe(false)
  })

  it('ignores rule-driven mandatory when the module has no form rules', () => {
    const [section] = sections({ singleFieldRulesStateFn: () => ({ mandatory: true }) })
    expect(section.props('isFieldRequiredFn')({ id: 11 })).toBe(false)
  })
})

describe('PanelProperties — System Information card', () => {
  const sectionKeys = (wrapper) => state(wrapper).orderedSectionKeys

  it('is its own card, last in the default order', () => {
    const keys = sectionKeys(mountPanel({ moduleName: 'request' }))
    // 'additional' is absent here only because the mocked form store yields no
    // custom fields — orderedSectionKeys drops that card when it would be empty.
    expect(keys).toEqual(['sla', 'fields', 'requester', 'system'])
  })

  it.each([
    ['request', 'requester'],
    ['problem', 'requesterId'],
    ['change', 'requesterId'],
  ])('drops the requester card when %s hides %s', (moduleName, key) => {
    expect(sectionKeys(mountPanel({ moduleName, hiddenFields: [key] }))).not.toContain('requester')
  })

  it('defaults to the design order, custom-form card above requester info', () => {
    const s = state(mountPanel({ moduleName: 'request' }))
    expect(s.SECTIONS.map((x) => x.key)).toEqual([
      'sla',
      'fields',
      'additional',
      'requester',
      'system',
    ])
  })

  it('carries the audit fields the reference lists', () => {
    const s = state(mountPanel({ moduleName: 'request' }))
    expect(s.systemFieldKeys).toEqual(
      expect.arrayContaining([
        'currentSla',
        'resolutionEscalation',
        'responseEscalation',
        'firstResponseDueBy',
        'firstResponseDate',
        'createdBy',
        'lastUpdatedBy',
        'createdDate',
        'lastUpdatedDate',
        'lastApprovedDate',
      ])
    )
  })

  it('keeps the audit fields out of the Key Information card', () => {
    const s = state(mountPanel({ moduleName: 'request' }))
    const editable = [...s.PRIMARY_FIELD_KEYS, ...s.SECONDARY_FIELD_KEYS]
    for (const key of s.systemFieldKeys) {
      expect(editable).not.toContain(key)
    }
  })
})

describe('PanelProperties — module-specific sections', () => {
  const sectionKeys = (wrapper) => state(wrapper).orderedSectionKeys
  const sectionLabel = (wrapper, key) => state(wrapper).SECTIONS.find((s) => s.key === key)?.label

  // "Key Information" needs no module noun, so it is the same on every module.
  it('names the editable-fields card Key Information on every module', () => {
    for (const moduleName of ['request', 'problem', 'change', 'release']) {
      expect(sectionLabel(mountPanel({ moduleName }), 'fields')).toBe('key_information')
    }
  })

  // The custom-form card does carry the module's noun, as the reference does.
  it('names the custom-form card after the module', () => {
    for (const moduleName of ['request', 'problem', 'change', 'release']) {
      expect(sectionLabel(mountPanel({ moduleName }), 'additional')).toBe(
        `module_information|${moduleName}`
      )
    }
  })

  // Both modules schedule work, so both get the card; Request/Problem do not.
  it('adds the calendar card for change and release only', () => {
    expect(sectionKeys(mountPanel({ moduleName: 'change' }))).toContain('calendar')
    expect(sectionKeys(mountPanel({ moduleName: 'release' }))).toContain('calendar')
    expect(sectionKeys(mountPanel({ moduleName: 'request' }))).not.toContain('calendar')
    expect(sectionKeys(mountPanel({ moduleName: 'problem' }))).not.toContain('calendar')
  })

  it('seats the calendar card between the fields card and requester info', () => {
    for (const moduleName of ['change', 'release']) {
      const keys = sectionKeys(mountPanel({ moduleName }))
      expect(keys.indexOf('calendar')).toBeGreaterThan(keys.indexOf('fields'))
      expect(keys.indexOf('calendar')).toBeLessThan(keys.indexOf('requester'))
    }
  })

  it('names the calendar card after its module', () => {
    expect(sectionLabel(mountPanel({ moduleName: 'change' }), 'calendar')).toBe('Change Calendar')
    expect(sectionLabel(mountPanel({ moduleName: 'release' }), 'calendar')).toBe('Release Calendar')
  })
})

describe('PanelProperties — Current Stage', () => {
  it('leads the change/release field list and is absent elsewhere', () => {
    expect(state(mountPanel({ moduleName: 'change' })).PRIMARY_FIELD_KEYS[0]).toBe('currentStage')
    expect(state(mountPanel({ moduleName: 'release' })).PRIMARY_FIELD_KEYS[0]).toBe('currentStage')
    expect(state(mountPanel({ moduleName: 'request' })).PRIMARY_FIELD_KEYS).not.toContain(
      'currentStage'
    )
  })

  it('resolves the stage key against the module own stage list', () => {
    expect(
      state(mountPanel({ moduleName: 'change', changeStage: 'implementation' })).currentStageLabel
    ).toBe('Implementation')
    expect(
      state(mountPanel({ moduleName: 'release', changeStage: 'deployment' })).currentStageLabel
    ).toBe('Deployment')
  })

  it('falls back to --- when the ticket has no stage', () => {
    expect(state(mountPanel({ moduleName: 'change' })).currentStageLabel).toBe('---')
  })

  it('renders read-only, with no update handler', () => {
    const props = state(mountPanel({ moduleName: 'change', changeStage: 'planning' })).fieldProps(
      'currentStage'
    )
    expect(props.label).toBe('Planning')
    expect(props.accent).toBe(true)
    expect(props['onUpdate:modelValue']).toBeUndefined()
  })
})

// Status is pinned by default, so the callout has to follow it into the Pinned
// card — otherwise it only appeared once the user unpinned Status.
describe('PanelProperties — Back to Planning placement', () => {
  // The default stubs drop slot content, which is where both cards live.
  const slotStubs = {
    MCollapse: { template: '<div><slot /></div>' },
    MCollapsePanel: {
      props: ['stableKey'],
      template: '<div class="panel" :data-panel="stableKey"><slot /></div>',
    },
    FlotoScrollView: { template: '<div><slot /></div>' },
  }

  const mountWithSlots = (props = {}) =>
    shallowMount(PanelProperties, {
      props: {
        moduleName: 'change',
        resource: { ...baseResource, backToPlanning: true },
        modelValue: {},
        changeStage: 'review',
        ...props,
      },
      global: { stubs: slotStubs },
    })

  const cards = (wrapper) => wrapper.findAllComponents({ name: 'BackToPlanningCard' })
  const panelOf = (card) => card.element.closest('.panel')?.dataset.panel

  it('renders the callout exactly once, in the card Status lives in', () => {
    pinnedState.value = ['status', 'priority']
    const wrapper = mountWithSlots()
    expect(cards(wrapper)).toHaveLength(1)
    expect(panelOf(cards(wrapper)[0])).toBe('pinned')
  })

  it('follows Status into the fields card when Status is unpinned', () => {
    pinnedState.value = ['priority']
    const wrapper = mountWithSlots()
    expect(cards(wrapper)).toHaveLength(1)
    expect(panelOf(cards(wrapper)[0])).toBe('fields')
  })

  it('sits directly under the Status row, not at the end of the card', () => {
    pinnedState.value = ['status', 'priority']
    const wrapper = mountWithSlots()
    const panel = wrapper.find('[data-panel="pinned"]')
    const children = Array.from(panel.element.children)
    const cardIndex = children.indexOf(cards(wrapper)[0].element)
    const statusIndex = wrapper
      .findAllComponents({ name: 'PinnableFieldRow' })
      .findIndex((row) => row.props('label') === 'status')
    expect(statusIndex).toBeGreaterThanOrEqual(0)
    expect(cardIndex).toBe(statusIndex + 1)
  })

  it('passes the stage context the callout needs to decide whether to show', () => {
    pinnedState.value = ['status']
    const card = cards(mountWithSlots({ disabled: true }))[0]
    expect(card.props('moduleName')).toBe('change')
    expect(card.props('changeStage')).toBe('review')
    expect(card.props('disabled')).toBe(true)
  })

  it('routes the callout status change through the panel field handler', () => {
    pinnedState.value = ['status']
    const wrapper = mountWithSlots()
    cards(wrapper)[0].vm.$emit('change', { statusId: 42 })
    expect(wrapper.emitted('update:modelValue').at(-1)).toEqual([{ statusId: 42 }])
  })
})

// "View more" also feeds fieldsExpanded (alongside search/filter), which
// reveals the secondary field rows and flips ViewMoreToggle's own label.
describe('PanelProperties — ViewMoreToggle wiring', () => {
  it("ViewMoreToggle's toggle flips fieldsExpanded", async () => {
    const wrapper = mountPanel()
    const toggle = wrapper.findComponent({ name: 'ViewMoreToggle' })
    expect(state(wrapper).fieldsExpanded).toBe(false)

    toggle.vm.$emit('toggle')
    await wrapper.vm.$nextTick()
    expect(state(wrapper).fieldsExpanded).toBe(true)

    toggle.vm.$emit('toggle')
    await wrapper.vm.$nextTick()
    expect(state(wrapper).fieldsExpanded).toBe(false)
  })
})

// The expand icon opens the same edit popover as the header pencil, so the
// panel only asks for it; it never owns a modal of its own. Hidden when closed.
describe('PanelProperties — edit popover entry point', () => {
  const mountWithHeaders = (props = {}) => {
    mockModuleFields.value = [{ id: 10 }]
    const wrapper = shallowMount(PanelProperties, {
      props: { moduleName: 'request', resource: baseResource, modelValue: {}, ...props },
      global: {
        stubs: {
          MCollapse: { template: '<div><slot /></div>' },
          MCollapsePanel: {
            props: ['stableKey'],
            template: '<section :data-key="stableKey"><slot name="header" /></section>',
          },
          MTooltip: { template: '<div><slot name="trigger" /></div>' },
          MIcon: { template: '<i v-bind="$attrs" />' },
        },
      },
    })
    mockModuleFields.value = []
    return wrapper
  }
  const expandIcons = (props) => mountWithHeaders(props).findAll('.pp-panel-expand-icon')

  it('offers the expand control on an editable ticket', () => {
    expect(expandIcons()).toHaveLength(1)
  })

  it('offers it on a form-rules module too, since the popover runs the rules', () => {
    expect(expandIcons({ isFormRulesAvailable: true })).toHaveLength(1)
  })

  it('hides the expand control on a read-only ticket', () => {
    expect(expandIcons({ disabled: true })).toHaveLength(0)
  })

  it('emits edit on click instead of opening a local modal', async () => {
    const wrapper = mountWithHeaders()
    await wrapper.find('.pp-panel-expand-icon').trigger('click')
    expect(wrapper.emitted('edit')).toHaveLength(1)
    expect(wrapper.findComponent({ name: 'FieldsFormModal' }).exists()).toBe(false)
  })
})

describe('PanelProperties — SLA history button', () => {
  it('shows the SLA history button by default', () => {
    expect(mountPanel().find('.sla-history-btn').exists()).toBe(true)
  })

  it('hides it for approvers who may not see SLA history', () => {
    expect(mountPanel({ showSlaHistory: false }).find('.sla-history-btn').exists()).toBe(false)
  })
})
