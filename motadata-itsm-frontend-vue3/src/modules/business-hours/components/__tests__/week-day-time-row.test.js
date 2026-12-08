import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'fixed-guid'),
}))

import WeekDayTimeRow from '../week-day-time-row.vue'

describe('WeekDayTimeRow', () => {
  function makeWrapper(value = {}, day = 'Monday') {
    return mount(WeekDayTimeRow, { props: { value, day } })
  }

  it('mounts and renders the day label', () => {
    const wrapper = makeWrapper()
    expect(wrapper.text()).toContain('Monday')
  })

  it('handleToggleRow(true) sets enabled and default fromTime/toTime when no fromTime exists', () => {
    // Note: source code formats with 'HH:mm A' which uses 24-hour HH plus
    // a meridiem token, so PM times come back as '18:00 PM'. This test
    // documents the existing (slightly weird) output rather than the
    // intuitive '06:00 PM' a reader might expect.
    const wrapper = makeWrapper({})
    wrapper.vm.handleToggleRow(true)
    expect(wrapper.emitted('change')).toHaveLength(1)
    const payload = wrapper.emitted('change')[0][0]
    expect(payload).toMatchObject({
      enabled: true,
      fromTime: '10:00 AM',
      toTime: '18:00 PM',
    })
  })

  it('handleToggleRow(true) does NOT overwrite an existing fromTime', () => {
    const wrapper = makeWrapper({ fromTime: '09:00 AM', toTime: '05:00 PM' })
    wrapper.vm.handleToggleRow(true)
    const payload = wrapper.emitted('change')[0][0]
    expect(payload).toEqual({ enabled: true })
    expect(payload).not.toHaveProperty('fromTime')
  })

  it('handleToggleRow(false) clears fromTime/toTime', () => {
    const wrapper = makeWrapper({ fromTime: '09:00 AM', toTime: '05:00 PM' })
    wrapper.vm.handleToggleRow(false)
    expect(wrapper.emitted('change')[0][0]).toEqual({
      enabled: false,
      fromTime: undefined,
      toTime: undefined,
    })
  })

  it('handleChange merges existing value with the incoming change', () => {
    const wrapper = makeWrapper({ fromTime: '09:00 AM', toTime: '05:00 PM', enabled: true })
    wrapper.vm.handleChange({ fromTime: '08:00 AM' })
    expect(wrapper.emitted('change')[0][0]).toEqual({
      fromTime: '08:00 AM',
      toTime: '05:00 PM',
      enabled: true,
    })
  })

  it('handleAddBreakTime appends a new break-time with a generated guid', () => {
    const wrapper = makeWrapper({ enabled: true })
    wrapper.vm.handleAddBreakTime()
    const payload = wrapper.emitted('change')[0][0]
    expect(payload.breakTimes).toEqual([{ guid: 'fixed-guid' }])
  })

  it('handleAddBreakTime preserves existing break-times', () => {
    const wrapper = makeWrapper({
      enabled: true,
      breakTimes: [{ guid: 'a' }],
    })
    wrapper.vm.handleAddBreakTime()
    const payload = wrapper.emitted('change')[0][0]
    expect(payload.breakTimes).toEqual([{ guid: 'a' }, { guid: 'fixed-guid' }])
  })

  it('handleUpdateBreakTimeChange replaces only the matching guid', () => {
    const wrapper = makeWrapper({
      breakTimes: [
        { guid: 'a', fromTime: '12:00 PM' },
        { guid: 'b', fromTime: '03:00 PM' },
      ],
    })
    wrapper.vm.handleUpdateBreakTimeChange('a', { fromTime: '01:00 PM' })
    const payload = wrapper.emitted('change')[0][0]
    expect(payload.breakTimes).toEqual([
      { guid: 'a', fromTime: '01:00 PM' },
      { guid: 'b', fromTime: '03:00 PM' },
    ])
  })

  it('handleUpdateBreakTimeChange is a no-op for an unknown guid', () => {
    const wrapper = makeWrapper({
      breakTimes: [{ guid: 'a', fromTime: '12:00 PM' }],
    })
    wrapper.vm.handleUpdateBreakTimeChange('zzz', { fromTime: '02:00 PM' })
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('handleRemoveBreakTime drops the matching guid', () => {
    const wrapper = makeWrapper({
      breakTimes: [{ guid: 'a' }, { guid: 'b' }, { guid: 'c' }],
    })
    wrapper.vm.handleRemoveBreakTime('b')
    const payload = wrapper.emitted('change')[0][0]
    expect(payload.breakTimes).toEqual([{ guid: 'a' }, { guid: 'c' }])
  })
})
