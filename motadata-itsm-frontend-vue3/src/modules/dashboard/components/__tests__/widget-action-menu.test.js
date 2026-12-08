import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => `tc:${k}`, __t: (k) => `__${k}` }),
}))

import WidgetActionMenu from '../widget-action-menu.vue'

const allSlots = (name) => ({
  name,
  inheritAttrs: false,
  setup(_, { slots }) {
    return () =>
      h(
        'div',
        { 'data-stub': name },
        Object.keys(slots).map((s) => h('div', { 'data-slot': s }, slots[s]()))
      )
  },
})

import { h } from 'vue'

const stubs = {
  MTooltip: allSlots('MTooltip'),
  MDropdown: {
    name: 'MDropdown',
    props: ['open'],
    emits: ['update:open'],
    setup(_, { slots }) {
      return () => h('div', [slots.trigger?.(), slots.menu?.()])
    },
  },
  MMenu: allSlots('MMenu'),
  MSubMenu: allSlots('MSubMenu'),
  MMenuDivider: { name: 'MMenuDivider', template: '<hr />' },
  MMenuItem: {
    name: 'MMenuItem',
    emits: ['click'],
    template: '<div class="item" @click="$emit(\'click\')"><slot /></div>',
  },
  MButton: {
    name: 'MButton',
    emits: ['click'],
    template: '<button @click="$emit(\'click\')"><slot /></button>',
  },
  MIcon: { name: 'MIcon', props: ['name'], template: '<i :data-icon="name" />' },
}

const full = {
  canRemove: true,
  canDuplicate: true,
  canEmailPdf: true,
  inGroup: true,
  currentChartType: 'line',
  chartTypes: [
    { value: 'line', text: 'Line', icon: 'line' },
    { value: 'bar', text: 'Bar', icon: 'bar' },
  ],
  moveTargets: [{ id: 'g1', name: 'Group 1', count: 3 }],
  exportFormats: [{ key: 'png', text: 'PNG' }],
}

const mountMenu = (props = {}) => mount(WidgetActionMenu, { props, global: { stubs } })
const itemByText = (w, text) => w.findAll('.item').find((i) => i.text().includes(text))

describe('WidgetActionMenu', () => {
  it('hides optional entries by default', () => {
    const wrapper = mountMenu()
    const texts = wrapper.findAll('.item').map((i) => i.text())
    expect(texts).toEqual(['edit', 'full_screen'])
    expect(wrapper.text()).not.toContain('chart_type')
    expect(wrapper.text()).not.toContain('move_to_group')
    expect(wrapper.text()).not.toContain('tc:export')
  })

  it('hides refresh and edit when switched off', () => {
    const wrapper = mountMenu({ showRefresh: false, showEdit: false })
    expect(wrapper.find('[data-stub="MTooltip"]').exists()).toBe(false)
    expect(wrapper.findAll('.item').map((i) => i.text())).toEqual(['full_screen'])
  })

  it('renders every entry with full props', () => {
    const wrapper = mountMenu(full)
    expect(wrapper.text()).toContain('chart_type')
    expect(wrapper.text()).toContain('move_to_another_group')
    expect(wrapper.text()).toContain('Group 1')
    expect(wrapper.text()).toContain('tc:export')
    expect(wrapper.text()).toContain('email_as_pdf')
    expect(wrapper.text()).toContain('remove')
    expect(wrapper.findAll('[data-icon="check"]')).toHaveLength(1)
  })

  it('labels the move entry for ungrouped tiles', () => {
    const wrapper = mountMenu({ ...full, inGroup: false })
    expect(wrapper.text()).toContain('move_to_group')
    expect(wrapper.text()).not.toContain('move_to_another_group')
  })

  it('emits refresh from the toolbar button', async () => {
    const wrapper = mountMenu()
    await wrapper.findAll('button')[0].trigger('click')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })

  it.each([
    ['edit', 'edit', undefined],
    ['full_screen', 'fullscreen', undefined],
    ['duplicate', 'duplicate', undefined],
    ['remove', 'remove', undefined],
    ['Bar', 'chart-type', 'bar'],
    ['Group 1', 'move-to-group', 'g1'],
    ['PNG', 'export', 'png'],
    ['email_as_pdf', 'export', 'email-pdf'],
  ])('clicking %s emits %s with its payload', async (text, event, payload) => {
    const wrapper = mountMenu(full)
    await itemByText(wrapper, text).trigger('click')
    expect(wrapper.emitted(event)).toHaveLength(1)
    expect(wrapper.emitted(event)[0][0]).toBe(payload)
  })

  it('closes the dropdown after an action', async () => {
    const wrapper = mountMenu(full)
    const dropdown = wrapper.findComponent({ name: 'MDropdown' })
    await dropdown.vm.$emit('update:open', true)
    expect(wrapper.classes('is-open')).toBe(true)
    await itemByText(wrapper, 'duplicate').trigger('click')
    expect(wrapper.classes('is-open')).toBe(false)
  })
})
