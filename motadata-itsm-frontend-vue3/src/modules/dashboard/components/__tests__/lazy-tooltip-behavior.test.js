import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'

import LazyTooltip from '../lazy-tooltip.vue'

const show = vi.fn()
const MTooltip = defineComponent({
  name: 'MTooltip',
  inheritAttrs: false,
  setup:
    (_, { slots, attrs }) =>
    () =>
      h('div', { class: 'tip', placement: attrs.placement }, [
        slots.trigger?.({ show }),
        h('em', { class: 'tip-body' }, slots.default?.()),
      ]),
})

describe('LazyTooltip', () => {
  it('renders only the trigger until hovered, then mounts the tooltip and opens it', async () => {
    const wrapper = mount(LazyTooltip, {
      attrs: { placement: 'left' },
      slots: { trigger: '<button class="t">hi</button>', default: 'Tip text' },
      global: { stubs: { MTooltip } },
    })
    expect(wrapper.find('.tip').exists()).toBe(false)
    expect(wrapper.find('.t').exists()).toBe(true)

    await wrapper.find('span').trigger('mouseenter')
    expect(wrapper.find('.tip').attributes('placement')).toBe('left')
    expect(wrapper.find('.tip-body').text()).toBe('Tip text')
    expect(wrapper.find('.t').exists()).toBe(true)
    expect(show).toHaveBeenCalled()
  })
})
