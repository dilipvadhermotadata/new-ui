import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import FieldFilterDropdown from '../field-filter-dropdown.vue'

const options = [
  { text: 'All Fields', key: 'all' },
  { text: 'Empty Fields', key: 'empty' },
]

// Mirrors MDropdown's default rendering: one menu-item slot per option.
const stubs = {
  MDropdown: {
    props: ['options'],
    emits: ['change'],
    template: `<div><slot name="trigger" />
      <ul><li v-for="o in options" :key="o.key">
        <slot name="menu-item" :item="o" :select-item="(i) => $emit('change', i)" />
      </li></ul></div>`,
  },
  MTooltip: { template: '<span><slot name="trigger" /></span>' },
  MButton: { template: '<button v-bind="$attrs"><slot /></button>' },
  MIcon: { props: ['name'], template: '<i :data-name="name" v-bind="$attrs" />' },
}

function mountIt(modelValue) {
  return mount(FieldFilterDropdown, { props: { options, modelValue }, global: { stubs } })
}

describe('FieldFilterDropdown', () => {
  it('marks only the selected option with a check and primary text', () => {
    const wrapper = mountIt('empty')
    const links = wrapper.findAll('li a')
    expect(links[0].classes()).not.toContain('text-primary')
    expect(links[0].find('i').exists()).toBe(false)
    expect(links[1].classes()).toContain('text-primary')
    expect(links[1].find('i').attributes('data-name')).toBe('lucide-check')
  })

  it('tints the trigger only while a filter other than "all" is applied', () => {
    expect(mountIt('all').find('button i').classes()).not.toContain('text-primary')
    expect(mountIt('required').find('button i').classes()).toContain('text-primary')
  })

  it('shows an option icon before its label when one is given', () => {
    const wrapper = mount(FieldFilterDropdown, {
      props: {
        options: [{ text: 'Forward', key: 'fwd', icon: 'lucide-forward' }],
        modelValue: 'all',
      },
      global: { stubs },
    })
    expect(wrapper.find('li a i').attributes('data-name')).toBe('lucide-forward')
  })

  it('re-emits the chosen option as change', async () => {
    const wrapper = mountIt('all')
    await wrapper.findAll('li a')[1].trigger('click')
    expect(wrapper.emitted('change')[0][0]).toEqual(options[1])
  })
})
