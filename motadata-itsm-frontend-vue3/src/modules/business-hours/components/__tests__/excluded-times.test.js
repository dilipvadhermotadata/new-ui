import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'fixed-guid'),
}))

vi.mock('../day-picker.vue', () => ({
  default: {
    name: 'DayPicker',
    props: ['modelValue'],
    emits: ['update:modelValue'],
    template: '<div class="stub-DayPicker" />',
  },
}))

import ExcludedTimes from '../excluded-times.vue'

describe('ExcludedTimes', () => {
  it('renders with an empty list', () => {
    const wrapper = mount(ExcludedTimes, { props: { modelValue: [] } })
    expect(wrapper.find('.stub-MButton').exists()).toBe(true)
    expect(wrapper.findAll('.stub-MIcon')).toHaveLength(0)
  })

  it('renders one row per existing excluded time', () => {
    const wrapper = mount(ExcludedTimes, {
      props: {
        modelValue: [
          { guid: 'a', dayNumber: 'first', day: 'Monday', name: 'Diwali Off' },
          { guid: 'b', dayNumber: 'last', day: 'Friday', name: 'Holi Off' },
        ],
      },
    })
    expect(wrapper.text()).toContain('Diwali Off')
    expect(wrapper.text()).toContain('Holi Off')
  })

  describe('addExcludedTime', () => {
    it('emits update:modelValue with the new entry appended and a generated guid', () => {
      const wrapper = mount(ExcludedTimes, { props: { modelValue: [] } })
      // formData starts as { dayNumber: 'first', day: 'Monday', name: '' } —
      // simulate user filling in the name
      wrapper.vm.formData.name = 'Diwali Off'
      wrapper.vm.addExcludedTime()
      expect(wrapper.emitted('update:modelValue')).toHaveLength(1)
      const emitted = wrapper.emitted('update:modelValue')[0][0]
      expect(emitted).toHaveLength(1)
      expect(emitted[0]).toMatchObject({
        dayNumber: 'first',
        day: 'Monday',
        name: 'Diwali Off',
        guid: 'fixed-guid',
      })
    })

    it('appends to an existing list rather than replacing', () => {
      const wrapper = mount(ExcludedTimes, {
        props: { modelValue: [{ guid: 'a', name: 'A' }] },
      })
      wrapper.vm.formData.name = 'B'
      wrapper.vm.addExcludedTime()
      const emitted = wrapper.emitted('update:modelValue')[0][0]
      expect(emitted).toHaveLength(2)
      expect(emitted[0]).toMatchObject({ guid: 'a', name: 'A' })
      expect(emitted[1]).toMatchObject({ name: 'B', guid: 'fixed-guid' })
    })

    it('handles a null modelValue safely (treats it as [])', () => {
      const wrapper = mount(ExcludedTimes, { props: { modelValue: null } })
      wrapper.vm.formData.name = 'Solo'
      wrapper.vm.addExcludedTime()
      expect(wrapper.emitted('update:modelValue')[0][0]).toHaveLength(1)
    })

    it('after add, resets formData to the same {dayNumber, day, name} shape the form reads (TFS-46134)', () => {
      const wrapper = mount(ExcludedTimes, { props: { modelValue: [] } })
      wrapper.vm.formData.name = 'X'
      wrapper.vm.formData.dayNumber = 'last'
      wrapper.vm.formData.day = 'Friday'
      wrapper.vm.addExcludedTime()
      expect(wrapper.vm.formData).toMatchObject({ dayNumber: 'first', name: '' })
      expect(wrapper.vm.formData.day).toBeTruthy()
      expect(wrapper.vm.formData.month).toBeUndefined()
    })

    it('Add Time button becomes enabled again for the next entry, since dayNumber/day survive the reset (TFS-46134)', async () => {
      const wrapper = mount(ExcludedTimes, { props: { modelValue: [] } })
      wrapper.vm.formData.name = 'X'
      wrapper.vm.addExcludedTime()
      await wrapper.vm.$nextTick()

      // Simulate the user typing a second entry's name — with the old {month,day,name}
      // reset shape, dayNumber stayed undefined forever and this button never re-enabled.
      wrapper.vm.formData.name = 'Y'
      await wrapper.vm.$nextTick()
      const addBtn = wrapper.find('#add-time-btn')
      expect(addBtn.attributes('disabled')).not.toBe('true')
    })
  })

  describe('removeItem', () => {
    it('drops the matching guid', () => {
      const wrapper = mount(ExcludedTimes, {
        props: {
          modelValue: [
            { guid: 'a', name: 'A' },
            { guid: 'b', name: 'B' },
          ],
        },
      })
      wrapper.vm.removeItem('a')
      expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([{ guid: 'b', name: 'B' }])
    })

    it('emits the same list when guid is unknown', () => {
      const wrapper = mount(ExcludedTimes, {
        props: { modelValue: [{ guid: 'a', name: 'A' }] },
      })
      wrapper.vm.removeItem('zzz')
      expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([{ guid: 'a', name: 'A' }])
    })
  })
  describe('v-model bindings', () => {
    const mountExcluded = () => mount(ExcludedTimes, { props: { modelValue: [] } })

    const findById = (wrapper, name, id) =>
      wrapper.findAllComponents({ name }).find((c) => c.attributes('id') === id)

    it('dayNumber FlotoDropdownPicker: update:modelValue writes formData.dayNumber', async () => {
      const wrapper = mountExcluded()
      await findById(wrapper, 'FlotoDropdownPicker', 'day-number-picker').vm.$emit(
        'update:modelValue',
        'last'
      )
      expect(wrapper.vm.formData.dayNumber).toBe('last')
    })

    it('DayPicker: update:modelValue writes formData.day', async () => {
      const wrapper = mountExcluded()
      await wrapper.findComponent({ name: 'DayPicker' }).vm.$emit('update:modelValue', 'Friday')
      expect(wrapper.vm.formData.day).toBe('Friday')
    })

    it('name MInput: update:modelValue writes formData.name and reaches the emitted entry', async () => {
      const wrapper = mountExcluded()
      await findById(wrapper, 'MInput', 'name-input').vm.$emit('update:modelValue', 'Diwali Off')
      expect(wrapper.vm.formData.name).toBe('Diwali Off')
      wrapper.vm.addExcludedTime()
      expect(wrapper.emitted('update:modelValue')[0][0][0]).toMatchObject({ name: 'Diwali Off' })
    })
  })
})
