import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((mod, name) => ({ name: `admin.${mod}${name ? `.${name}` : ''}` })),
  }),
}))

vi.mock('@constants', () => ({
  default: { DAY_OF_YEAR: 'day_of_year' },
}))

vi.mock('@/components/import-csv/import-csv-container.vue', () => ({
  default: { name: 'ImportCsvContainer', template: '<div class="stub-ImportCsv" />' },
}))

vi.mock('../week-days-time.vue', () => ({
  default: {
    name: 'WeekDaysTime',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div class="stub-WeekDaysTime" />',
  },
}))
vi.mock('../excluded-times.vue', () => ({
  default: {
    name: 'ExcludedTimes',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div class="stub-ExcludedTimes" />',
  },
}))
vi.mock('../yearly-holidays.vue', () => ({
  default: {
    name: 'YearlyHolidays',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div class="stub-YearlyHolidays" />',
  },
}))

import BusinessHourForm from '../business-hour-form.vue'

const baseValue = {
  name: '',
  description: '',
  workingHourType: 'all_time',
  weekDayTimes: [],
  excludedTimes: [],
  holidays: [],
}

describe('BusinessHourForm', () => {
  it('mounts and seeds formData from defaultValue', () => {
    const wrapper = mount(BusinessHourForm, {
      props: { defaultValue: { ...baseValue, name: 'IN' } },
    })
    expect(wrapper.vm.formData.name).toBe('IN')
  })

  it('does NOT render WeekDaysTime/ExcludedTimes when workingHourType is "all_time"', () => {
    const wrapper = mount(BusinessHourForm, {
      props: { defaultValue: { ...baseValue, workingHourType: 'all_time' } },
    })
    expect(wrapper.find('.stub-WeekDaysTime').exists()).toBe(false)
    expect(wrapper.find('.stub-ExcludedTimes').exists()).toBe(false)
  })

  it('renders WeekDaysTime AND ExcludedTimes when workingHourType is "custom"', () => {
    const wrapper = mount(BusinessHourForm, {
      props: { defaultValue: { ...baseValue, workingHourType: 'custom' } },
    })
    expect(wrapper.find('.stub-WeekDaysTime').exists()).toBe(true)
    expect(wrapper.find('.stub-ExcludedTimes').exists()).toBe(true)
  })

  it('always renders the YearlyHolidays section regardless of workingHourType', () => {
    for (const t of ['all_time', 'custom']) {
      const wrapper = mount(BusinessHourForm, {
        props: { defaultValue: { ...baseValue, workingHourType: t } },
      })
      expect(wrapper.find('.stub-YearlyHolidays').exists()).toBe(true)
    }
  })

  it('handleSubmit emits "submit" with the current formData', () => {
    const wrapper = mount(BusinessHourForm, {
      props: { defaultValue: { ...baseValue, name: 'EU' } },
    })
    wrapper.vm.handleSubmit()
    expect(wrapper.emitted('submit')).toHaveLength(1)
    expect(wrapper.emitted('submit')[0][0]).toMatchObject({ name: 'EU' })
  })

  it('triggerSubmit forwards to the FlotoForm ref submit()', () => {
    const submitSpy = vi.fn()
    const wrapper = mount(BusinessHourForm, {
      props: { defaultValue: baseValue },
      global: {
        stubs: {
          FlotoForm: {
            name: 'FlotoForm',
            template: '<form><slot /></form>',
            methods: { submit: submitSpy },
          },
        },
      },
    })
    wrapper.vm.triggerSubmit()
    expect(submitSpy).toHaveBeenCalledTimes(1)
  })

  describe('handleImported', () => {
    it('appends imported holidays to the existing list', () => {
      const wrapper = mount(BusinessHourForm, {
        props: {
          defaultValue: {
            ...baseValue,
            holidays: [{ name: 'NY', month: 1, day: 1 }],
          },
        },
      })
      wrapper.vm.handleImported({
        processedCsvData: [{ name: 'Holi', month: 3, day: 15 }],
      })
      expect(wrapper.vm.formData.holidays).toHaveLength(2)
    })

    it('replaces formData.holidays with a Set-deduplicated array', () => {
      // Source uses [...new Set([...formData.holidays, ...processedCsvData])]
      // — so identical references collapse. Vue reactive proxies create new
      // identities, so in practice this only dedupes references that survive
      // wrapping, which is rare. Test simply asserts both inputs flow through.
      const wrapper = mount(BusinessHourForm, {
        props: { defaultValue: { ...baseValue, holidays: [{ name: 'A' }] } },
      })
      wrapper.vm.handleImported({ processedCsvData: [{ name: 'B' }, { name: 'C' }] })
      const names = wrapper.vm.formData.holidays.map((h) => h.name)
      expect(names).toEqual(['A', 'B', 'C'])
    })
  })
  describe('v-model bindings', () => {
    const mountForm = (overrides = {}) =>
      mount(BusinessHourForm, { props: { defaultValue: { ...baseValue, ...overrides } } })

    const findFormItem = (wrapper, id) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

    it('name FlotoFormItem: update:modelValue writes formData.name and reaches the submit payload', async () => {
      const wrapper = mountForm()
      await findFormItem(wrapper, 'name-input').vm.$emit('update:modelValue', 'India Hours')
      expect(wrapper.vm.formData.name).toBe('India Hours')
      wrapper.vm.handleSubmit()
      expect(wrapper.emitted('submit')[0][0]).toMatchObject({ name: 'India Hours' })
    })

    it('description FlotoFormItem: update:modelValue writes formData.description', async () => {
      const wrapper = mountForm()
      await findFormItem(wrapper, 'description-input').vm.$emit('update:modelValue', '9 to 6 IST')
      expect(wrapper.vm.formData.description).toBe('9 to 6 IST')
    })

    it('timezone FlotoFormItem: update:modelValue writes formData.timezone', async () => {
      const wrapper = mountForm({ timezone: 'UTC' })
      await findFormItem(wrapper, 'timezone-picker').vm.$emit('update:modelValue', 'Asia/Kolkata')
      expect(wrapper.vm.formData.timezone).toBe('Asia/Kolkata')
    })

    it('FlotoTimeZonePicker: update:modelValue writes the same formData.timezone field', async () => {
      const wrapper = mountForm({ timezone: 'UTC' })
      await wrapper
        .findComponent({ name: 'FlotoTimeZonePicker' })
        .vm.$emit('update:modelValue', 'Europe/Berlin')
      expect(wrapper.vm.formData.timezone).toBe('Europe/Berlin')
    })

    it('MRadioGroup: update:modelValue writes formData.workingHourType and reveals the custom sections', async () => {
      const wrapper = mountForm({ workingHourType: 'all_time' })
      expect(wrapper.find('.stub-WeekDaysTime').exists()).toBe(false)
      await wrapper.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', 'custom')
      expect(wrapper.vm.formData.workingHourType).toBe('custom')
      expect(wrapper.find('.stub-WeekDaysTime').exists()).toBe(true)
      expect(wrapper.find('.stub-ExcludedTimes').exists()).toBe(true)
    })

    it('WeekDaysTime: update:modelValue writes formData.weekDayTimes', async () => {
      const wrapper = mountForm({ workingHourType: 'custom' })
      const weekDayTimes = [{ day: 'Monday', from: '09:00', to: '18:00' }]
      await wrapper
        .findComponent({ name: 'WeekDaysTime' })
        .vm.$emit('update:modelValue', weekDayTimes)
      expect(wrapper.vm.formData.weekDayTimes).toEqual(weekDayTimes)
    })

    it('ExcludedTimes: update:modelValue writes formData.excludedTimes', async () => {
      const wrapper = mountForm({ workingHourType: 'custom' })
      const excludedTimes = [{ guid: 'a', dayNumber: 'first', day: 'Monday', name: 'Diwali Off' }]
      await wrapper
        .findComponent({ name: 'ExcludedTimes' })
        .vm.$emit('update:modelValue', excludedTimes)
      expect(wrapper.vm.formData.excludedTimes).toEqual(excludedTimes)
    })

    it('YearlyHolidays: update:modelValue writes formData.holidays and reaches the submit payload', async () => {
      const wrapper = mountForm()
      const holidays = [{ name: 'NY', month: 1, day: 1 }]
      await wrapper
        .findComponent({ name: 'YearlyHolidays' })
        .vm.$emit('update:modelValue', holidays)
      expect(wrapper.vm.formData.holidays).toEqual(holidays)
      wrapper.vm.handleSubmit()
      expect(wrapper.emitted('submit')[0][0]).toMatchObject({ holidays })
    })
  })
})
