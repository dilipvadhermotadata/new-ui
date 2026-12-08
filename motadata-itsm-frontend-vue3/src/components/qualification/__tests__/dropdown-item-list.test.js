import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

import DropdownItemList from '../dropdown-item-list.vue'

// The global MTooltip stub renders the default slot only, but the option label lives in
// its named "trigger" slot, so nothing would be visible without a local override.
const stubs = {
  MTooltip: { name: 'MTooltip', template: '<span><slot name="trigger" /></span>' },
}

const options = [
  { key: 1, text: 'Option 1' },
  { key: 2, text: 'Option 2' },
]

const mountComp = (props = {}, extra = {}) =>
  mount(DropdownItemList, { props: { options, ...props }, global: { stubs }, ...extra })

describe('dropdown-item-list.vue', () => {
  describe('rendering the options', () => {
    it('renders one row per option', () => {
      expect(mountComp().findAll('.tree-single-item')).toHaveLength(2)
    })

    it('labels a row from text, falling back to name then label', () => {
      const wrapper = mountComp({
        options: [
          { key: 1, text: 'From text' },
          { key: 2, name: 'From name' },
          { key: 3, label: 'From label' },
        ],
      })
      const rows = wrapper.findAll('.tree-single-item')
      expect(rows[0].text()).toContain('From text')
      expect(rows[1].text()).toContain('From name')
      expect(rows[2].text()).toContain('From label')
    })

    it('marks only the selected row active', () => {
      const wrapper = mountComp({ modelValue: 2 })
      const active = wrapper.findAll('.item-text').map((el) => el.classes('active'))
      expect(active).toEqual([false, true])
    })

    it('ticks the selected row, and only that one', () => {
      const wrapper = mountComp({ modelValue: 2 })
      expect(wrapper.findAllComponents({ name: 'MIcon' })).toHaveLength(1)
    })

    it('ticks nothing when the list has no selection', () => {
      expect(mountComp().findAllComponents({ name: 'MIcon' })).toHaveLength(0)
    })
  })

  describe('the empty state', () => {
    it('offers the no-data placeholder when there is nothing to list', () => {
      expect(
        mountComp({ options: [], showNoData: true }).findComponent({ name: 'FlotoNoData' }).exists()
      ).toBe(true)
    })

    it('shows it by default, without being asked', () => {
      expect(mountComp({ options: [] }).findComponent({ name: 'FlotoNoData' }).exists()).toBe(true)
    })

    it('stays silent when the caller suppresses it', () => {
      expect(
        mountComp({ options: [], showNoData: false })
          .findComponent({ name: 'FlotoNoData' })
          .exists()
      ).toBe(false)
    })

    it('never shows it while there are options', () => {
      expect(mountComp().findComponent({ name: 'FlotoNoData' }).exists()).toBe(false)
    })

    it('lets the caller replace it through the no-data slot', () => {
      const wrapper = mountComp(
        { options: [] },
        { slots: { 'no-data': '<span class="mine">Nothing here</span>' } }
      )
      expect(wrapper.find('.mine').exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'FlotoNoData' }).exists()).toBe(false)
    })
  })

  describe('what counts as selected', () => {
    it.each([
      ['a matching key', { key: 7 }, 7],
      ['a matching value when there is no key', { value: 'v' }, 'v'],
      ['a matching id when there is neither', { id: 3 }, 3],
    ])('recognises %s', (_label, option, modelValue) => {
      expect(mountComp({ modelValue }).vm.$.setupState.isSelected(option)).toBe(true)
    })

    it('recognises membership of a multi-select value', () => {
      const isSelected = mountComp({ modelValue: [1, 2] }).vm.$.setupState.isSelected
      expect(isSelected({ key: 1 })).toBe(true)
      expect(isSelected({ key: 3 })).toBe(false)
    })

    it('selects nothing when there is no value at all', () => {
      expect(mountComp({ modelValue: undefined }).vm.$.setupState.isSelected({ key: 1 })).toBe(
        false
      )
    })

    // Falsy keys are compared with the same `!value` guard as "no selection", so a key
    // of 0 can never appear selected. Pinned as-is.
    it('cannot mark a zero key as selected', () => {
      expect(mountComp({ modelValue: 0 }).vm.$.setupState.isSelected({ key: 0 })).toBe(false)
    })
  })

  describe('choosing an option', () => {
    it('emits the clicked option key', async () => {
      const wrapper = mountComp()
      await wrapper.findAll('.tree-single-item')[1].find('.cursor-pointer').trigger('click')
      expect(wrapper.emitted('update:model-value')[0]).toEqual([2])
    })

    it('emits the key, falling back to value then id', () => {
      const emitFor = (option) => {
        const wrapper = mountComp()
        wrapper.vm.$.setupState.handleChange(option)
        return wrapper.emitted('update:model-value')[0][0]
      }
      expect(emitFor({ key: 1, value: 'v', id: 9 })).toBe(1)
      expect(emitFor({ value: 'v', id: 9 })).toBe('v')
      expect(emitFor({ id: 9 })).toBe(9)
    })

    it('appends to the existing selection when multiple', () => {
      const wrapper = mountComp({ modelValue: [1], multiple: true })
      wrapper.vm.$.setupState.handleChange({ key: 2 })
      expect(wrapper.emitted('update:model-value')[0]).toEqual([[1, 2]])
    })

    it('starts a fresh list when multiple and nothing is selected yet', () => {
      const wrapper = mountComp({ modelValue: undefined, multiple: true })
      wrapper.vm.$.setupState.handleChange({ key: 2 })
      expect(wrapper.emitted('update:model-value')[0]).toEqual([[2]])
    })

    it('replaces the selection rather than appending when single', () => {
      const wrapper = mountComp({ modelValue: 1 })
      wrapper.vm.$.setupState.handleChange({ key: 2 })
      expect(wrapper.emitted('update:model-value')[0]).toEqual([2])
    })
  })

  it('lets the caller render its own row through the item slot, keeping the select handler', async () => {
    const wrapper = mountComp(
      {},
      {
        slots: {
          item: '<button class="custom" @click="params.select()">{{ params.item.text }}</button>',
        },
      }
    )
    expect(wrapper.findAll('.custom')).toHaveLength(2)
    await wrapper.findAll('.custom')[0].trigger('click')
    expect(wrapper.emitted('update:model-value')[0]).toEqual([1])
  })
})
