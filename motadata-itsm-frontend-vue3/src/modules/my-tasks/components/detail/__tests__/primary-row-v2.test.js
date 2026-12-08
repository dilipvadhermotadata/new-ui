import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    taskStatus: ref([{ id: 1, name: 'Open', color: 'blue' }]),
  }),
}))
vi.mock('@/state/priority/helpers', () => ({
  usePriorityComputed: () => ({
    priorities: ref([{ id: 3, name: 'High', color: 'red' }]),
  }),
}))
vi.mock('@/state/task/helpers', () => ({
  useTaskComputed: () => ({
    taskTypeOptions: ref([{ id: 9, name: 'Investigation' }]),
  }),
}))

const mockReferenceLink = ref(undefined)
vi.mock('@/modules/my-tasks/composables/useTaskReferenceLink', () => ({
  useTaskReferenceLink: () => mockReferenceLink,
}))

import PrimaryRowV2 from '@/modules/my-tasks/components/detail/primary-row-v2.vue'
import DetailMetaRow from '@/components/detail-card/detail-meta-row.vue'

function mountRow(resource, extra = {}) {
  return shallowMount(PrimaryRowV2, { props: { resource, ...extra } })
}

function entriesOf(wrapper) {
  return wrapper.findComponent(DetailMetaRow).props('entries')
}

describe('MyTaskPrimaryRowV2 — meta entries', () => {
  it('maps status/priority/task type by id, with colors from the store lists', () => {
    const entries = entriesOf(
      mountRow({ statusId: 1, priorityId: 3, taskTypeId: 9, timeRange: {} })
    )
    expect(entries).toEqual(
      expect.arrayContaining([
        { key: 'status', label: 'status', color: 'blue', value: 'Open' },
        { key: 'priority', label: 'priority', color: 'red', value: 'High' },
        { key: 'task_type', label: 'type', value: 'Investigation' },
      ])
    )
  })

  it('shows unassigned when there is no technician', () => {
    const entries = entriesOf(mountRow({ timeRange: {} }))
    expect(entries).toContainEqual({ key: 'assignee', label: 'assignee', value: 'unassigned' })
  })

  it('renders the due date from timeRange.endTime, falling back to ---', () => {
    expect(entriesOf(mountRow({ timeRange: { endTime: 500 } }))).toContainEqual({
      key: 'due',
      label: 'due_by',
      value: 'dt:500',
    })
    expect(entriesOf(mountRow({ timeRange: {} }))).toContainEqual({
      key: 'due',
      label: 'due_by',
      value: '---',
    })
  })

  it('includes reference only when the task has one', () => {
    expect(entriesOf(mountRow({ timeRange: {}, reference: 'REQ-1' }))).toContainEqual({
      key: 'reference',
      label: 'reference',
      value: 'REQ-1',
    })
    expect(entriesOf(mountRow({ timeRange: {} })).some((e) => e.key === 'reference')).toBe(false)
  })

  it('omits status/priority/task type entries when the ids do not resolve', () => {
    const entries = entriesOf(mountRow({ timeRange: {} }))
    expect(entries.some((e) => e.key === 'status')).toBe(false)
    expect(entries.some((e) => e.key === 'priority')).toBe(false)
    expect(entries.some((e) => e.key === 'task_type')).toBe(false)
  })
})

describe('MyTaskPrimaryRowV2 — requester field access', () => {
  const full = {
    statusId: 1,
    priorityId: 3,
    taskTypeId: 9,
    technicianId: 4,
    timeRange: { endTime: 5 },
  }

  it('keeps every entry when no allow-list is given (technician view)', () => {
    expect(entriesOf(mountRow(full)).map((e) => e.key)).toEqual([
      'status',
      'priority',
      'assignee',
      'task_type',
      'due',
    ])
  })

  it('drops the entries whose field is not in the allow-list, as the sidebar does', () => {
    const entries = entriesOf(mountRow(full, { allowedSystemFields: ['statusId', 'endTime'] }))
    expect(entries.map((e) => e.key)).toEqual(['status', 'due'])
  })

  it('hides everything form-driven when the allow-list is empty', () => {
    const entries = entriesOf(
      mountRow({ ...full, reference: 'REQ-1' }, { allowedSystemFields: [] })
    )
    expect(entries.map((e) => e.key)).toEqual(['reference'])
  })
})

describe('MyTaskPrimaryRowV2 — clickable reference', () => {
  const DetailMetaRowStub = {
    name: 'DetailMetaRow',
    props: ['entries'],
    template:
      '<div><template v-for="entry in entries" :key="entry.key"><slot name="entry-icon" :entry="entry" /></template></div>',
  }
  const mountWithSlot = (resource) =>
    shallowMount(PrimaryRowV2, {
      props: { resource },
      global: { stubs: { DetailMetaRow: DetailMetaRowStub } },
    })

  it('renders the reference as a FlotoLink to the parent record', () => {
    mockReferenceLink.value = { name: 'project.view', params: { id: 1 } }
    const wrapper = mountWithSlot({
      timeRange: {},
      reference: 'PRJ-1',
      parentId: 1,
      moduleName: 'project',
    })
    const link = wrapper.findComponent({ name: 'FlotoLink' })
    expect(link.exists()).toBe(true)
    expect(link.text()).toBe('PRJ-1')
    expect(wrapper.findComponent({ name: 'DetailMetaRow' }).props('entries')).toContainEqual({
      key: 'reference',
      label: 'reference',
      value: '',
    })
    mockReferenceLink.value = undefined
  })

  it('stays plain text when there is nowhere to link (portal / unknown parent)', () => {
    const wrapper = mountWithSlot({ timeRange: {}, reference: 'PRJ-1' })
    expect(wrapper.findComponent({ name: 'FlotoLink' }).exists()).toBe(false)
  })
})
