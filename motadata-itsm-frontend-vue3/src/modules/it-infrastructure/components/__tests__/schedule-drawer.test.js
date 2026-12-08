import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('moment', () => {
  const m = vi.fn(() => ({
    subtract: vi.fn().mockReturnThis(),
    startOf: vi.fn().mockReturnThis(),
    unix: vi.fn(() => 1000),
  }))
  m.fn = {}
  return { default: m }
})

vi.mock('../../api/ldap-configurations-api', () => ({
  getLdapScheduleApi: vi.fn(() => Promise.resolve({ id: 10, frequency: 'daily', parentId: 1 })),
  createLdapScheduleApi: vi.fn(() => Promise.resolve({ id: 11, frequency: 'once', parentId: 1 })),
  updateLdapScheduleApi: vi.fn(() => Promise.resolve({ id: 10, frequency: 'weekly', parentId: 1 })),
  deleteLdapScheduleApi: vi.fn(() => Promise.resolve()),
}))

vi.mock('@components/schedule/interval-input.vue', () => ({
  default: { name: 'IntervalInput', template: '<div />' },
}))
vi.mock('@components/schedule/daily-input.vue', () => ({
  default: { name: 'DailyInput', template: '<div />' },
}))
vi.mock('@components/schedule/weekly-input.vue', () => ({
  default: { name: 'WeeklyInput', template: '<div />' },
}))
vi.mock('@components/schedule/monthly-input.vue', () => ({
  default: { name: 'MonthlyInput', template: '<div />' },
}))
vi.mock('@components/schedule/once-input.vue', () => ({
  default: { name: 'OnceInput', template: '<div />' },
}))

import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { slotStubs } from '../../__tests__/slot-stubs'
import ScheduleDrawer from '../schedule-drawer.vue'
import {
  getLdapScheduleApi,
  createLdapScheduleApi,
  updateLdapScheduleApi,
  deleteLdapScheduleApi,
} from '../../api/ldap-configurations-api'

const defaultProps = {
  item: { id: 1, name: 'Test LDAP' },
  resourceId: 1,
}

describe('ScheduleDrawer', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(ScheduleDrawer, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('scheduleFrequencyOptions contains expected keys', () => {
    const wrapper = shallowMount(ScheduleDrawer, { props: defaultProps })
    const keys = wrapper.vm.scheduleFrequencyOptions.map((o) => o.key)
    expect(keys).toContain('once')
    expect(keys).toContain('daily')
    expect(keys).toContain('weekly')
    expect(keys).toContain('monthly')
    expect(keys).toContain('interval')
  })

  it('getLdapSchedule calls getLdapScheduleApi and updates scheduleValue', async () => {
    const wrapper = shallowMount(ScheduleDrawer, { props: defaultProps })
    await wrapper.vm.getLdapSchedule()
    expect(getLdapScheduleApi).toHaveBeenCalledWith(1)
    expect(wrapper.vm.scheduleValue.id).toBe(10)
  })

  it('createLdapSchedule calls createLdapScheduleApi and emits refresh', async () => {
    const wrapper = shallowMount(ScheduleDrawer, { props: defaultProps })
    await wrapper.vm.createLdapSchedule({ frequency: 'once', parentId: 1 })
    expect(createLdapScheduleApi).toHaveBeenCalled()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('updateLdapSchedule calls updateLdapScheduleApi and emits refresh', async () => {
    const wrapper = shallowMount(ScheduleDrawer, { props: defaultProps })
    await wrapper.vm.updateLdapSchedule({ id: 10, frequency: 'weekly', parentId: 1 })
    expect(updateLdapScheduleApi).toHaveBeenCalled()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('deleteLdapScheduleFn calls deleteLdapScheduleApi and emits refresh', async () => {
    const wrapper = shallowMount(ScheduleDrawer, { props: defaultProps })
    await wrapper.vm.deleteLdapScheduleFn(10)
    expect(deleteLdapScheduleApi).toHaveBeenCalledWith(10)
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('handleSchedule calls updateLdapSchedule when scheduleValue has id', () => {
    vi.useFakeTimers()
    const wrapper = shallowMount(ScheduleDrawer, { props: defaultProps })
    wrapper.vm.scheduleValue = { id: 10, frequency: 'daily', parentId: 1 }
    wrapper.vm.handleSchedule()
    expect(updateLdapScheduleApi).toHaveBeenCalled()
    vi.useRealTimers()
  })

  it('handleSchedule calls createLdapSchedule when scheduleValue has no id', () => {
    const wrapper = shallowMount(ScheduleDrawer, { props: defaultProps })
    wrapper.vm.scheduleValue = { frequency: 'once', parentId: 1 }
    wrapper.vm.handleSchedule()
    expect(createLdapScheduleApi).toHaveBeenCalled()
  })

  describe('rendered slots', () => {
    const names = [
      'FlotoAnchorLink',
      'FlotoDrawerForm',
      'MButton',
      'MTooltip',
      'MIcon',
      'MRow',
      'MCol',
      'FlotoNoData',
      'FlotoDeleteBtn',
      'FlotoFormItem',
      'FlotoDropdownPicker',
    ]
    const hide = vi.fn()
    const submit = vi.fn()
    const mountFull = () =>
      mount(ScheduleDrawer, {
        props: defaultProps,
        global: { stubs: slotStubs(names, { FlotoDrawerForm: { hide, submit } }) },
      })

    it('shows the empty state and enters edit mode from the create button', async () => {
      const wrapper = mountFull()
      expect(wrapper.text()).toContain('not_scheduled')
      const create = wrapper
        .findComponent({ name: 'FlotoDrawerForm' })
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.text() === 'create_schedule')
      await create.vm.$emit('click')
      expect(wrapper.vm.editing).toBe(true)
      expect(wrapper.text()).not.toContain('not_scheduled')
      expect(wrapper.findComponent({ name: 'FlotoDropdownPicker' }).exists()).toBe(true)
    })

    it('opens the drawer after trigger, loads the schedule and deletes it', async () => {
      vi.useFakeTimers()
      const wrapper = mountFull()
      await wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
      expect(wrapper.emitted('trigger')).toHaveLength(1)
      await vi.advanceTimersByTimeAsync(400)
      vi.useRealTimers()
      await flushPromises()
      expect(wrapper.vm.isDrawerOpen).toBe(true)
      expect(wrapper.vm.scheduleValue.id).toBe(10)
      expect(wrapper.text()).toContain('daily')
      await wrapper.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      await flushPromises()
      expect(deleteLdapScheduleApi).toHaveBeenCalledWith(1)
      expect(wrapper.emitted('refresh')).toBeTruthy()
    })

    it('edits, changes frequency, cancels editing and restores data', async () => {
      const wrapper = mountFull()
      await wrapper.vm.getLdapSchedule()
      const buttons = () => wrapper.findAllComponents({ name: 'MButton' })
      await wrapper.vm.$nextTick()
      const pencil = buttons().find((b) => b.find('[name=pencil]').exists())
      await pencil.vm.$emit('click')
      expect(wrapper.vm.editing).toBe(true)
      await wrapper
        .findComponent({ name: 'FlotoDropdownPicker' })
        .vm.$emit('update:modelValue', 'weekly')
      expect(wrapper.vm.scheduleValue.frequency).toBe('weekly')
      const close = buttons().find((b) => b.find('[name=times]').exists())
      await close.vm.$emit('click')
      expect(wrapper.vm.editing).toBe(false)
      expect(wrapper.vm.scheduleValue.frequency).toBe('daily')
    })

    it('wires drawer cancel and submit to the handlers', async () => {
      const wrapper = mountFull()
      wrapper.vm.isDrawerOpen = true
      wrapper.vm.scheduleValue = { id: 10, frequency: 'daily', parentId: 1 }
      const drawer = wrapper.findComponent({ name: 'FlotoDrawerForm' })
      await drawer.vm.$emit('submit')
      await flushPromises()
      expect(updateLdapScheduleApi).toHaveBeenCalled()
      wrapper.vm.isDrawerOpen = true
      await drawer.vm.$emit('cancel')
      expect(wrapper.vm.isDrawerOpen).toBe(false)
    })
  })
})
