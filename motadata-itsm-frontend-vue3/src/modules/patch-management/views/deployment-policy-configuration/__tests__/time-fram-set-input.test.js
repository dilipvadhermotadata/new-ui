/**
 * @testType Component
 * @covers src/modules/patch-management/views/deployment-policy-configuration/time-fram-set-input.vue
 * @description Tests the TimeFramSetInput component including v-model binding, add/remove time-frame
 * items, unit selection, and slot rendering via the MultipleFormItems stub.
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { h } from 'vue'

// The global MTooltip stub drops the trigger slot, which is where the disabled bin lives.
const TooltipSlotStub = {
  name: 'MTooltip',
  setup(_, { slots }) {
    return () => h('div', { class: 'tooltip-stub' }, [slots.trigger?.(), slots.default?.()])
  },
}

const MultipleFormItemsSlotStub = {
  name: 'MultipleFormItems',
  props: ['modelValue', 'buttonSize', 'showIcon'],
  setup(_, { slots }) {
    return () =>
      h('div', { class: 'mfi-stub' }, [
        slots['add-item']?.({ add: () => {} }),
        slots.default?.({
          item: { time: 5, unit: 'minutes', guid: 'g1' },
          remove: () => {},
        }),
      ])
  },
}

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
    __tc: (key) => key,
  }),
}))

vi.mock('@/components/multiple-form-item.vue', () => ({
  default: {
    name: 'MultipleFormItems',
    template: '<div />',
    props: ['modelValue'],
  },
}))

import TimeFramSetInput from '../time-fram-set-input.vue'

const MultipleFormItemsStub = {
  name: 'MultipleFormItems',
  template: '<div class="stub" />',
  props: ['modelValue', 'buttonSize', 'showIcon'],
}

describe('TimeFramSetInput Component', () => {
  const createWrapper = (props = {}) => {
    return shallowMount(TimeFramSetInput, {
      props: {
        modelValue: [],
        ...props,
      },
      global: {
        stubs: {
          MultipleFormItems: MultipleFormItemsStub,
        },
      },
    })
  }

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('defaults modelValue to empty array', () => {
    const wrapper = createWrapper()
    expect(wrapper.props('modelValue')).toEqual([])
  })

  it('computes timeFramSet from modelValue', () => {
    const items = [
      { time: 5, unit: 'minutes', guid: '1' },
      { time: 2, unit: 'hours', guid: '2' },
    ]
    const wrapper = createWrapper({ modelValue: items })
    expect(wrapper.vm.timeFramSet).toEqual(items)
  })

  it('emits update:modelValue when timeFramSet is set', async () => {
    const wrapper = createWrapper()
    const newItems = [{ time: 10, unit: 'days', guid: '3' }]
    wrapper.vm.timeFramSet = newItems
    expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(newItems)
  })

  it('defines unitOptions with minutes, hours, days', () => {
    const wrapper = createWrapper()
    const options = wrapper.vm.unitOptions
    expect(options).toHaveLength(3)
    expect(options.map((o) => o.key)).toEqual(['minutes', 'hours', 'days'])
  })

  it('returns empty array when modelValue is null', () => {
    const wrapper = createWrapper({ modelValue: null })
    expect(wrapper.vm.timeFramSet).toEqual([])
  })

  it('emits empty array when set to null', () => {
    const wrapper = createWrapper()
    wrapper.vm.timeFramSet = null
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual([])
  })

  it('unitOptions have correct text from tc mock', () => {
    const wrapper = createWrapper()
    const texts = wrapper.vm.unitOptions.map((o) => o.text)
    expect(texts).toEqual(['minutes', 'hours', 'days'])
  })

  it('setting timeFramSet with multiple items emits full array', () => {
    const wrapper = createWrapper()
    const items = [
      { time: 5, unit: 'minutes', guid: '1' },
      { time: 10, unit: 'hours', guid: '2' },
    ]
    wrapper.vm.timeFramSet = items
    expect(wrapper.emitted('update:modelValue')[0][0]).toEqual(items)
  })

  it('preserves existing items when passed via modelValue', () => {
    const items = [{ time: 3, unit: 'days', guid: 'abc' }]
    const wrapper = createWrapper({ modelValue: items })
    expect(wrapper.vm.timeFramSet).toEqual(items)
  })

  describe('slot rendering', () => {
    const mountWithSlots = () =>
      mount(TimeFramSetInput, {
        props: { modelValue: [{ time: 5, unit: 'minutes', guid: 'g1' }] },
        global: {
          stubs: { MultipleFormItems: MultipleFormItemsSlotStub },
        },
      })

    it('renders add-item slot with add link and plus icon', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('add')
    })

    it('renders default slot with time and unit form items', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('time')
      expect(html).toContain('unit')
    })

    it('renders delete link in default slot', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('delete')
    })

    // The power-action form passes minItems=1: at least one interval is required, so the last row's
    // bin stays visible but cannot be used.
    it('disables the bin on the last remaining row and says why', () => {
      const wrapper = mount(TimeFramSetInput, {
        props: { modelValue: [{ time: 5, unit: 'minutes', guid: 'g1' }], minItems: 1 },
        global: {
          stubs: { MultipleFormItems: MultipleFormItemsSlotStub, MTooltip: TooltipSlotStub },
        },
      })
      const html = wrapper.html()
      expect(html).toContain('cursor-not-allowed')
      expect(html).toContain('at_least_one_interval_is_required')
    })

    it('keeps the bin usable while more rows than the minimum remain', () => {
      const wrapper = mount(TimeFramSetInput, {
        props: {
          modelValue: [
            { time: 3, unit: 'minutes', guid: 'g1' },
            { time: 10, unit: 'minutes', guid: 'g2' },
          ],
          minItems: 1,
        },
        global: { stubs: { MultipleFormItems: MultipleFormItemsSlotStub } },
      })
      expect(wrapper.html()).not.toContain('cursor-not-allowed')
    })

    it('leaves the deployment policy bin untouched when no minimum is set', () => {
      const wrapper = mount(TimeFramSetInput, {
        props: { modelValue: [{ time: 5, unit: 'minutes', guid: 'g1' }] },
        global: { stubs: { MultipleFormItems: MultipleFormItemsSlotStub } },
      })
      expect(wrapper.html()).not.toContain('cursor-not-allowed')
    })
  })
})
