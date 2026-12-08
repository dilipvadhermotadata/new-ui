import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { ref } from 'vue'
import Moment from 'moment-timezone'

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({
    user: ref({
      timezone: 'UTC',
      timeFormat: 'HH:mm:ss',
      dateFormat: 'YYYY-MM-DD',
    }),
  })),
}))

vi.mock('@/state/organization', () => ({
  useOrganizationComputed: vi.fn(() => ({
    organization: ref({
      timeFormat: 'HH:mm:ss',
      dateFormat: 'YYYY-MM-DD',
    }),
  })),
}))

// t() fills {format} so the tests see which format the picker passes.
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p?.format ? `${k}: ${p.format}` : k),
    tc: (k) => k,
    __t: (k) => k,
  }),
}))

import DatePicker from '../_base-date-picker.vue'
import { useAuthComputed } from '@/state/auth/helpers'

const MDatePickerStub = {
  name: 'MDatePicker',
  template: '<div class="stub-MDatePicker" />',
  props: [
    'modelValue',
    'showTime',
    'minDate',
    'maxDate',
    'defaultPickerValue',
    'placeholder',
    'dateFormat',
    'timeFormat',
    'editable',
    'appendToBody',
  ],
  emits: ['change', 'update:modelValue', 'input-error', 'input-reset'],
}

const mountComponent = (opts = {}) =>
  shallowMount(DatePicker, {
    ...opts,
    props: {
      ...(opts.props || {}),
    },
    global: {
      ...opts.global,
      stubs: {
        MDatePicker: MDatePickerStub,
        ...(opts.global?.stubs || {}),
      },
    },
  })

describe('FlotoDatePicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders MDatePicker', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'MDatePicker' })
    expect(picker.exists()).toBe(true)
  })

  it('enables typing by default (editable=true)', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'MDatePicker' })
    expect(picker.props('editable')).toBe(true)
  })

  it('inputReadOnly=true turns typing off for that screen', () => {
    const wrapper = mountComponent({ props: { inputReadOnly: true } })
    const picker = wrapper.findComponent({ name: 'MDatePicker' })
    expect(picker.props('editable')).toBe(false)
  })

  it('passes showTime prop (default true)', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'MDatePicker' })
    expect(picker.props('showTime')).toBe(true)
  })

  it('computes dateFormat from user settings including time format', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'MDatePicker' })
    // showTime is true by default, so dateFormat = "YYYY-MM-DD HH:mm:ss"
    expect(picker.props('dateFormat')).toBe('YYYY-MM-DD HH:mm:ss')
  })

  it('emits update:modelValue with 0 when picker is cleared (null)', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'MDatePicker' })
    picker.vm.$emit('change', null, null)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([0])
  })

  it('emits update:modelValue with 0 when picker is cleared (undefined)', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'MDatePicker' })
    picker.vm.$emit('change', undefined, undefined)
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([0])
  })

  it('emits change event on date change', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'MDatePicker' })
    picker.vm.$emit('change', null, null)
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0]).toEqual([0])
  })

  it('emits blur on date change', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'MDatePicker' })
    picker.vm.$emit('change', null, null)
    expect(wrapper.emitted('blur')).toBeTruthy()
  })

  it('emits update:modelValue with epoch when a real date is selected', () => {
    const wrapper = mountComponent({ props: { showTime: false } })
    const picker = wrapper.findComponent({ name: 'MDatePicker' })
    const epoch = Moment.tz('2026-05-25', 'UTC').valueOf()
    picker.vm.$emit('change', epoch, new Date(epoch))
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(typeof wrapper.emitted('update:modelValue')[0][0]).toBe('number')
  })

  it('re-anchors selected date to user timezone (keepLocalTime fix)', () => {
    vi.mocked(useAuthComputed).mockReturnValueOnce({
      user: ref({ timezone: 'America/New_York', timeFormat: 'HH:mm:ss', dateFormat: 'YYYY-MM-DD' }),
    })
    const wrapper = mountComponent({ props: { showTime: false } })
    const picker = wrapper.findComponent({ name: 'MDatePicker' })

    // Machine-local midnight for May 25 (what MDatePicker emits after its own startOf('day'))
    const machineMidnight = Moment('2026-05-25').startOf('day').valueOf()
    // Expected: midnight on May 25 in user's configured timezone (keepLocalTime keeps the date)
    const expectedEpoch = Moment.tz('2026-05-25', 'America/New_York').valueOf()

    picker.vm.$emit('change', machineMidnight, new Date(machineMidnight))
    expect(wrapper.emitted('update:modelValue')[0][0]).toBe(expectedEpoch)
  })

  it('zeroes seconds and milliseconds for showTime=true', () => {
    // Use machine-local time (what MDatePicker actually emits) to be timezone-agnostic
    const withSeconds = Moment('2026-05-25 14:30:45').valueOf()
    const wrapper = mountComponent({ props: { showTime: true } })
    const picker = wrapper.findComponent({ name: 'MDatePicker' })
    picker.vm.$emit('change', withSeconds, new Date(withSeconds))
    const emittedEpoch = wrapper.emitted('update:modelValue')[0][0]
    // Verify seconds are zeroed in the user's configured timezone (UTC from mock)
    expect(Moment.tz(emittedEpoch, 'UTC').seconds()).toBe(0)
    expect(Moment.tz(emittedEpoch, 'UTC').milliseconds()).toBe(0)
  })

  it('emits end of day epoch for endOfDay=true', () => {
    const epoch = Moment.tz('2026-05-25', 'UTC').valueOf()
    const endOfDay = Moment.tz('2026-05-25', 'UTC').endOf('day').valueOf()
    const wrapper = mountComponent({ props: { showTime: false, endOfDay: true } })
    const picker = wrapper.findComponent({ name: 'MDatePicker' })
    picker.vm.$emit('change', epoch, new Date(epoch))
    expect(wrapper.emitted('update:modelValue')[0][0]).toBe(endOfDay)
  })

  it('convertedValue re-expresses modelValue so picker shows user local time', () => {
    vi.mocked(useAuthComputed).mockReturnValueOnce({
      user: ref({ timezone: 'America/New_York', timeFormat: 'HH:mm:ss', dateFormat: 'YYYY-MM-DD' }),
    })
    // modelValue = midnight May 25 in New York
    const nyMidnight = Moment.tz('2026-05-25', 'America/New_York').valueOf()
    const wrapper = mountComponent({ props: { modelValue: nyMidnight } })
    const picker = wrapper.findComponent({ name: 'MDatePicker' })
    const converted = picker.props('modelValue')
    // convertedValue should be a Moment whose machine-local reading is "May 25 00:00"
    const machineMidnight = Moment.tz('2026-05-25 00:00:00', Moment.tz.guess()).valueOf()
    expect(Moment.isMoment(converted)).toBe(true)
    expect(converted.valueOf()).toBe(machineMidnight)
  })

  it('pushes the invalid-input message to the enclosing form item and re-emits input-error', () => {
    const formItemHelper = { setExternalError: vi.fn(), clearExternalError: vi.fn() }
    const wrapper = mountComponent({ global: { provide: { formItemHelper } } })
    const picker = wrapper.findComponent({ name: 'MDatePicker' })
    picker.vm.$emit('input-error', '31/02/2026')
    const message = 'invalid_date_input: YYYY-MM-DD HH:mm:ss'
    expect(formItemHelper.setExternalError).toHaveBeenCalledWith(message)
    expect(wrapper.emitted('input-error')[0]).toEqual(['31/02/2026', message])
    expect(wrapper.emitted('update:modelValue')).toBeFalsy()
  })

  it('clears the form item error once a value is committed', () => {
    const formItemHelper = { setExternalError: vi.fn(), clearExternalError: vi.fn() }
    const wrapper = mountComponent({ global: { provide: { formItemHelper } } })
    const picker = wrapper.findComponent({ name: 'MDatePicker' })
    const epoch = Moment('2026-05-25 14:30').valueOf()
    picker.vm.$emit('change', epoch, new Date(epoch))
    expect(formItemHelper.clearExternalError).toHaveBeenCalled()
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
  })

  it('clears the form item error when the typed text is discarded', () => {
    const formItemHelper = { setExternalError: vi.fn(), clearExternalError: vi.fn() }
    const wrapper = mountComponent({ global: { provide: { formItemHelper } } })
    wrapper.findComponent({ name: 'MDatePicker' }).vm.$emit('input-reset')
    expect(formItemHelper.clearExternalError).toHaveBeenCalled()
    expect(wrapper.emitted('input-reset')).toBeTruthy()
  })

  it('works without an enclosing form item', () => {
    const wrapper = mountComponent()
    const picker = wrapper.findComponent({ name: 'MDatePicker' })
    expect(() => picker.vm.$emit('input-error', 'garbage')).not.toThrow()
    expect(wrapper.emitted('input-error')[0][0]).toBe('garbage')
  })
})
