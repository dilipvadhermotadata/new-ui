import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, named) => (named ? `${k}|${Object.values(named).join('|')}` : k),
    tc: (k) => k,
  }),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'change', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => String(v)),
}))

import DownTimeItem from '../../../components/change-down-times/down-time-item.vue'

describe('down-time-item.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const schedule = {
    startTime: 1700000000000,
    endTime: 1700003600000,
    description: 'Planned downtime',
  }
  const resource = { id: 1, rollOutDateStartTime: 1700000000000, rollOutDateEndTime: 1700100000000 }

  const mount = (props = {}) =>
    shallowMount(DownTimeItem, {
      props: { schedule, resource, count: 1, disabled: false, ...props },
    })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  // A saved entry is edited in place now (live pickers + an inline description
  // card), so there is no whole-entry edit mode to enter or leave.
  it('labels the entry by its position', () => {
    expect(mount({ count: 2 }).find('.dti-label').text()).toBe('down_time_count|2')
  })

  it('emits remove with schedule on handleRemove', () => {
    const wrapper = mount()
    wrapper.vm.handleRemove()
    expect(wrapper.emitted('remove')[0][0]).toEqual(schedule)
  })

  it('commits a date change as the whole entry', () => {
    const wrapper = mount()
    wrapper.vm.commit({ startTime: 42 })
    expect(wrapper.emitted('submit')[0][0]).toEqual({ ...schedule, startTime: 42 })
  })

  it('only commits the description once saved', () => {
    const wrapper = mount()
    wrapper.vm.toggleEdit()
    expect(wrapper.vm.isEditingDesc).toBe(true)
    expect(wrapper.vm.draftDescription).toBe('Planned downtime')
    wrapper.vm.draftDescription = 'Rescheduled'
    expect(wrapper.emitted('submit')).toBeUndefined()
    wrapper.vm.saveDescription()
    expect(wrapper.vm.isEditingDesc).toBe(false)
    expect(wrapper.emitted('submit')[0][0]).toEqual({ ...schedule, description: 'Rescheduled' })
  })

  it('discards the draft description on cancel', () => {
    const wrapper = mount()
    wrapper.vm.toggleEdit()
    wrapper.vm.draftDescription = 'Discarded'
    wrapper.vm.toggleEdit()
    expect(wrapper.vm.isEditingDesc).toBe(false)
    expect(wrapper.emitted('submit')).toBeUndefined()
  })
})
