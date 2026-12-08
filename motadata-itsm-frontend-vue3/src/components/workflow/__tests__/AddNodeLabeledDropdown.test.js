import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

import AddNodeLabeledDropdown from '../AddNodeLabeledDropdown.vue'

const { hide } = vi.hoisted(() => ({ hide: vi.fn() }))

// The global M* stubs render only the default slot, so MDropdown is overridden
// locally to render both named slots and to expose the hide() the source calls
// through its template ref.
const DropdownStub = {
  name: 'MDropdown',
  props: ['placement'],
  template: '<div class="stub-MDropdown"><slot name="trigger" /><slot name="menu" /></div>',
  setup(_, { expose }) {
    expose({ hide })
    return {}
  },
}
const MenuStub = { name: 'MMenu', template: '<ul class="stub-MMenu"><slot /></ul>' }
const MenuItemStub = {
  name: 'MMenuItem',
  template: '<li class="stub-MMenuItem"><slot /></li>',
}

const OPTIONS = [
  { key: 'a', label: 'Add action' },
  { key: 'b', label: 'Add condition' },
  { key: 'c', label: 'Add loop', disabled: true },
]

const factory = (props = {}) =>
  mount(AddNodeLabeledDropdown, {
    props: { options: OPTIONS, ...props },
    global: {
      stubs: { MDropdown: DropdownStub, MMenu: MenuStub, MMenuItem: MenuItemStub },
    },
  })

const items = (w) => w.findAll('.stub-MMenuItem')

describe('AddNodeLabeledDropdown', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('rendering', () => {
    it('mounts without error', () => {
      expect(factory().exists()).toBe(true)
    })

    it('is named AddNodeLabeledDropdown', () => {
      expect(AddNodeLabeledDropdown.name).toBe('AddNodeLabeledDropdown')
    })

    it('anchors the menu to the bottom right', () => {
      expect(factory().findComponent(DropdownStub).props('placement')).toBe('bottomRight')
    })

    it('renders the round add button as the trigger', () => {
      expect(factory().find('.add-node-btn').exists()).toBe(true)
    })

    it('renders one menu item per option', () => {
      expect(items(factory())).toHaveLength(3)
    })

    it('labels each item with its option label', () => {
      expect(items(factory()).map((i) => i.text())).toEqual([
        'Add action',
        'Add condition',
        'Add loop',
      ])
    })

    it('renders no items for an empty option list', () => {
      expect(items(factory({ options: [] }))).toHaveLength(0)
    })
  })

  describe('disabled options', () => {
    it('dims and blocks pointer events on a disabled option only', () => {
      const list = items(factory())
      expect(list[2].classes()).toContain('menu-item-disabled')
      expect(list[2].classes()).toContain('pointer-events-none')
      expect(list[0].classes()).not.toContain('menu-item-disabled')
    })

    it('emits nothing when a disabled option is clicked', async () => {
      const wrapper = factory()
      await items(wrapper)[2].trigger('click')
      expect(wrapper.emitted('select')).toBeUndefined()
    })

    it('does not close the dropdown when a disabled option is clicked', async () => {
      await items(factory())[2].trigger('click')
      expect(hide).not.toHaveBeenCalled()
    })
  })

  describe('selecting an option', () => {
    it('emits select with the whole option object', async () => {
      const wrapper = factory()
      await items(wrapper)[0].trigger('click')
      expect(wrapper.emitted('select')[0]).toEqual([{ key: 'a', label: 'Add action' }])
    })

    it('emits the option that was actually clicked', async () => {
      const wrapper = factory()
      await items(wrapper)[1].trigger('click')
      expect(wrapper.emitted('select')[0]).toEqual([{ key: 'b', label: 'Add condition' }])
    })

    it('closes the dropdown after selecting', async () => {
      await items(factory())[0].trigger('click')
      expect(hide).toHaveBeenCalledTimes(1)
    })

    it('emits once per click', async () => {
      const wrapper = factory()
      await items(wrapper)[0].trigger('click')
      expect(wrapper.emitted('select')).toHaveLength(1)
    })

    it('can be selected repeatedly', async () => {
      const wrapper = factory()
      await items(wrapper)[0].trigger('click')
      await items(wrapper)[1].trigger('click')
      expect(wrapper.emitted('select')).toHaveLength(2)
      expect(hide).toHaveBeenCalledTimes(2)
    })
  })

  describe('when the dropdown exposes no hide method', () => {
    it('still emits select without throwing', async () => {
      const NoHideStub = {
        ...DropdownStub,
        setup(_, { expose }) {
          expose({})
          return {}
        },
      }
      const wrapper = mount(AddNodeLabeledDropdown, {
        props: { options: OPTIONS },
        global: {
          stubs: { MDropdown: NoHideStub, MMenu: MenuStub, MMenuItem: MenuItemStub },
        },
      })
      await items(wrapper)[0].trigger('click')
      expect(wrapper.emitted('select')[0]).toEqual([{ key: 'a', label: 'Add action' }])
    })
  })
})
