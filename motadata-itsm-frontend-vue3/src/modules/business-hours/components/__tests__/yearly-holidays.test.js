import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'fixed-guid'),
}))

vi.mock('@/filters/month-name', () => ({
  default: (m) => `M${m}`,
}))

vi.mock('@/components/data-picker/month-picker.vue', () => ({
  default: {
    name: 'MonthPicker',
    props: ['modelValue', 'month'],
    emits: ['update:modelValue'],
    template: '<div class="stub-MonthPicker" />',
  },
}))
vi.mock('@/components/data-picker/day-picker.vue', () => ({
  default: {
    name: 'DayPicker',
    props: ['modelValue', 'month'],
    emits: ['update:modelValue'],
    template: '<div class="stub-PickerDay" />',
  },
}))
vi.mock('@/components/data-picker/year-picker.vue', () => ({
  default: {
    name: 'YearPicker',
    props: ['modelValue', 'month'],
    emits: ['update:modelValue'],
    template: '<div class="stub-YearPicker" />',
  },
}))

import YearlyHolidays from '../yearly-holidays.vue'

describe('YearlyHolidays', () => {
  it('renders with an empty list', () => {
    const wrapper = mount(YearlyHolidays, { props: { modelValue: [] } })
    expect(wrapper.find('.stub-MonthPicker').exists()).toBe(true)
  })

  it('renders one row per holiday with its display info', () => {
    const wrapper = mount(YearlyHolidays, {
      props: {
        modelValue: [
          { guid: 'a', name: 'New Year', month: 1, day: 1, year: 2025, isRecurringHoliday: false },
          {
            guid: 'b',
            name: 'Diwali',
            month: 10,
            day: 31,
            year: 0,
            isRecurringHoliday: true,
          },
        ],
      },
    })
    expect(wrapper.text()).toContain('New Year')
    expect(wrapper.text()).toContain('Diwali')
    expect(wrapper.text()).toContain('M1')
    expect(wrapper.text()).toContain('M10')
  })

  describe('addHoliday — new entry', () => {
    it('emits update:modelValue with the new holiday and a generated guid', () => {
      const wrapper = mount(YearlyHolidays, { props: { modelValue: [] } })
      wrapper.vm.formData.name = 'Holi'
      wrapper.vm.formData.month = 3
      wrapper.vm.formData.day = 15
      wrapper.vm.formData.year = 2025
      wrapper.vm.addHoliday()
      const emitted = wrapper.emitted('update:modelValue')[0][0]
      expect(emitted).toHaveLength(1)
      expect(emitted[0]).toMatchObject({
        name: 'Holi',
        month: 3,
        day: 15,
        year: 2025,
        guid: 'fixed-guid',
      })
    })

    it('sorts the resulting list by date', () => {
      const wrapper = mount(YearlyHolidays, {
        props: {
          modelValue: [
            { guid: 'a', name: 'NY', month: 1, day: 1, year: 2025, isRecurringHoliday: false },
          ],
        },
      })
      wrapper.vm.formData.name = 'Mid'
      wrapper.vm.formData.month = 6
      wrapper.vm.formData.day = 1
      wrapper.vm.formData.year = 2024
      wrapper.vm.addHoliday()
      const emitted = wrapper.emitted('update:modelValue')[0][0]
      expect(emitted.map((h) => h.name)).toEqual(['Mid', 'NY'])
    })

    it('handles a null modelValue safely', () => {
      const wrapper = mount(YearlyHolidays, { props: { modelValue: null } })
      wrapper.vm.formData.name = 'Solo'
      wrapper.vm.addHoliday()
      expect(wrapper.emitted('update:modelValue')[0][0]).toHaveLength(1)
    })
  })

  describe('addHoliday — update existing', () => {
    it('replaces the entry whose guid matches editingHolidayId and clears editing state', () => {
      const wrapper = mount(YearlyHolidays, {
        props: {
          modelValue: [
            { guid: 'a', name: 'Old', month: 1, day: 1, year: 2025, isRecurringHoliday: false },
            { guid: 'b', name: 'B', month: 2, day: 2, year: 2025, isRecurringHoliday: false },
          ],
        },
      })
      wrapper.vm.editingHolidayId = 'a'
      wrapper.vm.formData = {
        name: 'New',
        month: 1,
        day: 1,
        year: 2025,
        isRecurringHoliday: false,
      }
      wrapper.vm.addHoliday()
      const emitted = wrapper.emitted('update:modelValue')[0][0]
      const updated = emitted.find((h) => h.guid === 'a')
      expect(updated).toMatchObject({ name: 'New', guid: 'a' })
      expect(wrapper.vm.editingHolidayId).toBeNull()
    })
  })

  describe('editHoliday', () => {
    it('puts the row into edit mode and copies its values into formData', () => {
      const wrapper = mount(YearlyHolidays, {
        props: {
          modelValue: [
            { guid: 'a', name: 'X', month: 5, day: 5, year: 2025, isRecurringHoliday: true },
          ],
        },
      })
      wrapper.vm.editHoliday(wrapper.props().modelValue[0])
      expect(wrapper.vm.editingHolidayId).toBe('a')
      expect(wrapper.vm.formData).toMatchObject({
        name: 'X',
        month: 5,
        day: 5,
        year: 2025,
        isRecurringHoliday: true,
      })
    })
  })

  describe('removeHoliday', () => {
    it('drops the matching guid', () => {
      const wrapper = mount(YearlyHolidays, {
        props: {
          modelValue: [
            { guid: 'a', name: 'A' },
            { guid: 'b', name: 'B' },
          ],
        },
      })
      wrapper.vm.removeHoliday('a')
      expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([{ guid: 'b', name: 'B' }])
    })
  })

  describe('handleRecurringChange', () => {
    it('sets isRecurringHoliday and zeros out year when checked', () => {
      const wrapper = mount(YearlyHolidays, { props: { modelValue: [] } })
      wrapper.vm.formData.year = 2025
      wrapper.vm.handleRecurringChange(true)
      expect(wrapper.vm.formData.isRecurringHoliday).toBe(true)
      expect(wrapper.vm.formData.year).toBe(0)
    })

    it('sets isRecurringHoliday=false (and still zeros year per current impl)', () => {
      const wrapper = mount(YearlyHolidays, { props: { modelValue: [] } })
      wrapper.vm.handleRecurringChange(false)
      expect(wrapper.vm.formData.isRecurringHoliday).toBe(false)
      expect(wrapper.vm.formData.year).toBe(0)
    })
  })

  describe('resetFormData', () => {
    it('clears edit state and restores defaults', () => {
      const wrapper = mount(YearlyHolidays, { props: { modelValue: [] } })
      wrapper.vm.editingHolidayId = 'a'
      wrapper.vm.formData.name = 'something'
      wrapper.vm.resetFormData()
      expect(wrapper.vm.editingHolidayId).toBeNull()
      expect(wrapper.vm.formData).toMatchObject({
        month: 1,
        day: 1,
        name: '',
        isRecurringHoliday: false,
      })
      expect(typeof wrapper.vm.formData.year).toBe('number')
    })
  })
  describe('v-model bindings', () => {
    const mountHolidays = () => mount(YearlyHolidays, { props: { modelValue: [] } })

    it('MonthPicker: update:modelValue writes formData.month', async () => {
      const wrapper = mountHolidays()
      await wrapper.findComponent({ name: 'MonthPicker' }).vm.$emit('update:modelValue', 3)
      expect(wrapper.vm.formData.month).toBe(3)
    })

    it('DayPicker: update:modelValue writes formData.day', async () => {
      const wrapper = mountHolidays()
      await wrapper.findComponent({ name: 'DayPicker' }).vm.$emit('update:modelValue', 15)
      expect(wrapper.vm.formData.day).toBe(15)
    })

    it('YearPicker: update:modelValue writes formData.year', async () => {
      const wrapper = mountHolidays()
      await wrapper.findComponent({ name: 'YearPicker' }).vm.$emit('update:modelValue', 2027)
      expect(wrapper.vm.formData.year).toBe(2027)
    })

    it('name MInput: update:modelValue writes formData.name and reaches the emitted holiday', async () => {
      const wrapper = mountHolidays()
      const nameInput = wrapper
        .findAllComponents({ name: 'MInput' })
        .find((c) => c.attributes('id') === 'name-input')
      await nameInput.vm.$emit('update:modelValue', 'Republic Day')
      expect(wrapper.vm.formData.name).toBe('Republic Day')
      wrapper.vm.addHoliday()
      expect(wrapper.emitted('update:modelValue')[0][0][0]).toMatchObject({
        name: 'Republic Day',
      })
    })
  })
})
