import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isRtl: { value: false },
  }),
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'test-guid'),
}))

vi.mock('@utils/emitter', () => ({
  default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

vi.mock('mousetrap', () => ({
  default: {
    bind: vi.fn(),
    unbind: vi.fn(),
    reset: vi.fn(),
    prototype: { stopCallback: null },
  },
}))

vi.mock('lodash/findIndex', () => ({
  default: vi.fn(() => -1),
}))

import FlotoScrollableDropdown from '../_base-scrollable-dropdown.vue'
import Mousetrap from 'mousetrap'
import Bus from '@utils/emitter'

describe('FlotoScrollableDropdown', () => {
  const testOptions = [
    { key: 'opt1', text: 'Option 1', value: 'opt1' },
    { key: 'opt2', text: 'Option 2', value: 'opt2' },
    { key: 'opt3', text: 'Option 3', value: 'opt3' },
  ]

  const MPopoverStub = {
    name: 'MPopover',
    template:
      '<div class="stub-MPopover"><slot name="trigger" /><slot name="content" /></div>',
    props: [
      'placement',
      'disabled',
      'trigger',
      'overlayClassName',
      'open',
      'getPopupContainer',
      'transitionName',
    ],
    emits: ['openChange', 'hide', 'show'],
  }

  const MMenuStub = {
    name: 'MMenu',
    template: '<div class="stub-MMenu"><slot /></div>',
  }

  const MMenuItemStub = {
    name: 'MMenuItem',
    template: '<div class="stub-MMenuItem"><slot /></div>',
  }

  const mountComponent = (props = {}, slots = {}, provide = {}) => {
    return shallowMount(FlotoScrollableDropdown, {
      props: { ...props },
      slots: {
        trigger: '<button>Trigger</button>',
        ...slots,
      },
      global: {
        stubs: {
          MPopover: MPopoverStub,
          MMenu: MMenuStub,
          MMenuItem: MMenuItemStub,
        },
        provide: {
          searchBarContext: { pickerdata: [] },
          popupContext: { popupManagerData: [] },
          ...provide,
        },
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  // ─── Rendering ─────────────────────────────────────────
  describe('rendering', () => {
    it('renders without errors', () => {
      const wrapper = mountComponent()
      expect(wrapper.exists()).toBe(true)
    })

    it('renders MPopover component', () => {
      const wrapper = mountComponent()
      expect(wrapper.find('.stub-MPopover').exists()).toBe(true)
    })

    it('renders trigger slot content', () => {
      const wrapper = mountComponent()
      expect(wrapper.text()).toContain('Trigger')
    })

    it('renders menu items from options', () => {
      const wrapper = mountComponent({ options: testOptions })
      const menuItems = wrapper.findAll('.stub-MMenuItem')
      expect(menuItems).toHaveLength(3)
    })

    it('renders MMenu when options are provided', () => {
      const wrapper = mountComponent({ options: testOptions })
      expect(wrapper.find('.stub-MMenu').exists()).toBe(true)
    })

    it('does not render MMenu when options array is empty', () => {
      const wrapper = mountComponent({ options: [] })
      expect(wrapper.findComponent(MMenuStub).exists()).toBe(false)
    })

    it('shows FlotoNoData when no options and showNoData is true', () => {
      const wrapper = mountComponent({ options: [], showNoData: true })
      const noData = wrapper.findComponent({ name: 'FlotoNoData' })
      expect(noData.exists()).toBe(true)
    })

    it('does not show FlotoNoData when showNoData is false', () => {
      const wrapper = mountComponent({ options: [], showNoData: false })
      const noData = wrapper.findComponent({ name: 'FlotoNoData' })
      expect(noData.exists()).toBe(false)
    })

    it('renders before-menu slot', () => {
      const wrapper = mountComponent({}, { 'before-menu': '<div class="before">Before</div>' })
      expect(wrapper.find('.before').exists()).toBe(true)
    })

    it('renders after-menu slot', () => {
      const wrapper = mountComponent({}, { 'after-menu': '<div class="after">After</div>' })
      expect(wrapper.find('.after').exists()).toBe(true)
    })
  })

  // ─── Props ─────────────────────────────────────────────
  describe('props', () => {
    it('has correct default prop values', () => {
      const wrapper = mountComponent()
      expect(wrapper.props('multiple')).toBe(false)
      expect(wrapper.props('disabled')).toBe(false)
      expect(wrapper.props('avoidKeyboardNavigation')).toBe(false)
      expect(wrapper.props('showNoData')).toBe(true)
      expect(wrapper.props('options')).toEqual([])
      expect(wrapper.props('filteredOptions')).toBeUndefined()
      expect(wrapper.props('getPopupContainer')).toBeUndefined()
      expect(wrapper.props('overlayClassName')).toBe('picker-overlay')
      expect(wrapper.props('trigger')).toBe('click')
    })

    it('passes disabled prop to MPopover', () => {
      const wrapper = mountComponent({ disabled: true })
      const popover = wrapper.findComponent(MPopoverStub)
      expect(popover.props('disabled')).toBe(true)
    })

    it('passes overlayClassName to MPopover', () => {
      const wrapper = mountComponent({ overlayClassName: 'custom-overlay' })
      const popover = wrapper.findComponent(MPopoverStub)
      expect(popover.props('overlayClassName')).toBe('custom-overlay')
    })

    it('passes trigger prop to MPopover', () => {
      const wrapper = mountComponent({ trigger: 'hover' })
      const popover = wrapper.findComponent(MPopoverStub)
      expect(popover.props('trigger')).toBe('hover')
    })
  })

  // ─── Computed: popoverPlacement ────────────────────────
  describe('popoverPlacement', () => {
    it('returns bottomLeft when isRtl is false', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.popoverPlacment).toBe('bottomLeft')
    })
  })

  // ─── Computed: currentValue ────────────────────────────
  describe('currentValue', () => {
    it('reflects modelValue prop', () => {
      const wrapper = mountComponent({ modelValue: 'opt1' })
      expect(wrapper.vm.currentValue).toBe('opt1')
    })

    it('reflects modelValue prop when array (multiple)', () => {
      const wrapper = mountComponent({ modelValue: ['opt1', 'opt2'], multiple: true })
      expect(wrapper.vm.currentValue).toEqual(['opt1', 'opt2'])
    })

    it('is undefined when no modelValue', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.currentValue).toBeUndefined()
    })
  })

  // ─── Computed: optionsToDisplay ────────────────────────
  describe('optionsToDisplay', () => {
    it('returns all options when no modelValue', () => {
      const wrapper = mountComponent({ options: testOptions })
      expect(wrapper.vm.optionsToDisplay).toHaveLength(3)
    })

    it('filters out selected items in multiple mode', () => {
      const wrapper = mountComponent({
        options: testOptions,
        multiple: true,
        modelValue: ['opt1'],
      })
      expect(wrapper.vm.optionsToDisplay).toHaveLength(2)
      expect(wrapper.vm.optionsToDisplay.map((o) => o.key)).toEqual(['opt2', 'opt3'])
    })

    it('does not filter in single mode', () => {
      const wrapper = mountComponent({
        options: testOptions,
        modelValue: 'opt1',
      })
      expect(wrapper.vm.optionsToDisplay).toHaveLength(3)
    })

    it('uses filteredOptions when provided', () => {
      const filtered = [{ key: 'f1', text: 'Filtered 1' }]
      const wrapper = mountComponent({
        options: testOptions,
        filteredOptions: filtered,
      })
      expect(wrapper.vm.optionsToDisplay).toHaveLength(1)
      expect(wrapper.vm.optionsToDisplay[0].key).toBe('f1')
    })

    it('filters selected from filteredOptions in multiple mode', () => {
      const filtered = [
        { key: 'f1', text: 'Filtered 1' },
        { key: 'f2', text: 'Filtered 2' },
      ]
      const wrapper = mountComponent({
        options: testOptions,
        filteredOptions: filtered,
        multiple: true,
        modelValue: ['f1'],
      })
      expect(wrapper.vm.optionsToDisplay).toHaveLength(1)
      expect(wrapper.vm.optionsToDisplay[0].key).toBe('f2')
    })

    it('returns empty array when all selected in multiple mode', () => {
      const wrapper = mountComponent({
        options: testOptions,
        multiple: true,
        modelValue: ['opt1', 'opt2', 'opt3'],
      })
      expect(wrapper.vm.optionsToDisplay).toHaveLength(0)
    })
  })

  // ─── selectItem ────────────────────────────────────────
  describe('selectItem', () => {
    it('emits update:model-value with item key for single select', () => {
      const wrapper = mountComponent({ options: testOptions })
      wrapper.vm.selectItem(testOptions[1])
      expect(wrapper.emitted('update:model-value')).toBeTruthy()
      expect(wrapper.emitted('update:model-value')[0]).toEqual(['opt2'])
    })

    it('emits hide after single selection', () => {
      const wrapper = mountComponent({ options: testOptions })
      wrapper.vm.selectItem(testOptions[0])
      expect(wrapper.emitted('hide')).toBeTruthy()
    })

    it('adds item to array for multiple select when not present', () => {
      const wrapper = mountComponent({
        options: testOptions,
        multiple: true,
        modelValue: ['opt1'],
      })
      wrapper.vm.selectItem(testOptions[1])
      expect(wrapper.emitted('update:model-value')[0]).toEqual([['opt1', 'opt2']])
    })

    it('removes item from array for multiple select when already present', () => {
      const wrapper = mountComponent({
        options: testOptions,
        multiple: true,
        modelValue: ['opt1', 'opt2'],
      })
      wrapper.vm.selectItem(testOptions[0])
      expect(wrapper.emitted('update:model-value')[0]).toEqual([['opt2']])
    })

    it('creates new array when modelValue is undefined in multiple mode', () => {
      const wrapper = mountComponent({
        options: testOptions,
        multiple: true,
        modelValue: undefined,
      })
      wrapper.vm.selectItem(testOptions[0])
      expect(wrapper.emitted('update:model-value')[0]).toEqual([['opt1']])
    })

    it('does not emit hide after multiple selection', () => {
      const wrapper = mountComponent({
        options: testOptions,
        multiple: true,
        modelValue: [],
      })
      wrapper.vm.selectItem(testOptions[0])
      expect(wrapper.emitted('hide')).toBeFalsy()
    })
  })

  // ─── toggleDropdown ────────────────────────────────────
  describe('toggleDropdown', () => {
    it('opens dropdown when closed', () => {
      const wrapper = mountComponent()
      expect(wrapper.vm.isDropdownOpen).toBe(false)
      wrapper.vm.toggle()
      expect(wrapper.vm.isDropdownOpen).toBe(true)
    })

    it('closes dropdown when open', () => {
      const wrapper = mountComponent()
      wrapper.vm.toggle()
      expect(wrapper.vm.isDropdownOpen).toBe(true)
      wrapper.vm.toggle()
      expect(wrapper.vm.isDropdownOpen).toBe(false)
    })
  })

  // ─── handleOpenChange ──────────────────────────────────
  describe('handleOpenChange', () => {
    it('sets isDropdownOpen to true when open', () => {
      const wrapper = mountComponent({ options: testOptions })
      wrapper.vm.handleOpenChange(true)
      expect(wrapper.vm.isDropdownOpen).toBe(true)
    })

    it('emits show when opening', () => {
      const wrapper = mountComponent({ options: testOptions })
      wrapper.vm.handleOpenChange(true)
      expect(wrapper.emitted('show')).toBeTruthy()
    })

    it('calls handleHide when closing', () => {
      const wrapper = mountComponent({ options: testOptions })
      wrapper.vm.handleOpenChange(false)
      expect(wrapper.vm.isDropdownOpen).toBe(false)
      expect(wrapper.emitted('hide')).toBeTruthy()
    })

    it('does not bind keyboard events when avoidKeyboardNavigation is true', () => {
      const wrapper = mountComponent({
        options: testOptions,
        avoidKeyboardNavigation: true,
      })
      Mousetrap.unbind.mockClear()
      wrapper.vm.handleOpenChange(true)
      expect(Mousetrap.unbind).not.toHaveBeenCalled()
    })
  })

  // ─── handleHide ────────────────────────────────────────
  describe('handleHide', () => {
    it('emits hide event', () => {
      const wrapper = mountComponent()
      wrapper.vm.handleHide()
      expect(wrapper.emitted('hide')).toBeTruthy()
    })

    it('sets isDropdownOpen to false', () => {
      const wrapper = mountComponent()
      wrapper.vm.isDropdownOpen = true
      wrapper.vm.handleHide()
      expect(wrapper.vm.isDropdownOpen).toBe(false)
    })

    it('calls unbindEvents (rebinds Mousetrap)', () => {
      const wrapper = mountComponent()
      Mousetrap.bind.mockClear()
      wrapper.vm.handleHide()
      expect(Mousetrap.bind).toHaveBeenCalledWith(
        ['up', 'down', 'enter'],
        expect.any(Function)
      )
    })

    it('passes event argument in hide emit', () => {
      const wrapper = mountComponent()
      const fakeEvent = { type: 'click' }
      wrapper.vm.handleHide(fakeEvent)
      expect(wrapper.emitted('hide')[0]).toEqual([fakeEvent])
    })
  })

  // ─── handleShow ────────────────────────────────────────
  describe('handleShow', () => {
    it('emits show event', () => {
      const wrapper = mountComponent({ options: testOptions })
      wrapper.vm.handleShow()
      expect(wrapper.emitted('show')).toBeTruthy()
    })

    it('sets isDropdownOpen to true', () => {
      const wrapper = mountComponent({ options: testOptions })
      wrapper.vm.handleShow()
      expect(wrapper.vm.isDropdownOpen).toBe(true)
    })

    it('returns early when disabled', () => {
      const wrapper = mountComponent({ disabled: true, options: testOptions })
      Mousetrap.unbind.mockClear()
      wrapper.vm.handleShow()
      // disabled guard returns early: no bindEvents, no isDropdownOpen=true, no show emit
      expect(Mousetrap.unbind).not.toHaveBeenCalled()
      expect(wrapper.vm.isDropdownOpen).toBe(false)
      expect(wrapper.emitted('show')).toBeFalsy()
    })

    it('unbinds mousetrap keys during show (bindEvents)', () => {
      const wrapper = mountComponent({ options: testOptions })
      Mousetrap.unbind.mockClear()
      wrapper.vm.handleShow()
      expect(Mousetrap.unbind).toHaveBeenCalledWith(['up', 'down', 'enter'])
    })

    it('passes event argument in show emit', () => {
      const wrapper = mountComponent({ options: testOptions })
      const fakeEvent = { type: 'click' }
      wrapper.vm.handleShow(fakeEvent)
      expect(wrapper.emitted('show')[0]).toEqual([fakeEvent])
    })
  })

  // ─── resetCurrentIndex ─────────────────────────────────
  describe('resetCurrentIndex', () => {
    it('emits active-item-index-change', () => {
      const wrapper = mountComponent({ options: testOptions })
      wrapper.vm.resetCurrentIndex()
      expect(wrapper.emitted('active-item-index-change')).toBeTruthy()
    })

    it('does nothing when avoidKeyboardNavigation is true', () => {
      const wrapper = mountComponent({
        options: testOptions,
        avoidKeyboardNavigation: true,
      })
      wrapper.vm.resetCurrentIndex()
      expect(wrapper.emitted('active-item-index-change')).toBeFalsy()
    })

    it('sets currentIndex to 0 when FindIndex returns -1', () => {
      const wrapper = mountComponent({ options: testOptions })
      wrapper.vm.resetCurrentIndex()
      expect(wrapper.vm.currentIndex).toBe(0)
      expect(wrapper.emitted('active-item-index-change')[0]).toEqual([0])
    })
  })

  // ─── Keyboard handlers ────────────────────────────────
  describe('keyboard navigation', () => {
    const createKeyEvent = () => ({
      key: 'ArrowDown',
      stopImmediatePropagation: vi.fn(),
      preventDefault: vi.fn(),
      stopPropagation: vi.fn(),
    })

    it('upHandler decrements currentIndex with wrapping', async () => {
      const wrapper = mountComponent({ options: testOptions })
      wrapper.vm.currentIndex = 0
      const event = createKeyEvent()
      event.key = 'ArrowUp'
      wrapper.vm.upHandler(event)
      await vi.runAllTimersAsync()
      // wraps around: (0 + 3 - 1) % 3 = 2
      expect(wrapper.vm.currentIndex).toBe(2)
    })

    it('upHandler emits active-item-index-change', async () => {
      const wrapper = mountComponent({ options: testOptions })
      wrapper.vm.currentIndex = 1
      const event = createKeyEvent()
      wrapper.vm.upHandler(event)
      await vi.runAllTimersAsync()
      expect(wrapper.emitted('active-item-index-change')).toBeTruthy()
    })

    it('upHandler stops event propagation', () => {
      const wrapper = mountComponent({ options: testOptions })
      const event = createKeyEvent()
      wrapper.vm.upHandler(event)
      expect(event.stopImmediatePropagation).toHaveBeenCalled()
      expect(event.preventDefault).toHaveBeenCalled()
      expect(event.stopPropagation).toHaveBeenCalled()
    })

    it('downHandler increments currentIndex with wrapping', async () => {
      const wrapper = mountComponent({ options: testOptions })
      wrapper.vm.currentIndex = 2
      const event = createKeyEvent()
      wrapper.vm.downHandler(event)
      await vi.runAllTimersAsync()
      // wraps around: (2 + 1) % 3 = 0
      expect(wrapper.vm.currentIndex).toBe(0)
    })

    it('downHandler emits active-item-index-change', async () => {
      const wrapper = mountComponent({ options: testOptions })
      wrapper.vm.currentIndex = 0
      const event = createKeyEvent()
      wrapper.vm.downHandler(event)
      await vi.runAllTimersAsync()
      expect(wrapper.emitted('active-item-index-change')).toBeTruthy()
    })

    it('downHandler stops event propagation', () => {
      const wrapper = mountComponent({ options: testOptions })
      const event = createKeyEvent()
      wrapper.vm.downHandler(event)
      expect(event.stopImmediatePropagation).toHaveBeenCalled()
      expect(event.preventDefault).toHaveBeenCalled()
      expect(event.stopPropagation).toHaveBeenCalled()
    })

    it('enterHandler selects the current indexed option', async () => {
      const wrapper = mountComponent({ options: testOptions })
      wrapper.vm.currentIndex = 1
      const event = createKeyEvent()
      wrapper.vm.enterHandler(event)
      await vi.runAllTimersAsync()
      expect(wrapper.emitted('update:model-value')).toBeTruthy()
      expect(wrapper.emitted('update:model-value')[0]).toEqual(['opt2'])
    })

    it('enterHandler does nothing when no options', async () => {
      const wrapper = mountComponent({ options: [] })
      const event = createKeyEvent()
      wrapper.vm.enterHandler(event)
      await vi.runAllTimersAsync()
      expect(wrapper.emitted('update:model-value')).toBeFalsy()
    })

    it('enterHandler stops event propagation', () => {
      const wrapper = mountComponent({ options: testOptions })
      const event = createKeyEvent()
      wrapper.vm.enterHandler(event)
      expect(event.stopImmediatePropagation).toHaveBeenCalled()
      expect(event.preventDefault).toHaveBeenCalled()
      expect(event.stopPropagation).toHaveBeenCalled()
    })
  })

  // ─── bindEvents / unbindEvents ─────────────────────────
  describe('bindEvents and unbindEvents', () => {
    it('bindEvents unbinds mousetrap keys', () => {
      const wrapper = mountComponent({ options: testOptions })
      Mousetrap.unbind.mockClear()
      wrapper.vm.bindEvents()
      expect(Mousetrap.unbind).toHaveBeenCalledWith(['up', 'down', 'enter'])
    })

    it('bindEvents does nothing when avoidKeyboardNavigation', () => {
      const wrapper = mountComponent({
        options: testOptions,
        avoidKeyboardNavigation: true,
      })
      Mousetrap.unbind.mockClear()
      wrapper.vm.bindEvents()
      expect(Mousetrap.unbind).not.toHaveBeenCalled()
    })

    it('unbindEvents rebinds mousetrap keys', () => {
      const wrapper = mountComponent({ options: testOptions })
      Mousetrap.bind.mockClear()
      wrapper.vm.unbindEvents()
      expect(Mousetrap.bind).toHaveBeenCalledWith(
        ['up', 'down', 'enter'],
        expect.any(Function)
      )
    })

    it('unbindEvents does nothing when avoidKeyboardNavigation', () => {
      const wrapper = mountComponent({
        options: testOptions,
        avoidKeyboardNavigation: true,
      })
      Mousetrap.bind.mockClear()
      wrapper.vm.unbindEvents()
      expect(Mousetrap.bind).not.toHaveBeenCalled()
    })

    it('unbindEvents callback emits Bus events correctly', () => {
      const wrapper = mountComponent({ options: testOptions })
      Mousetrap.bind.mockClear()
      Bus.emit.mockClear()
      wrapper.vm.unbindEvents()

      const boundCallback = Mousetrap.bind.mock.calls[0][1]
      boundCallback({ key: 'ArrowUp' }, 'up')
      expect(Bus.emit).toHaveBeenCalledWith(
        'move_up',
        expect.objectContaining({ key: 'ArrowUp' }),
        'up',
        'move_up'
      )

      Bus.emit.mockClear()
      boundCallback({ key: 'ArrowDown' }, 'down')
      expect(Bus.emit).toHaveBeenCalledWith(
        'move_down',
        expect.objectContaining({ key: 'ArrowDown' }),
        'down',
        'move_down'
      )

      Bus.emit.mockClear()
      boundCallback({ key: 'Enter' }, 'enter')
      expect(Bus.emit).toHaveBeenCalledWith(
        'enter',
        expect.objectContaining({ key: 'Enter' }),
        'enter',
        'enter'
      )
    })
  })

  // ─── Exposed methods ──────────────────────────────────
  describe('exposed methods', () => {
    it('exposes show method', () => {
      const wrapper = mountComponent({ options: testOptions })
      expect(typeof wrapper.vm.show).toBe('function')
    })

    it('exposes hide method', () => {
      const wrapper = mountComponent()
      expect(typeof wrapper.vm.hide).toBe('function')
    })

    it('exposes toggle method', () => {
      const wrapper = mountComponent()
      expect(typeof wrapper.vm.toggle).toBe('function')
    })

    it('show() triggers handleShow behavior', () => {
      const wrapper = mountComponent({ options: testOptions })
      wrapper.vm.show()
      expect(wrapper.emitted('show')).toBeTruthy()
      expect(wrapper.vm.isDropdownOpen).toBe(true)
    })

    it('hide() triggers handleHide behavior', () => {
      const wrapper = mountComponent()
      wrapper.vm.isDropdownOpen = true
      wrapper.vm.hide()
      expect(wrapper.emitted('hide')).toBeTruthy()
      expect(wrapper.vm.isDropdownOpen).toBe(false)
    })

    it('toggle() toggles the dropdown state', () => {
      const wrapper = mountComponent()
      wrapper.vm.toggle()
      expect(wrapper.vm.isDropdownOpen).toBe(true)
      wrapper.vm.toggle()
      expect(wrapper.vm.isDropdownOpen).toBe(false)
    })
  })

  // ─── Menu item classes ─────────────────────────────────
  describe('menu item classes', () => {
    it('applies value-active-item class for matching single value', () => {
      const wrapper = mountComponent({
        options: testOptions,
        modelValue: 'opt1',
      })
      const menuItems = wrapper.findAll('.stub-MMenuItem')
      const firstItem = menuItems[0]
      expect(firstItem.classes()).toContain('value-active-item')
    })

    it('does not apply value-active-item for non-matching single value', () => {
      const wrapper = mountComponent({
        options: testOptions,
        modelValue: 'opt1',
      })
      const menuItems = wrapper.findAll('.stub-MMenuItem')
      const secondItem = menuItems[1]
      expect(secondItem.classes()).not.toContain('value-active-item')
    })

    it('applies scroll-dropdown-menu-item class to all items', () => {
      const wrapper = mountComponent({ options: testOptions })
      const menuItems = wrapper.findAll('.stub-MMenuItem')
      menuItems.forEach((item) => {
        expect(item.classes()).toContain('scroll-dropdown-menu-item')
      })
    })
  })

  // ─── Options watcher ───────────────────────────────────
  describe('options watcher', () => {
    it('dispatches resize event when options change', async () => {
      const dispatchSpy = vi.spyOn(window, 'dispatchEvent')
      const wrapper = mountComponent({ options: testOptions })
      const newOptions = [{ key: 'new1', text: 'New Option' }]
      await wrapper.setProps({ options: newOptions })
      expect(dispatchSpy).toHaveBeenCalledWith(expect.any(Event))
      dispatchSpy.mockRestore()
    })
  })

  // ─── Menu item display text ────────────────────────────
  describe('menu item display text', () => {
    it('displays item text property', () => {
      const wrapper = mountComponent({
        options: [{ key: 'a', text: 'Alpha' }],
      })
      expect(wrapper.text()).toContain('Alpha')
    })

    it('displays item label property when text is missing', () => {
      const wrapper = mountComponent({
        options: [{ key: 'a', label: 'Beta Label' }],
      })
      expect(wrapper.text()).toContain('Beta Label')
    })

    it('displays item name property when text and label are missing', () => {
      const wrapper = mountComponent({
        options: [{ key: 'a', name: 'Gamma Name' }],
      })
      expect(wrapper.text()).toContain('Gamma Name')
    })
  })

  // ─── Click on menu item ────────────────────────────────
  describe('click on menu item text', () => {
    it('calls selectItem when text element is clicked', async () => {
      const wrapper = mountComponent({ options: testOptions })
      const textEl = wrapper.find('.text-ellipsis')
      await textEl.trigger('click')
      expect(wrapper.emitted('update:model-value')).toBeTruthy()
      expect(wrapper.emitted('update:model-value')[0]).toEqual(['opt1'])
    })
  })
})
