import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount as fullMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n, opts) => ({ name: `${m}.${n}`, params: opts?.params })),
  }),
}))

vi.mock('@/state/ai-text-intelligence', () => ({
  useAiTextIntelligenceComputed: () => ({ hasAiLicense: { value: true } }),
}))

vi.mock('@/filters/datetime', () => ({ default: vi.fn((v) => `dt-${v}`) }))
vi.mock('@/filters/duration', () => ({ default: vi.fn((v) => `dur-${v}`) }))

vi.mock('moment', () => ({
  default: { unix: vi.fn((v) => ({ diff: () => 0 })) },
}))

vi.mock('@constants', () => ({
  default: { CHANGE: 'change', RELEASE: 'release' },
}))

vi.mock('@components/data-picker/release-reason-type-picker.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@components/data-picker/release-risk-type-picker.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@components/data-picker/release-type-picker.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@components/resource/resource-list-title.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@components/data-picker/company-picker.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@components/table/list-table-custom-field-value.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('@/components/sentiment-indicator.vue', () => ({ default: { template: '<div />' } }))
vi.mock('@data/qualification', () => ({
  dropdownTypeMap: {
    requestType: () => ({
      options: [
        { text: 'Service Request', key: 'service_request' },
        { text: 'Incident', key: 'incident' },
      ],
    }),
  },
}))

import ListTableRow from '../list-table-row.vue'

const COLUMNS_KEYS = [
  'subject',
  'requesterId',
  'createdTime',
  'technicianId',
  'statusId',
  'priorityId',
  'dueBy',
  'responseDue',
  'affectedServices',
  'resolutionDueLevel',
  'groupId',
  'urgencyId',
  'createdById',
  'updatedById',
  'impactId',
  'categoryId',
  'departmentId',
  'companyId',
  'sourceId',
  'locationId',
  'supportLevel',
  'natureOfProblem',
  'knownError',
  'business-service',
  'updatedTime',
  'lastResolvedTime',
  'lastClosedTime',
  'lastApprovedDate',
  'ticketAge',
  'approvalStatus',
  'digitalSignatureApprovalStatus',
  'lastDigitalSignatureApprovedDate',
  'closedBy',
  'resolvedBy',
  'tags',
  'totalResolutionTime',
  'closedTimeDuration',
  'sentiment',
  '12345',
  'unknownColumn',
]

const emitOnMount = (extraEmits = ['update:model-value']) => ({
  template: '<div />',
  props: ['modelValue'],
  emits: ['update:model-value', 'change'],
  setup(_, { emit }) {
    extraEmits.forEach((e) => emit(e, 'v'))
  },
})

const stubs = {
  MCheckbox: {
    template: '<input type="checkbox" />',
    emits: ['change'],
    setup(_, { emit }) {
      emit('change', { target: { checked: true } })
    },
  },
  FlotoUserDrawer: { template: '<div />' },
  FlotoTechnicianPicker: emitOnMount(),
  FlotoStatusPicker: emitOnMount(),
  FlotoPriorityPicker: emitOnMount(),
  FlotoBusinessServicePicker: emitOnMount(),
  FlotoDueDatePicker: { template: '<div />' },
  FlotoTechnicianGroupPicker: emitOnMount(),
  FlotoUrgencyPicker: emitOnMount(),
  FlotoImpactPicker: emitOnMount(),
  FlotoCategoryPicker: emitOnMount(),
  FlotoDepartmentPicker: emitOnMount(),
  FlotoSourcePicker: emitOnMount(),
  FlotoLocationPicker: emitOnMount(),
  FlotoSupportLevelPicker: emitOnMount(),
  FlotoDropdownPicker: emitOnMount(),
  FlotoRiskTypePicker: emitOnMount(),
  FlotoChangeTypePicker: emitOnMount(),
  FlotoReasonTypePicker: emitOnMount(),
}

describe('ticket ListTableRow', () => {
  const item = {
    id: 1,
    name: 'TKT-1',
    subject: 'subj',
    archived: false,
    statusId: 5,
    requesterId: 2,
    createdAt: 1700000000000,
    technicianId: 3,
    priorityId: 4,
    dueBy: 1700000001000,
    oldDueBy: 1700000002000,
    responseDue: 1700000003000,
    oldResponseDue: 1700000004000,
    affectedServices: [1, 2],
    groupId: 6,
    urgencyId: 7,
    createdBy: 8,
    lastUpdatedByData: {},
    impactId: 9,
    categoryId: 10,
    departmentId: 11,
    companyId: 12,
    sourceId: 13,
    locationId: 14,
    supportLevel: 'gold',
    natureOfProblem: 'proactive',
    knownError: 'true',
    businessServiceId: 15,
    riskTypeId: 16,
    changeTypeId: 17,
    releaseTypeId: 18,
    reasonType: 'r',
    changeImplementor: 19,
    releaseEngineer: 20,
    changeManager: 21,
    releaseManager: 22,
    changeReviewer: 23,
    releaseReviewer: 24,
    qaManager: 25,
    updatedAt: 1700000005000,
    startDate: 1700000006000,
    endDate: 1700000007000,
    lastResolvedTime: 1700000008000,
    lastClosedTime: 1700000009000,
    lastApprovedDate: 1700000010000,
    ticketAge: 5000,
    approvalStatus: 'pending',
    digitalSignatureApprovalStatus: 'signed',
    lastDigitalSignatureApprovedDate: 1700000011000,
    closedBy: 26,
    resolvedBy: 27,
    tags: ['a', 'b'],
    resolutionTime: 500,
    serviceCatalogId: 99,
    sentiment: 'positive',
    hasSecondaryTickets: false,
    requesterData: { id: 1, name: 'R', email: 'r@e.com' },
  }

  const columns = COLUMNS_KEYS.map((k) => ({ key: k, name: k }))

  const baseProps = {
    index: 0,
    columnWidths: [100, 200],
    moduleName: 'request',
    item,
    currentCursorPosition: 0,
    selectedItemIds: [],
    activeItem: null,
    onRowClick: vi.fn(),
    toggleSelectItem: vi.fn(),
    update: vi.fn(),
    columns,
    selectable: true,
    view: 'list',
  }

  beforeEach(() => vi.clearAllMocks())

  const mount = (props = {}) =>
    fullMount(ListTableRow, {
      attachTo: document.createElement('div'),
      props: { ...baseProps, ...props },
      global: {
        stubs,
        provide: {
          activeTechniciansContext: { activeTechnicians: [] },
          suggestedFieldValuesContext: {
            suggestedFieldValues: [{ refId: 1, suggestedCategoryId: 5, suggestedGroupId: 6 }],
          },
        },
      },
    })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('renders in split view', () => {
    expect(mount({ view: 'split' }).exists()).toBe(true)
  })

  it('suggestedValues computes when matching id', () => {
    const w = mount()
    expect(w.vm.$.setupState.suggestedValues).toBeTruthy()
  })

  it('suggestedValues undefined when no match', () => {
    const w = mount({ item: { ...item, id: 999 } })
    expect(w.vm.$.setupState.suggestedValues).toBeUndefined()
  })

  it('getClosedTimeDurationDiffFn returns 0 when closedTime less than createdAt', () => {
    const w = mount({ item: { ...item, lastClosedTime: 100, createdAt: 200 } })
    expect(w.vm.$.setupState.getClosedTimeDurationDiffFn).toBe(0)
  })

  it('getClosedTimeDurationDiffFn returns undefined when missing data', () => {
    const w = mount({ item: { ...item, lastClosedTime: null, createdAt: null } })
    expect(w.vm.$.setupState.getClosedTimeDurationDiffFn).toBeUndefined()
  })

  it('getTicketRoute returns route name', () => {
    const w = mount()
    const route = w.vm.$.setupState.getTicketRoute(item)
    expect(route.name).toBe('ticket.view')
  })

  it('maps requestType service_request to its label', () => {
    const w = mount({
      columns: [{ key: 'requestType', name: 'request_type' }],
      item: { ...item, requestType: 'service_request' },
    })
    expect(w.vm.$.setupState.requestTypeLabel).toBe('Service Request')
    expect(w.text()).toContain('Service Request')
  })

  it('maps requestType incident to its label', () => {
    const w = mount({
      columns: [{ key: 'requestType', name: 'request_type' }],
      item: { ...item, requestType: 'incident' },
    })
    expect(w.vm.$.setupState.requestTypeLabel).toBe('Incident')
  })

  it('falls back to --- when requestType is empty or unknown', () => {
    const empty = mount({
      columns: [{ key: 'requestType', name: 'request_type' }],
      item: { ...item, requestType: undefined },
    })
    expect(empty.vm.$.setupState.requestTypeLabel).toBe('---')
    const unknown = mount({
      columns: [{ key: 'requestType', name: 'request_type' }],
      item: { ...item, requestType: 'bogus' },
    })
    expect(unknown.vm.$.setupState.requestTypeLabel).toBe('---')
  })

  it('renders for change module', () => {
    expect(mount({ moduleName: 'change' }).exists()).toBe(true)
  })

  it('renders for release module', () => {
    expect(mount({ moduleName: 'release' }).exists()).toBe(true)
  })

  it('renders item without sentiment', () => {
    expect(mount({ item: { ...item, sentiment: null } }).exists()).toBe(true)
  })

  it('renders selected row state', () => {
    expect(mount({ selectedItemIds: [1] }).exists()).toBe(true)
  })

  it('handles non-selectable', () => {
    expect(mount({ selectable: false }).exists()).toBe(true)
  })

  it('handles dueBy negative branch', () => {
    expect(mount({ item: { ...item, dueBy: -1 } }).exists()).toBe(true)
  })

  it('handles null lastClosedTime/lastApprovedDate', () => {
    expect(
      mount({ item: { ...item, lastClosedTime: null, lastApprovedDate: null } }).exists()
    ).toBe(true)
  })

  it('handles no tags', () => {
    expect(mount({ item: { ...item, tags: [] } }).exists()).toBe(true)
  })

  it('triggers row click handler', () => {
    const onRowClick = vi.fn()
    const w = mount({ onRowClick })
    w.find('tr').trigger('click')
    expect(onRowClick).toHaveBeenCalled()
  })

  it('renders for various column sets and views', () => {
    expect(mount({ view: 'list' }).exists()).toBe(true)
    expect(mount({ view: 'condensed' }).exists()).toBe(true)
    expect(mount({ item: { ...item, dueBy: 0 } }).exists()).toBe(true)
    expect(mount({ item: { ...item, responseDue: -1 } }).exists()).toBe(true)
    expect(mount({ item: { ...item, supportLevel: null } }).exists()).toBe(true)
    expect(mount({ item: { ...item, ticketAge: 0 } }).exists()).toBe(true)
    expect(mount({ item: { ...item, approvalStatus: null } }).exists()).toBe(true)
    expect(mount({ item: { ...item, digitalSignatureApprovalStatus: null } }).exists()).toBe(true)
    expect(mount({ item: { ...item, lastDigitalSignatureApprovedDate: null } }).exists()).toBe(true)
    expect(mount({ item: { ...item, closedBy: null } }).exists()).toBe(true)
    expect(mount({ item: { ...item, resolvedBy: null } }).exists()).toBe(true)
    expect(
      mount({ item: { ...item, resolutionTime: 0, statusId: 5 }, closedStatusId: 5 }).exists()
    ).toBe(true)
    expect(mount({ item: { ...item, lastClosedTime: 100, createdAt: 200 } }).exists()).toBe(true)
  })

  it('renders item with archived true', () => {
    expect(mount({ item: { ...item, archived: true } }).exists()).toBe(true)
  })

  describe('requester column', () => {
    const requester = { id: 2, text: 'john (john@motadata.com)', avatar: 'avatars/john.png' }

    // Renders the trigger slot the way FlotoDropdownPicker does, so the row's own
    // trigger markup is what gets asserted.
    const pickerWithTrigger = (currentItem) => ({
      template:
        '<div class="requester-picker"><slot name="trigger" :current-item="currentItem" /></div>',
      props: ['modelValue', 'disabled'],
      setup: () => ({ currentItem }),
    })

    const pickerThatEmits = (value) => ({
      template: '<div />',
      props: ['modelValue', 'disabled'],
      emits: ['update:model-value'],
      setup(_, { emit }) {
        emit('update:model-value', value)
      },
    })

    const mountWithPicker = (picker, props = {}) =>
      fullMount(ListTableRow, {
        attachTo: document.createElement('div'),
        props: { ...baseProps, ...props },
        global: {
          stubs: {
            ...stubs,
            FlotoRequesterPicker: picker,
            FlotoUserAvatar: {
              props: ['avatar', 'size'],
              template: '<div class="user-avatar" :data-avatar="avatar" :data-size="size" />',
            },
          },
          provide: {
            activeTechniciansContext: { activeTechnicians: [] },
            suggestedFieldValuesContext: { suggestedFieldValues: [] },
          },
        },
      })

    it('renders selected requester avatar and name in the trigger', () => {
      const trigger = mountWithPicker(pickerWithTrigger(requester)).find(
        '.requester-picker-trigger'
      )
      expect(trigger.exists()).toBe(true)
      expect(trigger.text()).toContain('john (john@motadata.com)')
      expect(trigger.attributes('title')).toBe('john (john@motadata.com)')

      const avatar = trigger.find('.user-avatar')
      expect(avatar.exists()).toBe(true)
      expect(avatar.attributes('data-avatar')).toBe('avatars/john.png')
      expect(avatar.attributes('data-size')).toBe('20')
    })

    it('renders the trigger without crashing when nothing is selected', () => {
      const trigger = mountWithPicker(pickerWithTrigger(undefined)).find(
        '.requester-picker-trigger'
      )
      expect(trigger.exists()).toBe(true)
      expect(trigger.text()).toBe('')
      expect(trigger.find('.user-avatar').attributes('data-avatar')).toBeUndefined()
    })

    it('trigger is focusable and actionable when the row is editable', () => {
      const trigger = mountWithPicker(pickerWithTrigger(requester)).find(
        '.requester-picker-trigger'
      )
      expect(trigger.attributes('role')).toBe('button')
      expect(trigger.attributes('tabindex')).toBe('0')
      expect(trigger.classes()).toContain('cursor-pointer')
    })

    it('trigger is inert when the ticket is archived', () => {
      const trigger = mountWithPicker(pickerWithTrigger(requester), {
        item: { ...item, archived: true },
      }).find('.requester-picker-trigger')
      expect(trigger.attributes('role')).toBeUndefined()
      expect(trigger.attributes('tabindex')).toBe('-1')
      expect(trigger.classes()).toContain('pointer-events-none')
      expect(trigger.classes()).toContain('cursor-not-allowed')
    })

    it('updates the ticket when a different requester is picked', () => {
      const update = vi.fn()
      mountWithPicker(pickerThatEmits(42), { update })
      expect(update).toHaveBeenCalledWith({
        id: item.id,
        serviceCatalogId: item.serviceCatalogId,
        requesterId: 42,
      })
    })

    it('does not update when the picked requester is unchanged or empty', () => {
      const update = vi.fn()
      mountWithPicker(pickerThatEmits(item.requesterId), { update })
      mountWithPicker(pickerThatEmits(undefined), { update })
      // Sibling pickers also emit on mount, so only requester updates matter here.
      expect(update.mock.calls.filter(([payload]) => 'requesterId' in payload)).toHaveLength(0)
    })
  })

  it('renders with empty suggestedFieldValuesContext', () => {
    const w = fullMount(ListTableRow, {
      attachTo: document.createElement('div'),
      props: baseProps,
      global: {
        stubs,
        provide: { activeTechniciansContext: {}, suggestedFieldValuesContext: {} },
      },
    })
    expect(w.exists()).toBe(true)
  })
})
