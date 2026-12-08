import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import moment from 'moment'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, named) => (named ? `${k}|${Object.values(named).join('|')}` : k),
    tc: (k) => k,
  }),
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

// `key`, not `id`: the SLA tag matches statuses by key (runSla lives there).
const mockRequestStatus = vi.hoisted(() => ({
  value: [{ id: 1, key: 1, name: 'Open', color: '#0f0', runSla: true }],
}))

const mockAvailableModules = vi.hoisted(() => ({ value: ['request', 'problem', 'purchase'] }))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: mockAvailableModules }),
}))
// The component picks its status list per module; every list points at the same
// mock so one fixture resource resolves across all of them.
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    requestStatus: mockRequestStatus,
    problemStatus: mockRequestStatus,
    changeStatus: mockRequestStatus,
    releaseStatus: mockRequestStatus,
  }),
}))

const mockPriorities = vi.hoisted(() => ({ value: [{ id: 1, name: 'High', color: '#f00' }] }))
vi.mock('@/state/priority/helpers', () => ({
  usePriorityComputed: () => ({ priorities: mockPriorities }),
}))

const mockChangeTypes = vi.hoisted(() => ({ value: [{ id: 1, name: 'Normal', color: '#00f' }] }))
vi.mock('@/state/change-type/helpers', () => ({
  useChangeTypeComputed: () => ({ changeTypes: mockChangeTypes }),
}))

const mockReleaseTypes = vi.hoisted(() => ({ value: [{ id: 1, name: 'Major', color: '#0ff' }] }))
vi.mock('@/state/release-type/helpers', () => ({
  useReleaseTypeComputed: () => ({ releaseTypes: mockReleaseTypes }),
}))

const mockHasAiLicense = vi.hoisted(() => ({ value: true }))
vi.mock('@/state/ai-text-intelligence', () => ({
  useAiTextIntelligenceComputed: () => ({ hasAiLicense: mockHasAiLicense }),
}))

const mockProblemWork = vi.hoisted(() => ({
  value: { rootCause: { text: '' }, workaround: { text: '' } },
}))
vi.mock('@/modules/ticket/composables/useTicketWork', () => ({
  useTicketWork: () => ({ work: mockProblemWork }),
}))

vi.mock('@/filters/duration', () => ({
  default: (diff) => `${Math.round(Math.abs(diff) / 1000)}s`,
}))

import PrimaryRowV2 from '@/modules/ticket/components/detail/primary-row-v2.vue'

const now = moment()

function mountRow(props = {}) {
  return shallowMount(PrimaryRowV2, {
    props: {
      resource: { id: 1, statusId: 1, priorityId: 1 },
      moduleName: 'request',
      now,
      ...props,
    },
  })
}

describe('TicketPrimaryRowV2', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockHasAiLicense.value = true
    mockProblemWork.value = { rootCause: { text: '' }, workaround: { text: '' } }
  })

  it('renders status and priority entries from the resource', () => {
    const wrapper = mountRow()
    expect(wrapper.vm.metaEntries.find((e) => e.key === 'status').value).toBe('Open')
    expect(wrapper.vm.metaEntries.find((e) => e.key === 'priority').value).toBe('High')
  })

  it('shows unassigned when there is no technician', () => {
    const wrapper = mountRow({ resource: { id: 1, statusId: 1, priorityId: 1 } })
    expect(wrapper.vm.metaEntries.find((e) => e.key === 'assignee').value).toBe('unassigned')
  })

  it('shows sentiment entry when AI licensed, on request module, not portal', () => {
    const wrapper = mountRow({
      resource: { id: 1, statusId: 1, priorityId: 1, sentiment: 'positive' },
    })
    expect(wrapper.vm.metaEntries.some((e) => e.key === 'sentiment')).toBe(true)
  })

  it('hides sentiment entry in portal mode even when licensed', () => {
    const wrapper = mountRow({
      resource: { id: 1, statusId: 1, priorityId: 1, sentiment: 'positive' },
      isPortal: true,
    })
    expect(wrapper.vm.metaEntries.some((e) => e.key === 'sentiment')).toBe(false)
  })

  it('hides sentiment entry when there is no AI license', () => {
    mockHasAiLicense.value = false
    const wrapper = mountRow({
      resource: { id: 1, statusId: 1, priorityId: 1, sentiment: 'positive' },
    })
    expect(wrapper.vm.metaEntries.some((e) => e.key === 'sentiment')).toBe(false)
  })

  it('adds type and schedule entries for change/release modules', () => {
    const wrapper = mountRow({
      resource: {
        id: 1,
        statusId: 1,
        priorityId: 1,
        changeTypeId: 1,
        startDate: 1000,
        endDate: 2000,
      },
      moduleName: 'change',
    })
    expect(wrapper.vm.metaEntries.some((e) => e.key === 'type')).toBe(true)
    expect(wrapper.vm.metaEntries.some((e) => e.key === 'schedule')).toBe(true)
  })

  it('does not add type/schedule entries for the request module', () => {
    const wrapper = mountRow({
      resource: {
        id: 1,
        statusId: 1,
        priorityId: 1,
        changeTypeId: 1,
        startDate: 1000,
        endDate: 2000,
      },
      moduleName: 'request',
    })
    expect(wrapper.vm.metaEntries.some((e) => e.key === 'type')).toBe(false)
    expect(wrapper.vm.metaEntries.some((e) => e.key === 'schedule')).toBe(false)
  })

  it('adds problem-specific entries for the problem module', () => {
    const wrapper = mountRow({
      resource: { id: 1, statusId: 1, priorityId: 1 },
      moduleName: 'problem',
    })
    expect(wrapper.vm.metaEntries.some((e) => e.key === 'root_cause')).toBe(true)
    expect(wrapper.vm.metaEntries.some((e) => e.key === 'workaround')).toBe(true)
  })

  it('marks root cause as Identified when work text is present', () => {
    mockProblemWork.value = { rootCause: { text: '<p>Found it</p>' }, workaround: { text: '' } }
    const wrapper = mountRow({
      resource: { id: 1, statusId: 1, priorityId: 1 },
      moduleName: 'problem',
    })
    const entry = wrapper.vm.metaEntries.find((e) => e.key === 'root_cause')
    expect(entry.value).toBe('Identified')
  })

  it('carries the SLA as a danger tag, not a meta entry, when dueBy has passed', () => {
    const past = now.clone().subtract(1, 'day').valueOf()
    const wrapper = mountRow({
      resource: { id: 1, statusId: 1, priorityId: 1, dueBy: past },
    })
    expect(wrapper.vm.metaEntries.some((e) => e.key === 'sla')).toBe(false)
    const tag = wrapper.vm.systemTags.find((tg) => tg.key === 'sla')
    expect(tag.tone).toBe('danger')
    expect(tag.label).toBe('sla_overdue')
    // The countdown the removed KPI carried survives on the pill's tooltip.
    expect(tag.tooltip).toContain('overdue_by')
  })

  // Only exception states earn a pill, as V1's system-tags-row did: a healthy
  // countdown is on every ticket with an SLA policy, so it would say nothing.
  // The due date itself lives on in the sidebar's SLA field.
  it('carries no SLA tag while the due date is still ahead', () => {
    const future = now.clone().add(1, 'day').valueOf()
    const wrapper = mountRow({
      resource: { id: 1, statusId: 1, priorityId: 1, dueBy: future },
    })
    expect(wrapper.vm.systemTags.find((tg) => tg.key === 'sla')).toBeUndefined()
  })

  // The legacy portal header showed Overdue to requesters; V2 keeps that.
  it('keeps the SLA tag in portal mode', () => {
    const past = now.clone().subtract(1, 'day').valueOf()
    const wrapper = mountRow({
      resource: { id: 1, statusId: 1, priorityId: 1, dueBy: past },
      isPortal: true,
    })
    expect(wrapper.vm.systemTags.some((tg) => tg.key === 'sla')).toBe(true)
  })

  // OLA and first-response breaches used to be technician-only; the V1 portal
  // header showed them, so V2 keeps them for requesters too.
  it.each([
    ['ola', { olaViolated: true }, 'ola_violated'],
    ['ola', { olaDueBy: now.clone().subtract(1, 'day').valueOf() }, 'ola_overdue'],
    ['first_response', { responseDueViolated: true }, 'first_response_sla_violate'],
    [
      'first_response',
      { responseDue: now.clone().subtract(1, 'day').valueOf(), firstResponseTime: 0 },
      'first_response_overdue',
    ],
  ])('keeps the %s pill in portal mode (%j)', (key, fields, label) => {
    const wrapper = mountRow({
      resource: { id: 1, statusId: 1, priorityId: 1, ...fields },
      isPortal: true,
    })
    const tag = wrapper.vm.systemTags.find((tg) => tg.key === key)
    expect(tag).toBeDefined()
    expect(tag.label).toBe(label)
  })

  it('does not show OLA or first-response pills outside the request module', () => {
    const wrapper = mountRow({
      moduleName: 'problem',
      isPortal: true,
      resource: { id: 1, statusId: 1, priorityId: 1, olaViolated: true, responseDueViolated: true },
    })
    const keys = wrapper.vm.systemTags.map((tg) => tg.key)
    expect(keys).not.toContain('ola')
    expect(keys).not.toContain('first_response')
  })

  it('emits the tab jump for a clickable tag and the spam clear for a closed one', () => {
    const wrapper = mountRow({
      resource: { id: 1, statusId: 1, priorityId: 1, identifiedAsProblem: true, spam: true },
    })
    const problemTag = wrapper.vm.systemTags.find((tg) => tg.key === 'identified_as_problem')
    const spamTag = wrapper.vm.systemTags.find((tg) => tg.key === 'spam')
    expect(problemTag.clickable).toBe(true)
    expect(spamTag.tone).toBe('danger')

    const row = wrapper.findComponent({ name: 'DetailMetaRow' })
    row.vm.$emit('tag-click', problemTag)
    row.vm.$emit('tag-close', spamTag)
    expect(wrapper.emitted('identifiedAsProblem')).toBeTruthy()
    expect(wrapper.emitted('change')[0]).toEqual([{ spam: false }])
  })

  it('hides status/priority/assignee entries listed in hiddenFields', () => {
    const wrapper = mountRow({
      resource: { id: 1, statusId: 1, priorityId: 1, technicianId: 7 },
      hiddenFields: ['statusId', 'technicianId'],
    })
    const keys = wrapper.vm.metaEntries.map((e) => e.key)
    expect(keys).toContain('priority')
    expect(keys).not.toContain('status')
    expect(keys).not.toContain('assignee')
  })

  it('keeps every entry when no allowedFields list is given (technician view)', () => {
    const keys = mountRow().vm.metaEntries.map((e) => e.key)
    expect(keys).toEqual(expect.arrayContaining(['status', 'priority', 'assignee']))
  })

  it('drops entries outside the portal allowedFields list, as the sidebar does', () => {
    const wrapper = mountRow({
      moduleName: 'change',
      isPortal: true,
      resource: { id: 1, statusId: 1, priorityId: 1, changeTypeId: 1, startDate: 1, endDate: 2 },
      allowedFields: ['statusId', 'endDate'],
    })
    const keys = wrapper.vm.metaEntries.map((e) => e.key)
    expect(keys).toContain('status')
    expect(keys).toContain('schedule')
    expect(keys).not.toContain('priority')
    expect(keys).not.toContain('assignee')
    expect(keys).not.toContain('type')
    const schedule = wrapper.vm.metaEntries.find((e) => e.key === 'schedule')
    expect(schedule.value.startsWith('—')).toBe(true)
  })

  it('shows pending approval count for change/release when not portal', () => {
    const wrapper = mountRow({
      resource: { id: 1, statusId: 1, priorityId: 1 },
      moduleName: 'change',
      pendingApprovalCount: 3,
    })
    const entry = wrapper.vm.metaEntries.find((e) => e.key === 'approvals')
    expect(entry.value).toContain('3')
  })
})
