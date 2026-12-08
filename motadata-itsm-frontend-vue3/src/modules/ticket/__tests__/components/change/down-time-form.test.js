import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'change', id: '1' }, query: {}, meta: {} }),
}))

import DownTimeForm from '../../../components/change-down-times/down-time-form.vue'

describe('down-time-form.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  const resource = {
    id: 1,
    rollOutDateStartTime: 1700000000000,
    rollOutDateEndTime: 1700100000000,
  }
  const schedule = {
    startTime: 1700000000000,
    endTime: 1700003600000,
    description: 'Test downtime',
  }

  const mount = (props = {}) =>
    shallowMount(DownTimeForm, {
      props: { resource, schedule, count: 1, ...props },
      global: { mocks: { $t: (k) => k, $tc: (k) => k } },
    })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('initializes formData from schedule prop', () => {
    const wrapper = mount()
    expect(wrapper.vm.formData.startTime).toBe(schedule.startTime)
    expect(wrapper.vm.formData.endTime).toBe(schedule.endTime)
    expect(wrapper.vm.formData.description).toBe('Test downtime')
  })

  it('emits submit with formData on handleSubmit', () => {
    const wrapper = mount()
    wrapper.vm.handleSubmit()
    expect(wrapper.emitted('submit')).toHaveLength(1)
    expect(wrapper.emitted('submit')[0][0]).toHaveProperty('startTime')
  })

  // The entry number now labels the saved entry (down-time-item), not the form;
  // the form's own footer carries the commit/cancel actions instead.
  it('labels the commit action "save" when editing an existing entry', () => {
    const wrapper = mount({ schedule: { ...schedule, guid: 'abc' } })
    expect(wrapper.text()).toContain('save')
    expect(wrapper.text()).toContain('cancel')
  })

  it('labels the commit action "add" for a new entry', () => {
    expect(mount().text()).toContain('add_down_time')
  })

  it('only enables the commit action once both ends of the window are set', () => {
    expect(mount({ schedule: { description: 'x' } }).vm.canSubmit).toBe(false)
    expect(mount().vm.canSubmit).toBe(true)
  })

  // The header is the shared DetailSection now, not a hand-rolled title row.
  it('shows the section header only when it stands alone', () => {
    const header = (wrapper) => wrapper.findComponent({ name: 'DetailSection' })
    expect(header(mount()).exists()).toBe(false)
    expect(header(mount({ showHeader: true })).props('title')).toBe('down_time')
  })

  it('wraps content in FlotoForm', () => {
    expect(mount().find('.stub-FlotoForm').exists()).toBe(true)
  })

  describe('end date minimum (BugHunt #409)', () => {
    const endRules = (wrapper) =>
      wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => c.vm.$attrs.label === 'end_date').vm.$attrs.rules

    it('uses the entered start date as the end date min_date when it is after the rollout start', () => {
      const startTime = resource.rollOutDateStartTime + 7200000
      const wrapper = mount({ schedule: { ...schedule, startTime } })
      expect(endRules(wrapper).min_date).toBe(startTime)
    })

    it('updates the end date min_date when the start date changes', async () => {
      const wrapper = mount()
      const startTime = resource.rollOutDateStartTime + 3600000
      wrapper.vm.formData.startTime = startTime
      await wrapper.vm.$nextTick()
      expect(endRules(wrapper).min_date).toBe(startTime)
    })

    it('falls back to the rollout start when no start date is entered', () => {
      const wrapper = mount({ schedule: { ...schedule, startTime: undefined } })
      expect(endRules(wrapper).min_date).toBe(resource.rollOutDateStartTime)
    })

    it('keeps the rollout end as the end date max_date', () => {
      expect(endRules(mount()).max_date).toBe(resource.rollOutDateEndTime)
    })
  })
})
