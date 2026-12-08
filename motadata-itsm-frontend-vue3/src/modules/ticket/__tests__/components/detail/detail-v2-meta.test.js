import { describe, it, expect, beforeEach, vi } from 'vitest'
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
vi.mock('@/state/status/helpers', () => ({
  // Every module's list carries the same id here so one baseResource works
  // across the per-module cases below; the component picks the list by module.
  useStatusComputed: () => ({
    requestStatus: { value: [{ id: 5, name: 'In Progress', color: '#00f' }] },
    problemStatus: { value: [{ id: 5, name: 'In Progress', color: '#00f' }] },
    changeStatus: {
      value: [
        { id: 5, name: 'In Progress', color: '#00f' },
        { id: 6, name: 'In Progress', color: '#00f', stage: 'planning' },
      ],
    },
    releaseStatus: {
      value: [
        { id: 5, name: 'In Progress', color: '#00f' },
        { id: 6, name: 'In Progress', color: '#00f', stage: 'planning' },
      ],
    },
  }),
}))
vi.mock('@/state/priority/helpers', () => ({
  usePriorityComputed: () => ({ priorities: { value: [{ id: 2, name: 'P1', color: '#f00' }] } }),
}))
vi.mock('@/state/change-type/helpers', () => ({
  useChangeTypeComputed: () => ({
    changeTypes: { value: [{ id: 7, name: 'Standard', color: '#0a0' }] },
  }),
}))
vi.mock('@/state/release-type/helpers', () => ({
  useReleaseTypeComputed: () => ({
    releaseTypes: { value: [{ id: 9, name: 'Minor', color: '#00a' }] },
  }),
}))
vi.mock('@/state/ai-text-intelligence', () => ({
  useAiTextIntelligenceComputed: () => ({ hasAiLicense: { value: true } }),
}))
vi.mock('@/filters/duration', () => ({ default: () => '1w 4d' }))

const work = { rootCause: {}, workaround: {} }
vi.mock('@/components/conversation/api', () => ({
  getWorkApi: () => Promise.resolve(work),
}))

import PrimaryRowV2 from '@/modules/ticket/components/detail/primary-row-v2.vue'
import { clearTicketWorkCache } from '@/modules/ticket/composables/useTicketWork'

const baseResource = { id: 1, statusId: 5, priorityId: 2, subject: 'S', name: 'CHG-1' }

function mountPrimaryRow(props = {}) {
  return shallowMount(PrimaryRowV2, {
    props: { resource: baseResource, now: moment(), ...props },
  })
}

const metaKeys = (wrapper) => wrapper.vm.metaEntries.map((e) => e.key)
const entry = (wrapper, key) => wrapper.vm.metaEntries.find((e) => e.key === key)

describe('PrimaryRowV2 — per-module meta bar', () => {
  beforeEach(() => {
    work.rootCause = {}
    work.workaround = {}
    clearTicketWorkCache()
  })

  it('keeps the request meta bar to status/priority/assignee/sla', () => {
    const keys = metaKeys(mountPrimaryRow({ moduleName: 'request' }))
    expect(keys).not.toContain('type')
    expect(keys).not.toContain('schedule')
    expect(keys).not.toContain('root_cause')
  })

  it('adds type and the scheduled window for a change', () => {
    const wrapper = mountPrimaryRow({
      moduleName: 'change',
      resource: {
        ...baseResource,
        changeTypeId: 7,
        startDate: 1700000000000,
        endDate: 1700100000000,
      },
    })
    expect(metaKeys(wrapper)).toContain('type')
    expect(entry(wrapper, 'type').value).toBe('Standard')
    expect(entry(wrapper, 'schedule').label).toBe('scheduled')
    expect(entry(wrapper, 'schedule').value).toContain('→')
  })

  it('labels the release window "Release Schedule" and names the release type', () => {
    const wrapper = mountPrimaryRow({
      moduleName: 'release',
      resource: { ...baseResource, releaseTypeId: 9, startDate: 1700000000000 },
    })
    expect(entry(wrapper, 'type').value).toBe('Minor')
    expect(entry(wrapper, 'schedule').label).toBe('Release Schedule')
  })

  // A change/release status only means something inside its stage — "Requested"
  // reads very differently under Submitted than under Review.
  it('names the stage alongside the status for change and release', () => {
    for (const moduleName of ['change', 'release']) {
      const wrapper = mountPrimaryRow({
        moduleName,
        resource: { ...baseResource, statusId: 6 },
      })
      expect(entry(wrapper, 'status').value).toMatch(/: In Progress$/)
      expect(entry(wrapper, 'status').value).not.toBe('In Progress')
    }
  })

  it('leaves the status alone on modules without stages', () => {
    const wrapper = mountPrimaryRow({ moduleName: 'request' })
    expect(entry(wrapper, 'status').value).toBe('In Progress')
  })

  // A status whose stage list has no entry (a closed change) must not leak the
  // raw key into the bar.
  it('falls back to the plain status name when the stage is unknown', () => {
    const wrapper = mountPrimaryRow({ moduleName: 'change' })
    expect(entry(wrapper, 'status').value).toBe('In Progress')
  })

  // The bar keeps a stable shape: an unset type is a placeholder, not a gap.
  it('holds the type entry with a placeholder when no type is set', () => {
    const wrapper = mountPrimaryRow({ moduleName: 'release', resource: baseResource })
    expect(metaKeys(wrapper)).toContain('type')
    expect(entry(wrapper, 'type').value).toBe('---')
    expect(entry(wrapper, 'type').color).toBeUndefined()
  })

  it('omits the schedule entry when neither end of the window is set', () => {
    const wrapper = mountPrimaryRow({ moduleName: 'change', resource: baseResource })
    expect(metaKeys(wrapper)).not.toContain('schedule')
  })

  it('reports outstanding approvals for a change, after SLA', () => {
    const wrapper = mountPrimaryRow({ moduleName: 'change', pendingApprovalCount: 2 })
    const keys = metaKeys(wrapper)
    expect(keys[keys.length - 1]).toBe('approvals')
    expect(entry(wrapper, 'approvals').value).toBe('count_pending|2')
  })

  it('hides the approvals entry when nothing is pending', () => {
    expect(
      metaKeys(mountPrimaryRow({ moduleName: 'change', pendingApprovalCount: 0 }))
    ).not.toContain('approvals')
  })

  it('reports an unanalysed problem as not identified / not available', () => {
    const wrapper = mountPrimaryRow({ moduleName: 'problem' })
    expect(entry(wrapper, 'root_cause').value).toBe('Not Identified')
    expect(entry(wrapper, 'workaround').value).toBe('not_available')
  })

  it('treats empty markup in a work unit as no content', async () => {
    work.rootCause = { text: '<p></p>' }
    work.workaround = { text: '<p>Reboot the AP</p>' }
    const wrapper = mountPrimaryRow({ moduleName: 'problem' })
    await new Promise((r) => setTimeout(r))
    expect(entry(wrapper, 'root_cause').value).toBe('Not Identified')
    expect(entry(wrapper, 'workaround').value).toBe('available')
  })
})
