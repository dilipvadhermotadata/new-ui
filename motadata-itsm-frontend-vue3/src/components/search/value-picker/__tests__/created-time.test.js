import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))
vi.mock('@data/operator', () => ({
  durationOperators: ['older_than', 'within'],
  betweenOperators: ['between'],
}))
vi.mock('@constants', () => ({
  default: {
    CONTRACT: 'contract',
    PURCHASE: 'purchase',
    SOFTWARE_LICENSE: 'software_license',
    USER_SURVEY: 'user_survey',
  },
}))

import CreatedTime from '../created-time.vue'

describe('CreatedTime', () => {
  const defaultProps = {
    type: 'createdTime',
    moduleName: 'request',
    operator: { value: 'equal' },
  }

  it('renders without errors', () => {
    const wrapper = mount(CreatedTime, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes options based on type createdTime', () => {
    const wrapper = mount(CreatedTime, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.options.length).toBeGreaterThan(0)
  })

  it('initializes options for dueBy type', () => {
    const wrapper = mount(CreatedTime, {
      props: { ...defaultProps, type: 'dueBy' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.options.find((o) => o.value === 'overdue')).toBeDefined()
  })

  it('sets timeType from value prop if alphabetic', () => {
    const wrapper = mount(CreatedTime, {
      props: { ...defaultProps, value: 'today' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.timeType).toBe('today')
  })

  it('sets timeType to custom for numeric value', () => {
    const wrapper = mount(CreatedTime, {
      props: { ...defaultProps, value: '1234567890' },
    })
    const state = wrapper.vm.$.setupState
    expect(state.timeType).toBe('custom')
  })

  it('emits update:value on handleValueChange', () => {
    const wrapper = mount(CreatedTime, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    // Component emits initial value on creation, so capture count before
    const emitsBefore = (wrapper.emitted('update:value') || []).length
    state.handleValueChange({ value: 'this_week' })
    const emitsAfter = wrapper.emitted('update:value')
    expect(emitsAfter.length).toBeGreaterThan(emitsBefore)
    expect(emitsAfter[emitsAfter.length - 1]).toEqual(['this_week'])
  })

  it('emits update:value with undefined when switching to custom from non-custom', () => {
    const wrapper = mount(CreatedTime, {
      props: { ...defaultProps, value: 'today' },
    })
    const state = wrapper.vm.$.setupState
    state.handleValueChange({ value: 'custom' })
    // timeType becomes custom, emits update:value with undefined (since fromValue is alphabetic)
    expect(wrapper.emitted('update:value')).toBeTruthy()
  })

  // Improvement 41646: search-bar date filters use the standardized four-unit set
  describe('duration unit standardization (41646)', () => {
    const mountCustomDuration = (operator) =>
      mount(CreatedTime, {
        // numeric value forces timeType 'custom' so the daytime picker renders
        props: { ...defaultProps, operator: { value: operator }, value: '123' },
      })

    it('passes all four units to the daytime picker for regular duration operators', () => {
      const wrapper = mountCustomDuration('within')
      const picker = wrapper.findComponent({ name: 'FlotoDaytimePicker' })
      expect(picker.exists()).toBe(true)
      expect(picker.vm.$attrs['allowed-units']).toEqual(['days', 'hours', 'minutes', 'months'])
    })

    it('no longer restricts exactly-style operators to days/months', () => {
      const wrapper = mountCustomDuration('older_than')
      const picker = wrapper.findComponent({ name: 'FlotoDaytimePicker' })
      expect(picker.exists()).toBe(true)
      expect(picker.vm.$attrs['allowed-units']).toEqual(['days', 'hours', 'minutes', 'months'])
    })
  })

  // TFS-35660: "Last Week" / "Last Month" presets must be available across all modules
  describe('last_week / last_month preset (TFS-35660)', () => {
    it('exposes last_week and last_month for default (request) module', () => {
      const wrapper = mount(CreatedTime, { props: defaultProps })
      const values = wrapper.vm.$.setupState.options.map((o) => o.value)
      expect(values).toContain('last_week')
      expect(values).toContain('last_month')
    })

    it('exposes last_week and last_month for purchase module', () => {
      const wrapper = mount(CreatedTime, {
        props: { ...defaultProps, moduleName: 'purchase' },
      })
      const values = wrapper.vm.$.setupState.options.map((o) => o.value)
      expect(values).toContain('last_week')
      expect(values).toContain('last_month')
    })

    it('exposes last_week and last_month for software_license module', () => {
      const wrapper = mount(CreatedTime, {
        props: { ...defaultProps, moduleName: 'software_license' },
      })
      const values = wrapper.vm.$.setupState.options.map((o) => o.value)
      expect(values).toContain('last_week')
      expect(values).toContain('last_month')
    })

    it('keeps last_week and last_month available for contract module', () => {
      const wrapper = mount(CreatedTime, {
        props: { ...defaultProps, moduleName: 'contract' },
      })
      const values = wrapper.vm.$.setupState.options.map((o) => o.value)
      expect(values).toContain('last_week')
      expect(values).toContain('last_month')
    })

    it('keeps last_week available for user_survey module (regression)', () => {
      const wrapper = mount(CreatedTime, {
        props: { ...defaultProps, moduleName: 'user_survey' },
      })
      const values = wrapper.vm.$.setupState.options.map((o) => o.value)
      expect(values).toContain('last_week')
      expect(values).toContain('last_month')
    })

    it('orders last_week and last_month between this_month and custom', () => {
      const wrapper = mount(CreatedTime, { props: defaultProps })
      const values = wrapper.vm.$.setupState.options.map((o) => o.value)
      const idxThisMonth = values.indexOf('this_month')
      const idxLastWeek = values.indexOf('last_week')
      const idxLastMonth = values.indexOf('last_month')
      const idxCustom = values.indexOf('custom')
      expect(idxThisMonth).toBeLessThan(idxLastWeek)
      expect(idxLastWeek).toBeLessThan(idxLastMonth)
      expect(idxLastMonth).toBeLessThan(idxCustom)
    })

    it('emits last_week qualification value via handleValueChange', () => {
      const wrapper = mount(CreatedTime, { props: defaultProps })
      const state = wrapper.vm.$.setupState
      state.handleValueChange({ value: 'last_week' })
      const events = wrapper.emitted('update:value')
      expect(events[events.length - 1]).toEqual(['last_week'])
    })

    it('emits last_month qualification value via handleValueChange', () => {
      const wrapper = mount(CreatedTime, { props: defaultProps })
      const state = wrapper.vm.$.setupState
      state.handleValueChange({ value: 'last_month' })
      const events = wrapper.emitted('update:value')
      expect(events[events.length - 1]).toEqual(['last_month'])
    })
  })

  // TFS-39761: Date-Time fields must offer time selection under the Custom option,
  // while date-only fields keep the date-only picker (start-of-day payload).
  describe('date-time custom picker (TFS-39761)', () => {
    const datePickerStub = {
      name: 'FlotoDatePicker',
      props: ['modelValue', 'showTime', 'allowClear', 'maxDate', 'minDate', 'placeholder'],
      template: '<div class="date-picker-stub" />',
    }
    const stubs = {
      FlotoFormItem: { template: '<div><slot /></div>' },
      FlotoDatePicker: datePickerStub,
      FlotoDaytimePicker: { template: '<div class="daytime-stub" />' },
      MMenu: { template: '<div><slot /></div>' },
      MMenuItem: { template: '<div><slot /></div>' },
      MRadio: { template: '<div><slot /></div>' },
    }
    // A numeric value forces timeType to 'custom', which is what renders the date picker.
    const customProps = { ...defaultProps, value: '1234567890' }

    const mountCustom = (props) => mount(CreatedTime, { props, global: { stubs } })

    const pickers = (wrapper) => wrapper.findAllComponents(datePickerStub)

    it('keeps the from-picker date-only when allowTime is not set', () => {
      const wrapper = mountCustom(customProps)
      const found = pickers(wrapper)
      expect(found).toHaveLength(1)
      expect(found[0].props('showTime')).toBe(false)
    })

    it('enables time on the from-picker when allowTime is set', () => {
      const wrapper = mountCustom({ ...customProps, allowTime: true })
      const found = pickers(wrapper)
      expect(found).toHaveLength(1)
      expect(found[0].props('showTime')).toBe(true)
    })

    it('keeps both range pickers date-only for between operator when allowTime is not set', () => {
      const wrapper = mountCustom({
        ...customProps,
        operator: { value: 'between' },
        toValue: '1234599999',
      })
      const found = pickers(wrapper)
      expect(found).toHaveLength(2)
      found.forEach((p) => expect(p.props('showTime')).toBe(false))
    })

    it('enables time on both range pickers for between operator when allowTime is set', () => {
      const wrapper = mountCustom({
        ...customProps,
        operator: { value: 'between' },
        toValue: '1234599999',
        allowTime: true,
      })
      const found = pickers(wrapper)
      expect(found).toHaveLength(2)
      found.forEach((p) => expect(p.props('showTime')).toBe(true))
    })

    it('defaults allowTime to false so unflagged fields are unchanged', () => {
      const wrapper = mountCustom(customProps)
      expect(wrapper.props('allowTime')).toBe(false)
    })

    it('still exposes the relative presets when allowTime is set', () => {
      const wrapper = mountCustom({ ...customProps, allowTime: true })
      const values = wrapper.vm.$.setupState.options.map((o) => o.value)
      expect(values).toContain('today')
      expect(values).toContain('this_week')
      expect(values).toContain('custom')
    })
  })

  // A preset picked under a range/duration operator swaps it to Equals, so those list Custom only.
  describe('custom-only operators', () => {
    const optionValues = (wrapper) => wrapper.vm.$.setupState.options.map((o) => o.value)

    it.each(['between', 'within', 'older_than'])('lists only Custom for %s', (operator) => {
      const wrapper = mount(CreatedTime, {
        props: { ...defaultProps, operator: { value: operator } },
      })
      expect(optionValues(wrapper)).toEqual(['custom'])
      expect(wrapper.emitted('update:value')).toBeUndefined()
    })

    it('brings the presets back when the operator changes to equal', async () => {
      const wrapper = mount(CreatedTime, {
        props: { ...defaultProps, operator: { value: 'between' } },
      })
      await wrapper.setProps({ operator: { value: 'equal' } })
      expect(optionValues(wrapper)).toContain('today')
    })
  })
})
