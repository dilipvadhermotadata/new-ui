import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, n) => (n ? `${k}|${n.count}|${n.name}` : k), tc: (k) => k }),
}))

import GroupHeader from '../group-header.vue'

const stubs = {
  MButton: {
    name: 'MButton',
    props: ['disabled'],
    template: '<button :disabled="disabled" @click="$emit(\'click\')"><slot /></button>',
    emits: ['click'],
  },
  MIcon: { name: 'MIcon', props: ['name'], template: '<i :data-icon="name" />' },
  MTooltip: {
    name: 'MTooltip',
    template: '<div class="tip"><slot name="trigger" /><slot /></div>',
  },
  MDropdown: {
    name: 'MDropdown',
    props: ['open'],
    template: '<div><slot name="trigger" /><slot name="menu" /></div>',
  },
  MMenu: { template: '<div><slot /></div>' },
  MMenuItem: {
    name: 'MMenuItem',
    template: '<div class="mi" @click="$emit(\'click\')"><slot /></div>',
    emits: ['click'],
  },
  FlotoDeleteBtn: {
    name: 'FlotoDeleteBtn',
    props: ['message'],
    emits: ['confirm'],
    template: '<div><slot /></div>',
  },
  FlotoTimeRangePicker: {
    name: 'FlotoTimeRangePicker',
    props: ['modelValue'],
    emits: ['change'],
    template: '<div><slot name="header" /><slot name="trigger" resolved-range="Today" /></div>',
  },
  InlineEdit: {
    name: 'InlineEdit',
    props: ['modelValue', 'disabled'],
    emits: ['update:modelValue'],
    template: '<div><slot name="item-renderer" :edit="() => $emit(\'editing\')" /></div>',
  },
}

let wrapper
const mount = (props = {}) => {
  wrapper = shallowMount(GroupHeader, {
    props: { group: { name: 'Ops', collapsed: false }, filters: { a: 1 }, tileCount: 3, ...props },
    global: { stubs },
  })
  return wrapper
}
const byLabel = (label) => wrapper.find(`[aria-label="${label}"]`)

describe('GroupHeader', () => {
  afterEach(() => wrapper?.unmount())

  it.each([
    [false, 'collapse', 'chevron-down'],
    [true, 'expand', 'chevron-right'],
  ])('collapsed=%s labels the toggle %s and emits toggle', async (collapsed, label, icon) => {
    mount({ group: { name: 'Ops', collapsed } })
    const btn = byLabel(label)
    expect(btn.find('i').attributes('data-icon')).toBe(icon)
    await btn.trigger('click')
    expect(wrapper.emitted('toggle')).toHaveLength(1)
  })

  it('rename from the inline editor is re-emitted with the new name', () => {
    mount()
    wrapper.findComponent({ name: 'InlineEdit' }).vm.$emit('update:modelValue', 'New')
    expect(wrapper.emitted('rename')[0]).toEqual(['New'])
  })

  it('shows the group name and passes disabled to the editor', () => {
    mount({ disabled: true })
    expect(wrapper.text()).toContain('Ops')
    expect(wrapper.findComponent({ name: 'InlineEdit' }).props('disabled')).toBe(true)
  })

  it.each([
    ['private', true],
    ['public', false],
    [undefined, false],
  ])('share=%s shows lock hint: %s', (share, shown) => {
    mount({ group: { name: 'Ops', style: share ? { share } : undefined } })
    expect(wrapper.text().includes('private_group_hint')).toBe(shown)
  })

  describe('editable', () => {
    it('date picker gets the filters, hint text, and re-emits date-change', () => {
      mount()
      const picker = wrapper.findComponent({ name: 'FlotoTimeRangePicker' })
      expect(picker.props('modelValue')).toEqual({ a: 1 })
      expect(picker.text()).toContain('group_date_filter_hint|3|Ops')
      expect(byLabel('date_filter').attributes('title')).toBe('Today')
      picker.vm.$emit('change', { x: 1 })
      expect(wrapper.emitted('date-change')[0]).toEqual([{ x: 1 }])
    })

    it('add-widget button emits add-widget', async () => {
      mount()
      await byLabel('add_widget').trigger('click')
      expect(wrapper.emitted('add-widget')).toHaveLength(1)
    })

    it.each(['edit', 'clone', 'ungroup'])('%s menu item emits %s', async (action) => {
      mount()
      wrapper.findComponent({ name: 'MDropdown' }).vm.$emit('update:open', true)
      const labels = { edit: 'edit_group', clone: 'clone_group', ungroup: 'ungroup' }
      const item = wrapper.findAll('.mi').find((n) => n.text() === labels[action])
      await item.trigger('click')
      expect(wrapper.emitted(action)).toHaveLength(1)
    })

    it('confirming delete emits delete with the tile count in the message', () => {
      mount()
      const del = wrapper.findComponent({ name: 'FlotoDeleteBtn' })
      expect(del.props('message')).toBe('delete_group_confirm|3|undefined')
      del.vm.$emit('confirm')
      expect(wrapper.emitted('delete')).toHaveLength(1)
    })

    it('is draggable-cursor and arms on a press off the controls', async () => {
      mount()
      const header = wrapper.find('header')
      expect(header.classes()).toContain('cursor-grab')
      await header.trigger('mousedown')
      expect(header.attributes('draggable')).toBe('true')
      await header.trigger('dragend')
      expect(header.attributes('draggable')).toBe('false')
    })

    it('does not arm when the press lands on a button', async () => {
      mount()
      await byLabel('collapse').trigger('mousedown')
      expect(wrapper.find('header').attributes('draggable')).toBe('false')
    })

    it('dragstart is forwarded as drag-start', async () => {
      mount()
      await wrapper.find('header').trigger('dragstart')
      expect(wrapper.emitted('drag-start')).toHaveLength(1)
    })
  })

  describe('read-only', () => {
    it('replaces the picker with a disabled calendar and hides add/menu actions', () => {
      mount({ disabled: true })
      expect(wrapper.findComponent({ name: 'FlotoTimeRangePicker' }).exists()).toBe(false)
      expect(byLabel('date_filter').attributes('disabled')).toBeDefined()
      expect(byLabel('add_widget').exists()).toBe(false)
      expect(byLabel('group_actions').exists()).toBe(false)
    })

    it('cannot be dragged', async () => {
      mount({ disabled: true })
      const header = wrapper.find('header')
      expect(header.classes()).not.toContain('cursor-grab')
      await header.trigger('mousedown')
      expect(header.attributes('draggable')).toBe('false')
    })
  })

  it('collapsed header rounds its bottom corners too', () => {
    mount({ group: { name: 'Ops', collapsed: true } })
    expect(wrapper.find('header').classes()).toContain('after:rounded-b-lg')
  })
})
