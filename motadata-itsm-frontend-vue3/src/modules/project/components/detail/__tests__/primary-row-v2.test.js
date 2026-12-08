import { describe, it, expect, vi } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/state/priority/helpers', () => ({
  usePriorityComputed: () => ({ priorities: ref([{ id: 2, name: 'High', color: '#f00' }]) }),
}))
vi.mock('@/state/project-type/helpers', () => ({
  useProjectTypeComputed: () => ({ projectTypeOptions: ref([{ id: 5, name: 'Infra' }]) }),
}))
vi.mock('@/modules/project/helpers/status', () => ({
  default: () => [{ key: 'open', text: 'Open', color: '#ff0' }],
}))
vi.mock('@/components/detail-card/detail-meta-row.vue', () => ({
  default: { name: 'DetailMetaRow', template: '<div />', props: ['entries'] },
}))

import PrimaryRowV2 from '@/modules/project/components/detail/primary-row-v2.vue'

const ALL_FIELDS = ['priorityId', 'projectTypeId', 'technicianId', 'endDate']

async function entriesFor(resource, availableFields = ALL_FIELDS) {
  const wrapper = mount(PrimaryRowV2, { props: { resource, availableFields } })
  await flushPromises()
  return wrapper.findComponent({ name: 'DetailMetaRow' }).props('entries')
}

describe('ProjectPrimaryRowV2', () => {
  it('lays the legacy primary row out in order', async () => {
    const entries = await entriesFor({})
    expect(entries.map((e) => e.key)).toEqual([
      'status',
      'priority',
      'projectType',
      'owner',
      'milestones',
      'tasks',
      'completion',
      'endDate',
    ])
    const by = Object.fromEntries(entries.map((e) => [e.key, e.value]))
    expect(by.status).toBe('---')
    expect(by.priority).toBe('---')
    expect(by.projectType).toBe('none')
    expect(by.owner).toBe('unassigned')
    expect(by.milestones).toBe('0')
    expect(by.endDate).toBe('---')
  })

  it('resolves status, priority and type through their stores', async () => {
    const entries = await entriesFor({
      projectStatus: 'open',
      priorityId: 2,
      projectTypeId: 5,
      technicianId: 9,
      completedMilestone: 1,
      completedTask: 3,
      completedProject: 50,
      endDate: 777,
    })
    const by = Object.fromEntries(entries.map((e) => [e.key, e]))
    expect(by.status).toMatchObject({ value: 'Open', color: '#ff0' })
    expect(by.priority).toMatchObject({ value: 'High', color: '#f00' })
    expect(by.projectType.value).toBe('Infra')
    // The user drawer draws the owner's name; the entry carries no text of its own.
    expect(by.owner.value).toBe('')
    expect(by.completion.value).toBe('50%')
    expect(by.endDate.value).toBe('dt:777')
  })

  it('drops form-driven entries the project form does not carry', async () => {
    const entries = await entriesFor({}, [])
    expect(entries.map((e) => e.key)).toEqual(['status', 'milestones', 'tasks', 'completion'])
  })

  it('drops the end date when the requester-access list omits it', async () => {
    const entries = await entriesFor({ endDate: 777 }, ['priorityId', 'technicianId'])
    expect(entries.map((e) => e.key)).toEqual([
      'status',
      'priority',
      'owner',
      'milestones',
      'tasks',
      'completion',
    ])
  })
})

describe('ProjectPrimaryRowV2 completion bar', () => {
  it('draws the shared 56×4 line bar before the percentage', async () => {
    const wrapper = mount(PrimaryRowV2, {
      props: { resource: { completedProject: 58 }, availableFields: ALL_FIELDS },
      global: {
        stubs: {
          DetailMetaRow: {
            props: ['entries'],
            template:
              '<div><template v-for="e in entries" :key="e.key"><slot name="entry-icon" :entry="e" /></template></div>',
          },
          ProgressViewer: {
            name: 'ProgressViewer',
            props: ['modelValue', 'type', 'size', 'showInfo'],
            template: '<i />',
          },
          FlotoDot: true,
          FlotoUserDrawer: true,
        },
      },
    })
    await flushPromises()
    const bars = wrapper.findAllComponents({ name: 'ProgressViewer' })
    expect(bars).toHaveLength(1)
    expect(bars[0].props()).toMatchObject({
      modelValue: 58,
      type: 'line',
      size: ['56px', 4],
      showInfo: false,
    })
  })
})
