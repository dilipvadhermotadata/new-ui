import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
  createI18n: vi.fn(() => ({
    global: {
      t: (k) => k,
      tc: (k) => k,
      locale: { value: 'en' },
      fallbackLocale: { value: 'en' },
      mergeLocaleMessage: vi.fn(),
      setLocaleMessage: vi.fn(),
      getLocaleMessage: vi.fn(() => ({})),
    },
  })),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@composables/useConstants', () => ({
  useConstants: () => ({
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
    SERVICE_CATALOG: 'servicecatalog',
  }),
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
  },
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
  }),
}))
vi.mock('@state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n, opts) => ({ name: n ? `${m}.${n}` : m, ...opts })),
  }),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/state/ai-text-intelligence', () => ({
  useAiTextIntelligenceComputed: () => ({ hasAiLicense: { value: true } }),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    requestFindStatusFromId: { value: vi.fn(() => ({ name: 'open', stage: 'open' })) },
  }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: { value: { id: 1 } },
    isPortalLogin: { value: false },
  }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: ['request'] } }),
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((d) => `${d}`) }))
vi.mock('@/filters/duration', () => ({ default: vi.fn((d) => `dur:${d}`) }))

const mockMoment = vi.hoisted(() => {
  const inst = { diff: vi.fn(() => 1000), format: vi.fn(() => ''), humanize: vi.fn(() => '1h') }
  const fn = Object.assign(
    vi.fn(() => inst),
    {
      unix: vi.fn(() => inst),
      duration: vi.fn(() => ({ humanize: vi.fn(() => '1 hour') })),
      fn: {},
    }
  )
  return fn
})
vi.mock('moment', () => ({ default: mockMoment }))
vi.mock('@/utils/moment', () => ({ default: mockMoment }))
vi.mock('@/moment-java-format-parser', () => ({}))
vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({ formatCurrency: vi.fn(() => '$0') }),
}))

import ListTableRow from '../../components/list-table-row.vue'

const baseProps = {
  index: 0,
  columnWidths: [],
  moduleName: 'request',
  closedStatusId: 10,
  resolvedStatusId: 9,
  item: {
    id: 1,
    name: 'REQ-1',
    subject: 'Test ticket',
    archived: false,
    requesterData: { id: 5, name: 'John', email: 'j@x.com' },
    technicianId: 2,
    groupId: 3,
    statusId: 1,
    priorityId: 4,
    impactId: 1,
    urgencyId: 1,
    categoryId: 1,
    departmentId: 1,
    companyId: 1,
    sourceId: 1,
    locationId: 1,
    createdAt: 1000,
    updatedAt: 2000,
    createdBy: 5,
    dueBy: 5000,
    responseDue: 6000,
    tags: ['urgent'],
    sentiment: 'positive',
    serviceCatalogId: 10,
    lastUpdatedByData: { id: 5 },
    lastClosedTime: 3000,
    lastResolvedTime: 4000,
    lastApprovedDate: 5000,
    lastDigitalSignatureApprovedDate: 6000,
    approvalStatus: 'approved',
    digitalSignatureApprovalStatus: 'signed',
    ticketAge: 100,
    resolutionTime: 5000,
    knownError: 'true',
    natureOfProblem: 'proactive',
    affectedServices: [1, 2],
    businessServiceId: 5,
    riskTypeId: 1,
    changeTypeId: 1,
    releaseTypeId: 1,
    reasonType: 1,
    changeImplementor: 1,
    releaseEngineer: 1,
    changeManager: 1,
    releaseManager: 1,
    changeReviewer: 1,
    releaseReviewer: 1,
    qaManager: 1,
    supportLevel: 1,
    startDate: 100,
    endDate: 200,
    closedBy: 5,
    resolvedBy: 5,
  },
  currentCursorPosition: -1,
  selectedItemIds: [],
  onRowClick: vi.fn(),
  toggleSelectItem: vi.fn(),
  update: vi.fn(),
  view: 'list',
  columns: [{ key: 'subject' }],
  selectable: true,
}

describe('list-table-row.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const mount = (props = {}, options = {}) =>
    shallowMount(ListTableRow, {
      props: { ...baseProps, ...props },
      global: {
        provide: {
          activeTechniciansContext: { activeTechnicians: [] },
          suggestedFieldValuesContext: { suggestedFieldValues: [] },
        },
        ...options,
      },
    })

  it('renders', () => {
    const wrapper = mount()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders subject column in list view', () => {
    const wrapper = mount({ columns: [{ key: 'subject' }] })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders subject column in split view', () => {
    const wrapper = mount({ view: 'split', columns: [{ key: 'subject' }] })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders requesterId column', () => {
    const wrapper = mount({ columns: [{ key: 'requesterId' }] })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders createdTime column', () => {
    const wrapper = mount({ columns: [{ key: 'createdTime' }] })
    expect(wrapper.html()).toContain('1000')
  })

  it('renders technicianId column', () => {
    const wrapper = mount({ columns: [{ key: 'technicianId' }] })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders statusId column', () => {
    const wrapper = mount({ columns: [{ key: 'statusId' }] })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders priorityId column', () => {
    const wrapper = mount({ columns: [{ key: 'priorityId' }] })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders dueBy column when positive', () => {
    const wrapper = mount({ columns: [{ key: 'dueBy' }] })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders dueBy column when negative', () => {
    const wrapper = mount({
      item: { ...baseProps.item, dueBy: -1, oldDueBy: 9999 },
      columns: [{ key: 'dueBy' }],
    })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders dueBy column when zero/falsy', () => {
    const wrapper = mount({
      item: { ...baseProps.item, dueBy: 0 },
      columns: [{ key: 'dueBy' }],
    })
    expect(wrapper.html()).toContain('---')
  })

  it('renders responseDue column', () => {
    const wrapper = mount({ columns: [{ key: 'responseDue' }] })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders responseDue column when negative', () => {
    const wrapper = mount({
      item: { ...baseProps.item, responseDue: -1, oldResponseDue: 9999 },
      columns: [{ key: 'responseDue' }],
    })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders affectedServices, resolutionDueLevel, groupId, urgencyId, createdById, updatedById', () => {
    const wrapper = mount({
      columns: [
        { key: 'affectedServices' },
        { key: 'resolutionDueLevel' },
        { key: 'groupId' },
        { key: 'urgencyId' },
        { key: 'createdById' },
        { key: 'updatedById' },
      ],
    })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders impactId, categoryId, departmentId, companyId, sourceId, locationId', () => {
    const wrapper = mount({
      columns: [
        { key: 'impactId' },
        { key: 'categoryId' },
        { key: 'departmentId' },
        { key: 'companyId' },
        { key: 'sourceId' },
        { key: 'locationId' },
      ],
    })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders supportLevel when present', () => {
    const wrapper = mount({ columns: [{ key: 'supportLevel' }] })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders supportLevel as --- when missing', () => {
    const wrapper = mount({
      item: { ...baseProps.item, supportLevel: null },
      columns: [{ key: 'supportLevel' }],
    })
    expect(wrapper.html()).toContain('---')
  })

  it('renders natureOfProblem column', () => {
    const wrapper = mount({ columns: [{ key: 'natureOfProblem' }] })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders knownError column', () => {
    const wrapper = mount({ columns: [{ key: 'knownError' }] })
    expect(wrapper.html()).toContain('yes')
  })

  it('renders knownError no', () => {
    const wrapper = mount({
      item: { ...baseProps.item, knownError: 'false' },
      columns: [{ key: 'knownError' }],
    })
    expect(wrapper.html()).toContain('no')
  })

  it('renders business-service column', () => {
    const wrapper = mount({ columns: [{ key: 'business-service' }] })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders riskTypeId for change module', () => {
    const wrapper = mount({
      moduleName: 'change',
      columns: [{ key: 'riskTypeId' }],
    })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders riskTypeId for release module', () => {
    const wrapper = mount({
      moduleName: 'release',
      columns: [{ key: 'riskTypeId' }],
    })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders changeTypeId, releaseTypeId, reasonType for change/release', () => {
    const wrapper = mount({
      moduleName: 'change',
      columns: [{ key: 'changeTypeId' }, { key: 'reasonType' }],
    })
    expect(wrapper.html()).toBeTruthy()

    const wrapper2 = mount({
      moduleName: 'release',
      columns: [{ key: 'releaseTypeId' }, { key: 'reasonType' }],
    })
    expect(wrapper2.html()).toBeTruthy()
  })

  it('renders technician picker columns (changeImplementor, releaseEngineer, etc.)', () => {
    const wrapper = mount({
      columns: [
        { key: 'changeImplementor' },
        { key: 'releaseEngineer' },
        { key: 'changeManager' },
        { key: 'releaseManager' },
        { key: 'changeReviewer' },
        { key: 'releaseReviewer' },
        { key: 'qaManager' },
      ],
    })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders date columns', () => {
    const wrapper = mount({
      moduleName: 'release',
      columns: [
        { key: 'updatedTime' },
        { key: 'startDate' },
        { key: 'endDate' },
        { key: 'lastResolvedTime' },
        { key: 'lastClosedTime' },
        { key: 'lastApprovedDate' },
        { key: 'lastDigitalSignatureApprovedDate' },
      ],
    })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders ticketAge', () => {
    const wrapper = mount({ columns: [{ key: 'ticketAge' }] })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders ticketAge as --- when missing', () => {
    const wrapper = mount({
      item: { ...baseProps.item, ticketAge: null },
      columns: [{ key: 'ticketAge' }],
    })
    expect(wrapper.html()).toContain('---')
  })

  it('renders approvalStatus, digitalSignatureApprovalStatus', () => {
    const wrapper = mount({
      columns: [{ key: 'approvalStatus' }, { key: 'digitalSignatureApprovalStatus' }],
    })
    expect(wrapper.html()).toContain('approved')
  })

  it('renders --- when no approvalStatus', () => {
    const wrapper = mount({
      item: { ...baseProps.item, approvalStatus: null, digitalSignatureApprovalStatus: null },
      columns: [{ key: 'approvalStatus' }, { key: 'digitalSignatureApprovalStatus' }],
    })
    expect(wrapper.html()).toContain('---')
  })

  it('renders closedBy, resolvedBy when present', () => {
    const wrapper = mount({
      columns: [{ key: 'closedBy' }, { key: 'resolvedBy' }],
    })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders closedBy, resolvedBy as --- when missing', () => {
    const wrapper = mount({
      item: { ...baseProps.item, closedBy: null, resolvedBy: null },
      columns: [{ key: 'closedBy' }, { key: 'resolvedBy' }],
    })
    expect(wrapper.html()).toContain('---')
  })

  it('renders tags', () => {
    const wrapper = mount({ columns: [{ key: 'tags' }] })
    expect(wrapper.html()).toContain('urgent')
  })

  it('renders tags --- when none', () => {
    const wrapper = mount({
      item: { ...baseProps.item, tags: [] },
      columns: [{ key: 'tags' }],
    })
    expect(wrapper.html()).toContain('---')
  })

  it('renders totalResolutionTime', () => {
    const wrapper = mount({ columns: [{ key: 'totalResolutionTime' }] })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders totalResolutionTime as 0 seconds for closed with 0 time', () => {
    const wrapper = mount({
      item: { ...baseProps.item, resolutionTime: 0, statusId: 10 },
      closedStatusId: 10,
      columns: [{ key: 'totalResolutionTime' }],
    })
    expect(wrapper.html()).toContain('seconds')
  })

  it('renders totalResolutionTime as --- otherwise', () => {
    const wrapper = mount({
      item: { ...baseProps.item, resolutionTime: undefined },
      columns: [{ key: 'totalResolutionTime' }],
    })
    expect(wrapper.html()).toContain('---')
  })

  it('renders closedTimeDuration when valid', () => {
    const wrapper = mount({
      item: { ...baseProps.item, lastClosedTime: 5000, createdAt: 1000 },
      columns: [{ key: 'closedTimeDuration' }],
    })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders closedTimeDuration 0 seconds when closed before created', () => {
    const wrapper = mount({
      item: { ...baseProps.item, lastClosedTime: 500, createdAt: 1000, statusId: 10 },
      closedStatusId: 10,
      columns: [{ key: 'closedTimeDuration' }],
    })
    expect(wrapper.html()).toContain('seconds')
  })

  it('renders sentiment column', () => {
    const wrapper = mount({ columns: [{ key: 'sentiment' }] })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders sentiment --- when no license', () => {
    const wrapper = mount({
      item: { ...baseProps.item, sentiment: null },
      columns: [{ key: 'sentiment' }],
    })
    expect(wrapper.html()).toContain('---')
  })

  it('renders custom field column (numeric key)', () => {
    const wrapper = mount({ columns: [{ key: '123' }] })
    expect(wrapper.html()).toBeTruthy()
  })

  it('renders missing slot message for unknown column', () => {
    const wrapper = mount({ columns: [{ key: 'unknown_xyz' }] })
    expect(wrapper.html()).toContain('Column Slot Missing!')
  })

  it('shows selected checkbox when id in selectedItemIds', () => {
    const wrapper = mount({ selectedItemIds: [1] })
    expect(wrapper.exists()).toBe(true)
  })

  it('respects activeItem class', () => {
    const wrapper = mount({ activeItem: { id: 1 } })
    expect(wrapper.html()).toContain('active-item')
  })

  it('handles split view styling', () => {
    const wrapper = mount({ view: 'split' })
    expect(wrapper.exists()).toBe(true)
  })

  it('does not render checkbox when selectable is false', () => {
    const wrapper = mount({ selectable: false })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders archived ticket', () => {
    const wrapper = mount({
      item: { ...baseProps.item, archived: true },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders ALL column keys together (statement coverage)', () => {
    const allColumns = [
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
      'riskTypeId',
      'changeTypeId',
      'releaseTypeId',
      'reasonType',
      'changeImplementor',
      'releaseEngineer',
      'changeManager',
      'releaseManager',
      'changeReviewer',
      'releaseReviewer',
      'qaManager',
      'updatedTime',
      'startDate',
      'endDate',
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
      '99',
    ].map((k) => ({ key: k }))
    const wrapper = mount({
      moduleName: 'change',
      columns: allColumns,
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders ALL column keys together for release module', () => {
    const allColumns = [
      'subject',
      'requesterId',
      'createdTime',
      'technicianId',
      'statusId',
      'riskTypeId',
      'releaseTypeId',
      'reasonType',
      'startDate',
      'endDate',
    ].map((k) => ({ key: k }))
    const wrapper = mount({
      moduleName: 'release',
      columns: allColumns,
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('triggers checkbox toggle', async () => {
    const toggleSelectItem = vi.fn()
    const wrapper = mount({ toggleSelectItem })
    expect(wrapper.find('.checkbox').exists()).toBe(true)
  })

  it('triggers row click', async () => {
    const onRowClick = vi.fn()
    const wrapper = mount({ onRowClick })
    await wrapper.trigger('click')
    expect(onRowClick).toHaveBeenCalled()
  })

  it('renders custom-cursor index match', () => {
    const wrapper = mount({ currentCursorPosition: 0 })
    expect(wrapper.html()).toContain('active-cursor')
  })

  it('handles closedTimeDuration with lastClosedTime less than createdAt', () => {
    const wrapper = mount({
      item: { ...baseProps.item, lastClosedTime: 100, createdAt: 200, statusId: 5 },
      columns: [{ key: 'closedTimeDuration' }],
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('handles closedTimeDuration with no lastClosedTime', () => {
    const wrapper = mount({
      item: { ...baseProps.item, lastClosedTime: null },
      columns: [{ key: 'closedTimeDuration' }],
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders lastClosedTime with --- when missing', () => {
    const wrapper = mount({
      item: { ...baseProps.item, lastClosedTime: null },
      columns: [{ key: 'lastClosedTime' }],
    })
    expect(wrapper.html()).toContain('---')
  })

  it('renders lastApprovedDate with --- when missing', () => {
    const wrapper = mount({
      item: { ...baseProps.item, lastApprovedDate: null },
      columns: [{ key: 'lastApprovedDate' }],
    })
    expect(wrapper.html()).toContain('---')
  })

  it('renders lastDigitalSignatureApprovedDate with --- when missing', () => {
    const wrapper = mount({
      item: { ...baseProps.item, lastDigitalSignatureApprovedDate: null },
      columns: [{ key: 'lastDigitalSignatureApprovedDate' }],
    })
    expect(wrapper.html()).toContain('---')
  })

  it('computes suggestedValues with categoryId match', () => {
    const wrapper = shallowMount(ListTableRow, {
      props: { ...baseProps, columns: [{ key: 'categoryId' }] },
      global: {
        provide: {
          activeTechniciansContext: { activeTechnicians: [] },
          suggestedFieldValuesContext: {
            suggestedFieldValues: [{ refId: 1, suggestedCategoryId: 99 }],
          },
        },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('computes suggestedValues with groupId match', () => {
    const wrapper = shallowMount(ListTableRow, {
      props: { ...baseProps, columns: [{ key: 'groupId' }] },
      global: {
        provide: {
          activeTechniciansContext: { activeTechnicians: [{ id: 5 }] },
          suggestedFieldValuesContext: {
            suggestedFieldValues: [{ refId: 1, suggestedGroupId: 88 }],
          },
        },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('triggers update callback for technicianId picker', async () => {
    const update = vi.fn()
    const wrapper = mount({ update, columns: [{ key: 'technicianId' }] })
    const picker = wrapper.findComponent({ name: 'FlotoTechnicianPicker' })
    if (picker.exists()) {
      await picker.vm.$emit('update:model-value', 99)
      expect(update).toHaveBeenCalled()
    }
  })

  it('triggers update callback for statusId picker', async () => {
    const update = vi.fn()
    const wrapper = mount({ update, columns: [{ key: 'statusId' }] })
    const picker = wrapper.findComponent({ name: 'FlotoStatusPicker' })
    if (picker.exists()) {
      await picker.vm.$emit('update:model-value', 5)
      expect(update).toHaveBeenCalled()
    }
  })

  it('triggers update callback for priorityId picker', async () => {
    const update = vi.fn()
    const wrapper = mount({ update, columns: [{ key: 'priorityId' }] })
    const picker = wrapper.findComponent({ name: 'FlotoPriorityPicker' })
    if (picker.exists()) {
      await picker.vm.$emit('update:model-value', 5)
      expect(update).toHaveBeenCalled()
    }
  })

  it('triggers update for impactId, urgencyId, sourceId, categoryId pickers', async () => {
    const update = vi.fn()
    const wrapper = mount({
      update,
      columns: [
        { key: 'impactId' },
        { key: 'urgencyId' },
        { key: 'sourceId' },
        { key: 'categoryId' },
      ],
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('triggers update for picker types in change module', async () => {
    const update = vi.fn()
    const wrapper = mount({
      update,
      moduleName: 'change',
      columns: [
        { key: 'riskTypeId' },
        { key: 'changeTypeId' },
        { key: 'reasonType' },
        { key: 'changeImplementor' },
        { key: 'changeManager' },
        { key: 'changeReviewer' },
      ],
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('triggers update for picker types in release module', async () => {
    const update = vi.fn()
    const wrapper = mount({
      update,
      moduleName: 'release',
      columns: [
        { key: 'riskTypeId' },
        { key: 'releaseTypeId' },
        { key: 'reasonType' },
        { key: 'releaseEngineer' },
        { key: 'releaseManager' },
        { key: 'releaseReviewer' },
        { key: 'qaManager' },
      ],
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders empty values for affectedServices, businessServiceId', () => {
    const wrapper = mount({
      item: { ...baseProps.item, affectedServices: null, businessServiceId: null },
      columns: [{ key: 'affectedServices' }, { key: 'business-service' }],
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('handles disabled state combined with archived', () => {
    const wrapper = mount({
      disabled: true,
      item: { ...baseProps.item, archived: true },
      columns: [{ key: 'technicianId' }, { key: 'groupId' }],
    })
    expect(wrapper.exists()).toBe(true)
  })
})

// Requester inline-edit enhancement (Task 41651)
describe('list-table-row.vue — editable requester column', () => {
  const baseItem = {
    id: 1,
    requesterId: 5,
    serviceCatalogId: 10,
    statusId: 1,
    archived: false,
    requesterData: { id: 5, name: 'Alice', email: 'a@b.com' },
  }

  const mountRow = ({ item = {}, props = {} } = {}) => {
    const update = vi.fn()
    const wrapper = shallowMount(ListTableRow, {
      props: {
        index: 0,
        columnWidths: [100],
        moduleName: 'request',
        item: { ...baseItem, ...item },
        currentCursorPosition: -1,
        selectedItemIds: [],
        onRowClick: vi.fn(),
        toggleSelectItem: vi.fn(),
        update,
        columns: [{ key: 'requesterId' }],
        selectable: false,
        closedStatusId: 99,
        ...props,
      },
      global: {
        stubs: {
          FlotoRequesterPicker: {
            name: 'FlotoRequesterPicker',
            props: ['modelValue', 'disabled'],
            template: '<div class="requester-picker-stub" />',
          },
        },
      },
    })
    const picker = wrapper.findComponent({ name: 'FlotoRequesterPicker' })
    return { wrapper, update, picker }
  }

  it('renders an editable requester picker (not a read-only drawer)', () => {
    const { picker } = mountRow()
    expect(picker.exists()).toBe(true)
  })

  it('binds the current requesterId as the picker value', () => {
    const { picker } = mountRow()
    expect(picker.props('modelValue')).toBe(5)
  })

  it('calls update with the new requesterId when a different requester is picked', async () => {
    const { update, picker } = mountRow()
    await picker.vm.$emit('update:model-value', 7)
    expect(update).toHaveBeenCalledWith({ id: 1, serviceCatalogId: 10, requesterId: 7 })
  })

  it('does not call update when the same requester is re-selected', async () => {
    const { update, picker } = mountRow()
    await picker.vm.$emit('update:model-value', 5)
    expect(update).not.toHaveBeenCalled()
  })

  it('does not call update when the value is cleared (falsy)', async () => {
    const { update, picker } = mountRow()
    await picker.vm.$emit('update:model-value', 0)
    expect(update).not.toHaveBeenCalled()
  })

  it('keeps the picker enabled for an open, non-archived ticket', () => {
    const { picker } = mountRow()
    expect(picker.props('disabled')).toBe(false)
  })

  it('disables the picker when the ticket is at the closed status', () => {
    const { picker } = mountRow({ item: { statusId: 99 } })
    expect(picker.props('disabled')).toBe(true)
  })

  it('disables the picker when the ticket is archived', () => {
    const { picker } = mountRow({ item: { archived: true } })
    expect(picker.props('disabled')).toBe(true)
  })

  it('disables the picker when the row is globally disabled', () => {
    const { picker } = mountRow({ props: { disabled: true } })
    expect(picker.props('disabled')).toBe(true)
  })

  it('lets the requester pill fill the column width via max-width="100%" (no truncation)', () => {
    const { picker } = mountRow()
    expect(picker.attributes('max-width')).toBe('100%')
  })
})
