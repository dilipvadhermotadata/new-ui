import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k }) }))

const setTimeUnit = vi.hoisted(() => vi.fn())

const FlotoDaytimePicker = defineComponent({
  name: 'FlotoDaytimePicker',
  props: ['modelValue', 'allowedUnits', 'placeholder', 'asInput'],
  emits: ['update:modelValue', 'timeUnit'],
  setup(_, { expose }) {
    expose({ setTimeUnit })
    return () => h('div', { class: 'daytime' })
  },
})
const FlotoDatePicker = defineComponent({
  name: 'FlotoDatePicker',
  props: [
    'modelValue',
    'allowClear',
    'maxDate',
    'minDate',
    'showTime',
    'getPopupContainer',
    'placeholder',
  ],
  emits: ['change'],
  setup: () => () => h('div', { class: 'datepicker' }),
})
const FlotoFormItem = defineComponent({
  name: 'FlotoFormItem',
  props: ['modelValue', 'rules', 'vid'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'item' }, slots.default?.()),
})
const MRadio = defineComponent({
  name: 'MRadio',
  props: ['value', 'checked'],
  setup:
    (_, { slots }) =>
    () =>
      h('label', { class: 'radio' }, slots.default?.()),
})

import CreatedTime from '../created-time.vue'

const wrappers = []
afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  setTimeUnit.mockReset()
})

function mountCmp(props = {}) {
  const w = mount(CreatedTime, {
    attachTo: document.body,
    props: { type: 'createdTime', moduleName: 'request', operator: { value: 'equal' }, ...props },
    global: {
      stubs: {
        FlotoDaytimePicker,
        FlotoDatePicker,
        FlotoFormItem,
        MRadio,
        MMenu: { template: '<div><slot /></div>' },
        MMenuItem: { template: '<div><slot /></div>' },
      },
    },
  })
  wrappers.push(w)
  return w
}
const values = (w) => w.emitted('update:value').map((e) => e[0])
const labels = (w) => w.findAll('label').map((l) => l.text())

describe('CreatedTime behaviour', () => {
  it.each([
    [
      'createdTime on a request',
      { type: 'createdTime', moduleName: 'request' },
      [
        'last_1_hours',
        'last_8_hours',
        'last_24_hours',
        'today',
        'this_week',
        'this_month',
        'last_week',
        'last_month',
        'custom',
      ],
    ],
    [
      'createdTime on a purchase',
      { moduleName: 'purchase' },
      ['today', 'this_week', 'this_month', 'last_week', 'last_month', 'custom'],
    ],
    [
      'createdTime on a software license',
      { moduleName: 'software_license' },
      ['today', 'this_week', 'this_month', 'last_week', 'last_month', 'custom'],
    ],
    [
      'a non-createdTime date field',
      { type: 'createdDate' },
      ['today', 'this_week', 'this_month', 'last_week', 'last_month', 'custom'],
    ],
    [
      'contracts',
      { moduleName: 'contract' },
      ['this_week', 'this_month', 'last_week', 'last_month', 'custom'],
    ],
    [
      'dueBy',
      { type: 'dueBy' },
      ['overdue', 'today', 'tomorrow', 'this_week', 'this_month', 'custom'],
    ],
  ])('offers the right presets for %s', (_n, props, expected) => {
    const w = mountCmp(props)
    expect(labels(w)).toEqual(expected)
  })

  it('selects and emits the first preset when no value is given', () => {
    const w = mountCmp({ type: 'dueBy' })
    expect(values(w)).toEqual(['overdue'])
    expect(w.vm.$.setupState.timeType).toBe('overdue')
  })

  it('does not emit an initial preset when a value is provided', () => {
    const w = mountCmp({ value: 'today' })
    expect(w.emitted('update:value')).toBeUndefined()
    expect(w.vm.$.setupState.timeType).toBe('today')
  })

  it('picking a preset emits it and hides the custom pickers', async () => {
    const w = mountCmp({ value: '1700000000000' })
    expect(w.findComponent(FlotoDatePicker).exists()).toBe(true)
    await w.findAll('label')[0].trigger('click')
    expect(values(w).at(-1)).toBe('last_1_hours')
    expect(w.findComponent(FlotoDatePicker).exists()).toBe(false)
  })

  it('picking custom keeps a numeric value and drops a keyword value', async () => {
    const w = mountCmp({ value: 'today' })
    const custom = w.findAll('label').at(-1)
    await custom.trigger('click')
    expect(values(w).at(-1)).toBeUndefined()
    expect(w.vm.$.setupState.fromValue).toBeUndefined()
  })

  it('custom date picker writes from and to values back and constrains the range', async () => {
    const w = mountCmp({
      value: '1700000000000',
      toValue: '1800000000000',
      operator: { value: 'between' },
      allowTime: true,
    })
    const pickers = w.findAllComponents(FlotoDatePicker)
    expect(pickers).toHaveLength(2)
    expect(w.find('.mt-1\\.5').text()).toBe('to')
    expect(pickers[0].props()).toMatchObject({ allowClear: false, showTime: true })
    expect(pickers[0].props('maxDate')).toBe('1800000000000')
    expect(pickers[1].props('minDate')).toBe('1700000000000')
    await pickers[0].vm.$emit('change', 111)
    await pickers[1].vm.$emit('change', 222)
    expect(values(w).at(-1)).toBe(111)
    expect(w.emitted('update:toValue').at(-1)[0]).toBe(222)
    expect(pickers[0].props('getPopupContainer')()).toBe(document.body)
  })

  it('a non-between custom value shows a single date picker', () => {
    const w = mountCmp({ value: '1700000000000' })
    expect(w.findAllComponents(FlotoDatePicker)).toHaveLength(1)
    expect(w.find('.mb-4').exists()).toBe(false)
  })

  it('duration operators render day-time pickers and sync unit changes between them', async () => {
    const w = mountCmp({
      value: '5',
      toValue: '9',
      operator: { value: 'between_next' },
    })
    const pickers = w.findAllComponents(FlotoDaytimePicker)
    expect(pickers).toHaveLength(2)
    expect(w.findComponent(FlotoDatePicker).exists()).toBe(false)
    await pickers[0].vm.$emit('update:modelValue', 7)
    await pickers[1].vm.$emit('update:modelValue', 8)
    expect(values(w).at(-1)).toBe(7)
    expect(w.emitted('update:toValue').at(-1)[0]).toBe(8)
    await pickers[0].vm.$emit('timeUnit', 'hours')
    await pickers[1].vm.$emit('timeUnit', 'days')
    expect(setTimeUnit).toHaveBeenCalledWith('hours')
    expect(setTimeUnit).toHaveBeenCalledWith('days')
  })

  it('a single duration operator renders only the from day-time picker', () => {
    const w = mountCmp({ value: '5', operator: { value: 'before' } })
    expect(w.findAllComponents(FlotoDaytimePicker)).toHaveLength(1)
  })

  it('unit sync is skipped when the other picker is not mounted', async () => {
    const w = mountCmp({ value: '5', operator: { value: 'before' } })
    await w.findComponent(FlotoDaytimePicker).vm.$emit('timeUnit', 'hours')
    expect(setTimeUnit).not.toHaveBeenCalled()
  })

  it('switching to a range or duration operator forces custom and clears both values', async () => {
    const w = mountCmp({ value: 'today', toValue: '5' })
    expect(w.vm.$.setupState.timeType).toBe('today')
    await w.setProps({ operator: { value: 'between' } })
    expect(w.vm.$.setupState.timeType).toBe('custom')
    expect(w.vm.$.setupState.fromValue).toBeUndefined()
    expect(w.vm.$.setupState.toSelectedValue).toBeUndefined()
  })

  it('changing between non-range operators in custom mode clears the values', async () => {
    const w = mountCmp({ value: '1700000000000', operator: { value: 'equal' } })
    await w.setProps({ operator: { value: 'not_equal' } })
    expect(w.vm.$.setupState.fromValue).toBeUndefined()
  })

  it('leaves a preset untouched when switching between non-range operators', async () => {
    const w = mountCmp({ value: 'today', operator: { value: 'equal' } })
    await w.setProps({ operator: { value: 'not_equal' } })
    expect(w.vm.$.setupState.timeType).toBe('today')
  })
})
