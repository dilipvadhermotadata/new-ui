import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

import DropdownValueRow from '../dropdown-value-row.vue'

// The selection wrapper is chosen by name at runtime, so both candidates are
// registered locally with the props the row binds onto them.
const CheckboxStub = {
  name: 'MCheckbox',
  props: ['value', 'checked'],
  emits: ['change'],
  template: '<label class="stub-MCheckbox"><slot /></label>',
}
const MenuItemStub = {
  name: 'MMenuItem',
  props: ['value', 'checked'],
  emits: ['click'],
  template: '<li class="stub-MMenuItem"><slot /></li>',
}
// The global MTooltip stub renders only its default slot, which would hide the
// #trigger label entirely. Overridden so both halves are visible.
const TooltipStub = {
  name: 'MTooltip',
  template:
    '<span class="stub-MTooltip"><span class="tt-trigger"><slot name="trigger" /></span><span class="tt-body"><slot /></span></span>',
}

const factory = (props = {}) =>
  mount(DropdownValueRow, {
    props: {
      option: { key: 'a', text: 'Alpha' },
      selectionComponent: 'MCheckbox',
      event: 'change',
      ...props,
    },
    global: { stubs: { MCheckbox: CheckboxStub, MMenuItem: MenuItemStub, MTooltip: TooltipStub } },
  })

describe('DropdownValueRow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('rendering', () => {
    it('mounts without error', () => {
      expect(factory().exists()).toBe(true)
    })

    it('is named DropdownValueRow', () => {
      expect(DropdownValueRow.name).toBe('DropdownValueRow')
    })

    it('renders the selection component named by the prop', () => {
      expect(factory().findComponent(CheckboxStub).exists()).toBe(true)
      expect(factory().findComponent(MenuItemStub).exists()).toBe(false)
    })

    it('can render a different selection component', () => {
      const wrapper = factory({ selectionComponent: 'MMenuItem', event: 'click' })
      expect(wrapper.findComponent(MenuItemStub).exists()).toBe(true)
      expect(wrapper.findComponent(CheckboxStub).exists()).toBe(false)
    })

    it('passes the checked state down', () => {
      expect(factory({ checked: true }).findComponent(CheckboxStub).props('checked')).toBe(true)
    })

    it('defaults checked to false', () => {
      expect(factory().findComponent(CheckboxStub).props('checked')).toBe(false)
    })
  })

  describe('the value it carries', () => {
    it('prefers the option key', () => {
      expect(
        factory({ option: { key: 'k', id: 'i', value: 'v', text: 'x' } })
          .findComponent(CheckboxStub)
          .props('value')
      ).toBe('k')
    })

    it('falls back to the option id', () => {
      expect(
        factory({ option: { id: 'i', value: 'v', text: 'x' } })
          .findComponent(CheckboxStub)
          .props('value')
      ).toBe('i')
    })

    it('falls back to the option value last', () => {
      expect(
        factory({ option: { value: 'v', text: 'x' } })
          .findComponent(CheckboxStub)
          .props('value')
      ).toBe('v')
    })

    it('honours a key that is present but falsy, rather than skipping it', () => {
      expect(
        factory({ option: { key: 0, id: 'i', text: 'x' } })
          .findComponent(CheckboxStub)
          .props('value')
      ).toBe(0)
    })

    it('yields undefined when the option carries no identifier', () => {
      expect(
        factory({ option: { text: 'x' } })
          .findComponent(CheckboxStub)
          .props('value')
      ).toBeUndefined()
    })
  })

  describe('the label it shows', () => {
    it('prefers text', () => {
      expect(factory({ option: { key: 'a', text: 't', name: 'n', label: 'l' } }).text()).toContain(
        't'
      )
    })

    it('falls back to name', () => {
      expect(factory({ option: { key: 'a', name: 'n', label: 'l' } }).text()).toContain('n')
    })

    it('falls back to label last', () => {
      expect(factory({ option: { key: 'a', label: 'l' } }).text()).toContain('l')
    })

    it('shows the label inline and repeats it as the tooltip body', () => {
      const wrapper = factory({ option: { key: 'a', text: 'Alpha' } })
      expect(wrapper.find('.tt-trigger').text()).toBe('Alpha')
      expect(wrapper.find('.tt-body').text()).toBe('Alpha')
    })

    it('truncates the inline label rather than wrapping it', () => {
      const label = factory().find('.tt-trigger span')
      expect(label.classes()).toContain('text-ellipsis')
    })
  })

  describe('optional decorations', () => {
    it('renders a colour dot when the option has a colour', () => {
      const wrapper = factory({ option: { key: 'a', text: 'x', color: '#f00' } })
      expect(wrapper.findComponent({ name: 'FlotoDot' }).exists()).toBe(true)
    })

    it('renders no colour dot otherwise', () => {
      expect(factory().findComponent({ name: 'FlotoDot' }).exists()).toBe(false)
    })

    it('renders an avatar when the option has one', () => {
      const wrapper = factory({ option: { key: 'a', text: 'x', avatar: '/a.png' } })
      expect(wrapper.findComponent({ name: 'FlotoUserAvatar' }).exists()).toBe(true)
    })

    it('renders no avatar otherwise', () => {
      expect(factory().findComponent({ name: 'FlotoUserAvatar' }).exists()).toBe(false)
    })

    it('passes the avatar through for a normal avatar type', () => {
      const wrapper = factory({ option: { key: 'a', text: 'x', avatar: '/a.png' } })
      expect(wrapper.findComponent({ name: 'FlotoUserAvatar' }).attributes('avatar')).toBe('/a.png')
    })

    it('withholds the avatar when the type is an icon', () => {
      const wrapper = factory({
        option: { key: 'a', text: 'x', avatar: 'star', avatarType: 'icon' },
      })
      const avatar = wrapper.findComponent({ name: 'FlotoUserAvatar' })
      expect(avatar.exists()).toBe(true)
      expect(avatar.attributes('avatar')).toBeUndefined()
    })
  })

  describe('toggling', () => {
    it('emits toggle with the value on the configured event', async () => {
      const wrapper = factory()
      wrapper.findComponent(CheckboxStub).vm.$emit('change')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('toggle')[0]).toEqual(['a'])
    })

    it('binds to whichever event name is configured', async () => {
      const wrapper = factory({ selectionComponent: 'MMenuItem', event: 'click' })
      wrapper.findComponent(MenuItemStub).vm.$emit('click')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('toggle')[0]).toEqual(['a'])
    })

    it('does not fire on an event it was not configured for', async () => {
      const wrapper = factory({ event: 'change' })
      wrapper.findComponent(CheckboxStub).vm.$emit('some-other-event')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('toggle')).toBeUndefined()
    })

    it('emits the resolved value, not the whole option', async () => {
      const wrapper = factory({ option: { id: 9, text: 'Nine' } })
      wrapper.findComponent(CheckboxStub).vm.$emit('change')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('toggle')[0]).toEqual([9])
    })
  })
})
