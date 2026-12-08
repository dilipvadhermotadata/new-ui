import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('../week-day-time-row.vue', () => ({
  default: {
    name: 'WeekDayRow',
    props: ['day', 'value'],
    emits: ['change'],
    template: '<tr class="stub-row" :data-day="day" :data-value="JSON.stringify(value)" />',
  },
}))

import WeekDaysTime from '../week-days-time.vue'

describe('WeekDaysTime', () => {
  it('renders one row per day (7 rows)', () => {
    const wrapper = mount(WeekDaysTime, { props: { modelValue: [] } })
    expect(wrapper.findAll('.stub-row')).toHaveLength(7)
  })

  it('passes the matching value to each row when modelValue contains it', () => {
    const wrapper = mount(WeekDaysTime, {
      props: {
        modelValue: [{ day: 'Monday', enabled: true, fromTime: '09:00 AM' }],
      },
    })
    const rows = wrapper.findAll('.stub-row')
    const monday = rows.find((r) => r.attributes('data-day') === 'Monday')
    expect(monday).toBeDefined()
    expect(JSON.parse(monday.attributes('data-value'))).toMatchObject({
      day: 'Monday',
      enabled: true,
      fromTime: '09:00 AM',
    })
  })

  it('passes {} to rows for days not present in modelValue', () => {
    const wrapper = mount(WeekDaysTime, { props: { modelValue: [] } })
    const monday = wrapper.findAll('.stub-row')[0]
    expect(JSON.parse(monday.attributes('data-value'))).toEqual({})
  })

  describe('updateValueForDay', () => {
    it('appends a new entry when the day does not exist in modelValue', async () => {
      const wrapper = mount(WeekDaysTime, { props: { modelValue: [] } })
      const monday = wrapper.findAll('.stub-row').find((r) => r.attributes('data-day') === 'Monday')
      await monday.findComponent({ name: 'WeekDayRow' }).vm.$emit('change', {
        enabled: true,
        fromTime: '09:00 AM',
      })
      expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
      expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([
        { day: 'Monday', enabled: true, fromTime: '09:00 AM' },
      ])
    })

    it('replaces the entry in-place when the day already exists', async () => {
      const wrapper = mount(WeekDaysTime, {
        props: {
          modelValue: [
            { day: 'Monday', enabled: false },
            { day: 'Tuesday', enabled: true },
          ],
        },
      })
      const monday = wrapper.findAll('.stub-row').find((r) => r.attributes('data-day') === 'Monday')
      await monday.findComponent({ name: 'WeekDayRow' }).vm.$emit('change', {
        enabled: true,
        fromTime: '10:00 AM',
      })
      const emitted = wrapper.emitted('update:modelValue')[0][0]
      expect(emitted).toEqual([
        { day: 'Monday', enabled: true, fromTime: '10:00 AM' },
        { day: 'Tuesday', enabled: true },
      ])
    })

    it('preserves order when updating a non-first day', async () => {
      const wrapper = mount(WeekDaysTime, {
        props: {
          modelValue: [
            { day: 'Monday', enabled: true },
            { day: 'Wednesday', enabled: true },
          ],
        },
      })
      const wednesday = wrapper
        .findAll('.stub-row')
        .find((r) => r.attributes('data-day') === 'Wednesday')
      await wednesday.findComponent({ name: 'WeekDayRow' }).vm.$emit('change', { enabled: false })
      const emitted = wrapper.emitted('update:modelValue')[0][0]
      expect(emitted.map((d) => d.day)).toEqual(['Monday', 'Wednesday'])
      expect(emitted[1]).toEqual({ day: 'Wednesday', enabled: false })
    })
  })
})
