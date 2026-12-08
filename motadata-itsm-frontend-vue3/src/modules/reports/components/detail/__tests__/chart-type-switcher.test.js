import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount as fullMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, __t: (k) => k }) }))
vi.mock('@/components/chart/helper', () => ({
  WidgetTypeConstants: {
    LINE: 'line',
    HORIZONTAL_BAR: 'bar',
    VERTICAL_BAR: 'column',
    PIE: 'pie',
  },
}))

import ChartTypeSwitcher from '../chart-type-switcher.vue'

const mount = (props = {}) =>
  shallowMount(ChartTypeSwitcher, { props: { modelValue: 'line', ...props } })

const keys = (wrapper) => wrapper.vm.options.map((o) => o.key)

describe('ReportChartTypeSwitcher', () => {
  it('offers the four shapes the prototype does', () => {
    expect(keys(mount())).toEqual(['line', 'bar', 'column', 'pie'])
  })

  it('drops a type the report cannot draw', () => {
    // chart-details.vue removes pie when the y-axis column hasValueSelection;
    // the switcher must not put the chart into a state the form refused.
    expect(keys(mount({ excludeTypes: ['pie'] }))).toEqual(['line', 'bar', 'column'])
  })

  it('marks the active type for the trigger icon', () => {
    expect(mount({ modelValue: 'column' }).vm.activeOption.icon).toBe('chart-column')
  })

  it("uses the reference's Lucide chart glyphs", () => {
    expect(mount().vm.options.map((o) => o.icon)).toEqual([
      'chart-line',
      'chart-bar',
      'chart-column',
      'chart-pie',
    ])
  })

  it('falls back to the first option when the report uses an unlisted type', () => {
    // e.g. a StackedVerticalBar report — the trigger still needs an icon.
    expect(mount({ modelValue: 'StackedVerticalBar' }).vm.activeOption.key).toBe('line')
  })

  it('still resolves a trigger icon when the active type was excluded', () => {
    expect(mount({ modelValue: 'pie', excludeTypes: ['pie'] }).vm.activeOption.key).toBe('line')
  })

  describe('rendered menu', () => {
    const slotStub = (name, slots) => ({
      name,
      template: `<div class="stub-${name}">${slots.map((n) => `<slot name="${n}" />`).join('')}<slot /></div>`,
    })
    const menuItemStub = {
      name: 'MMenuItem',
      emits: ['click'],
      template: '<div class="menu-item" @click="$emit(\'click\')"><slot /></div>',
    }
    const render = (props = {}) =>
      fullMount(ChartTypeSwitcher, {
        props: { modelValue: 'line', ...props },
        global: {
          stubs: {
            MDropdown: slotStub('MDropdown', ['trigger', 'menu']),
            MTooltip: slotStub('MTooltip', ['trigger']),
            MMenuItem: menuItemStub,
          },
        },
      })

    it('emits update:modelValue with the clicked option key', async () => {
      const wrapper = render()
      const items = wrapper.findAll('.menu-item')
      expect(items).toHaveLength(4)
      await items[3].trigger('click')
      expect(wrapper.emitted('update:modelValue')).toEqual([['pie']])
    })

    it('shows the check icon only on the active option', () => {
      const wrapper = render({ modelValue: 'bar' })
      const checks = wrapper
        .findAll('.menu-item')
        .map((i) =>
          i
            .findAllComponents({ name: 'MIcon' })
            .some((c) => c.props('name') === 'check' || c.attributes('name') === 'check')
        )
      expect(checks).toEqual([false, true, false, false])
    })
  })
})
