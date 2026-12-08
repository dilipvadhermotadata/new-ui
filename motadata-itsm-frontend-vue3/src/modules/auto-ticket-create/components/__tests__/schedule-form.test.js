import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { dailyStub, weeklyStub, monthlyStub, onceStub, cronStub } = vi.hoisted(() => {
  const make = (name) => ({
    name,
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: `<div class="stub-${name}" />`,
  })
  return {
    dailyStub: make('DailyInput'),
    weeklyStub: make('WeeklyInput'),
    monthlyStub: make('MonthlyInput'),
    onceStub: make('OnceInput'),
    cronStub: make('CronInput'),
  }
})

vi.mock('@/components/schedule/daily-input.vue', () => ({ default: dailyStub }))
vi.mock('@/components/schedule/weekly-input.vue', () => ({ default: weeklyStub }))
vi.mock('@/components/schedule/monthly-input.vue', () => ({ default: monthlyStub }))
vi.mock('@/components/schedule/once-input.vue', () => ({ default: onceStub }))
vi.mock('@components/schedule/cron-input.vue', () => ({ default: cronStub }))

import ScheduleForm from '../schedule-form.vue'

const mountForm = (props = {}) =>
  shallowMount(ScheduleForm, {
    props: { modelValue: { frequency: 'daily' }, ...props },
  })

describe('components/schedule-form.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  describe('frequency-driven conditional rendering', () => {
    it.each([
      ['once', 'OnceInput'],
      ['daily', 'DailyInput'],
      ['weekly', 'WeeklyInput'],
      ['monthly', 'MonthlyInput'],
      ['cron', 'CronInput'],
    ])('renders %s input when frequency is "%s"', (freq, name) => {
      const wrapper = mountForm({ modelValue: { frequency: freq } })
      expect(wrapper.findComponent({ name }).exists()).toBe(true)
    })

    it('renders no specific input when frequency is unknown', () => {
      const wrapper = mountForm({ modelValue: { frequency: undefined } })
      expect(wrapper.findComponent({ name: 'OnceInput' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'DailyInput' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'WeeklyInput' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'MonthlyInput' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'CronInput' }).exists()).toBe(false)
    })
  })

  describe('scheduleFrequencyOptions', () => {
    it('returns the full set (5) by default', () => {
      const wrapper = mountForm()
      const keys = wrapper.vm.$.setupState.scheduleFrequencyOptions.map((o) => o.key)
      expect(keys).toEqual(['once', 'daily', 'weekly', 'monthly', 'cron'])
    })

    it('returns 3 options for survey mode (no daily/cron)', () => {
      const wrapper = mountForm({ isScheduleSurvey: true })
      const keys = wrapper.vm.$.setupState.scheduleFrequencyOptions.map((o) => o.key)
      expect(keys).toEqual(['once', 'weekly', 'monthly'])
    })

    it('returns just daily for update-patch mode', () => {
      const wrapper = mountForm({ isUpdatePatch: true })
      const keys = wrapper.vm.$.setupState.scheduleFrequencyOptions.map((o) => o.key)
      expect(keys).toEqual(['daily'])
    })
  })

  describe('schedule passthrough', () => {
    it('schedule getter exposes modelValue', () => {
      const wrapper = mountForm({ modelValue: { frequency: 'weekly', dayOfWeek: 'mon' } })
      expect(wrapper.vm.$.setupState.schedule).toEqual({ frequency: 'weekly', dayOfWeek: 'mon' })
    })

    it('schedule setter emits update:modelValue', () => {
      const wrapper = mountForm({ modelValue: { frequency: 'daily' } })
      wrapper.vm.$.setupState.schedule = { frequency: 'daily', recurringHour: 9 }
      expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
      expect(wrapper.emitted('update:modelValue')[0][0]).toEqual({
        frequency: 'daily',
        recurringHour: 9,
      })
    })
  })

  describe('frequency change watcher', () => {
    it('emits a payload that resets all schedule fields when modelValue.frequency changes', async () => {
      const wrapper = mountForm({
        modelValue: {
          frequency: 'daily',
          recurringHour: 9,
          recurringStartMinute: 30,
          someOtherField: 'keep-me',
        },
      })
      // Simulate the parent updating frequency (model passed in is reactive — patch via setProps)
      await wrapper.setProps({
        modelValue: {
          frequency: 'weekly',
          recurringHour: 9,
          recurringStartMinute: 30,
          someOtherField: 'keep-me',
        },
      })
      // The watch fires, emits the reset payload
      const emissions = wrapper.emitted('update:modelValue')
      expect(emissions).toBeTruthy()
      const lastEmit = emissions[emissions.length - 1][0]
      expect(lastEmit).toMatchObject({
        recurringHour: undefined,
        recurringStartMinute: undefined,
        recurringDate: undefined,
        recurringDay: undefined,
        monthlyScheduleType: undefined,
        weekOfMonth: undefined,
        dayOfWeek: undefined,
        cron: undefined,
      })
      // Preserved fields from current modelValue still present
      expect(lastEmit.frequency).toBe('weekly')
      expect(lastEmit.someOtherField).toBe('keep-me')
    })
  })
})
