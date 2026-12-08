import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// Use fake timers to prevent setTimeout callbacks from firing after environment teardown
beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

vi.mock('../../data/recursive', () => ({
  flattenRecursive: vi.fn((opts) => {
    const result = []
    const flatten = (items) => {
      items.forEach((item) => {
        result.push(item)
        if (item.children) flatten(item.children)
      })
    }
    flatten(opts || [])
    return result
  }),
  findValueObject: vi.fn((options, value) => {
    const flat = []
    const flatten = (items) => {
      items.forEach((item) => {
        flat.push(item)
        if (item.children) flatten(item.children)
      })
    }
    flatten(options || [])
    return flat.find((o) => o.id === value)
  }),
  searchRecursive: vi.fn((term, opts) => opts),
  collapseAll: vi.fn((opts) => opts),
  expandeSelected: vi.fn((val, opts) => opts),
  findValuePathWithItems: vi.fn(() => []),
}))

vi.mock('../../utils/id', () => ({
  generateId: vi.fn(() => 'test-guid'),
}))

vi.mock('../../utils/emitter', () => ({
  default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

vi.mock('../DropdownTrigger.vue', () => ({
  default: {
    name: 'DropdownTrigger',
    template: '<div class="dropdown-trigger"><slot /></div>',
    props: [
      'toggle',
      'selectedItem',
      'disabled',
      'allowClear',
      'focusEventBrodcast',
      'isOpen',
      'textOnly',
      'asInput',
      'size',
      'inputClasses',
      'placeholder',
    ],
  },
}))

vi.mock('./multiple-trigger.vue', () => ({
  default: {
    name: 'MultipleTrigger',
    template: '<div class="multiple-trigger"><slot /></div>',
    props: [
      'toggle',
      'selectedItems',
      'disabled',
      'allowClear',
      'focusEventBrodcast',
      'isOpen',
      'asInput',
      'placeholder',
      'options',
    ],
  },
}))

vi.mock('../_base-dot.vue', () => ({
  default: { name: 'BaseDot', template: '<div />' },
}))

vi.mock('./TreeList.vue', () => ({
  default: { name: 'TreeList', template: '<div />' },
}))

vi.mock('./InfiniteTreeElementPlus.vue', () => ({
  default: {
    name: 'InfiniteTreeElementPlus',
    template: '<div />',
    methods: {
      focus() {},
      moveFocus() {},
      toggleFocusedItem() {},
      selectFocusedItem() {},
      getFilteredItems() {
        return []
      },
    },
  },
}))

vi.mock('../_base-scroll-view.vue', () => ({
  default: { name: 'BaseScrollView', template: '<div><slot /></div>' },
}))

vi.mock('@/state/auth', () => ({
  useAuthComputed: vi.fn(() => ({
    isRtl: { value: false },
  })),
}))

import BaseTreePicker from '../_base-tree-picker.vue'

describe('FlotoTreePicker', () => {
  let wrapper

  const sampleOptions = [
    { id: 1, name: 'Parent 1', children: [{ id: 11, name: 'Child 1.1', children: [] }] },
    { id: 2, name: 'Parent 2', children: [] },
  ]

  const factory = (props = {}) => {
    return shallowMount(BaseTreePicker, {
      props: {
        ...props,
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  // ── Rendering ──
  describe('rendering', () => {
    it('renders without errors', () => {
      wrapper = factory()
      expect(wrapper.exists()).toBe(true)
    })

    it('has component name FlotoTreePicker', () => {
      wrapper = factory()
      expect(wrapper.vm.$options.name).toBe('FlotoTreePicker')
    })
  })

  // ── Props defaults ──
  describe('props defaults', () => {
    it('multiple defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('multiple')).toBe(false)
    })

    it('disabled defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('disabled')).toBe(false)
    })

    it('placeholder defaults to Select', () => {
      wrapper = factory()
      expect(wrapper.props('placeholder')).toBe('Select')
    })

    it('allowClear defaults to true', () => {
      wrapper = factory()
      expect(wrapper.props('allowClear')).toBe(true)
    })

    it('searchable defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('searchable')).toBe(false)
    })

    it('options defaults to empty array', () => {
      wrapper = factory()
      expect(wrapper.props('options')).toEqual([])
    })

    it('unassignedValue defaults to 0', () => {
      wrapper = factory()
      expect(wrapper.props('unassignedValue')).toBe(0)
    })

    it('showNoData defaults to true', () => {
      wrapper = factory()
      expect(wrapper.props('showNoData')).toBe(true)
    })

    it('isLargDataSet defaults to true', () => {
      wrapper = factory()
      expect(wrapper.props('isLargDataSet')).toBe(true)
    })

    it('levelMargin defaults to 20', () => {
      wrapper = factory()
      expect(wrapper.props('levelMargin')).toBe(20)
    })

    it('onlyLeafNodeSelectable defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('onlyLeafNodeSelectable')).toBe(false)
    })

    it('fullPath defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('fullPath')).toBe(false)
    })

    it('hiddenOptionsKeys defaults to empty array', () => {
      wrapper = factory()
      expect(wrapper.props('hiddenOptionsKeys')).toEqual([])
    })

    it('visibleOptionsKeys defaults to empty array', () => {
      wrapper = factory()
      expect(wrapper.props('visibleOptionsKeys')).toEqual([])
    })

    it('focusEventBrodcast defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('focusEventBrodcast')).toBe(false)
    })

    it('validateArchivedValue defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('validateArchivedValue')).toBe(false)
    })

    it('maxVisibleTags defaults to 1', () => {
      wrapper = factory()
      expect(wrapper.props('maxVisibleTags')).toBe(1)
    })

    it('textOnly defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('textOnly')).toBe(false)
    })

    it('asInput defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('asInput')).toBe(false)
    })
  })

  // ── popoverPlacment ──
  describe('popoverPlacment', () => {
    it('returns bottomLeft when not RTL', () => {
      wrapper = factory()
      expect(wrapper.vm.popoverPlacment).toBe('bottomLeft')
    })
  })

  // ── isDropdownOpen ──
  describe('isDropdownOpen', () => {
    it('starts as false', () => {
      wrapper = factory()
      expect(wrapper.vm.isDropdownOpen).toBe(false)
    })
  })

  // ── hasBeenOpened ──
  describe('hasBeenOpened', () => {
    it('starts as false', () => {
      wrapper = factory()
      expect(wrapper.vm.hasBeenOpened).toBe(false)
    })
  })

  // ── lazyOptions ──
  describe('lazyOptions', () => {
    it('returns empty array when not opened', () => {
      wrapper = factory({ options: sampleOptions })
      expect(wrapper.vm.lazyOptions).toEqual([])
    })

    it('returns options after hasBeenOpened is true', () => {
      wrapper = factory({ options: sampleOptions })
      wrapper.vm.hasBeenOpened = true
      expect(wrapper.vm.lazyOptions).toEqual(sampleOptions)
    })
  })

  // ── modelValue computed ──
  describe('modelValue computed', () => {
    it('prefers modelValue prop over value prop', () => {
      wrapper = factory({ modelValue: 1, value: 2 })
      expect(wrapper.vm.modelValue).toBe(1)
    })

    it('falls back to value when modelValue is undefined', () => {
      wrapper = factory({ value: 2 })
      expect(wrapper.vm.modelValue).toBe(2)
    })
  })

  // ── selectedItem ──
  describe('selectedItem', () => {
    it('returns undefined when no value', () => {
      wrapper = factory({ options: sampleOptions })
      expect(wrapper.vm.selectedItem).toBeUndefined()
    })

    it('finds item from options for single selection', () => {
      wrapper = factory({ options: sampleOptions, modelValue: 1 })
      expect(wrapper.vm.selectedItem).toEqual(sampleOptions[0])
    })

    it('returns array for multiple selection', () => {
      wrapper = factory({ options: sampleOptions, modelValue: [1, 2], multiple: true })
      expect(wrapper.vm.selectedItem).toHaveLength(2)
    })

    it('returns empty array for multiple with no value', () => {
      wrapper = factory({ options: sampleOptions, multiple: true })
      expect(wrapper.vm.selectedItem).toEqual([])
    })
  })

  // ── handleShow ──
  describe('handleShow', () => {
    it('sets isDropdownOpen to true', () => {
      wrapper = factory()
      wrapper.vm.handleShow()
      expect(wrapper.vm.isDropdownOpen).toBe(true)
    })

    it('sets hasBeenOpened to true', () => {
      wrapper = factory()
      wrapper.vm.handleShow()
      expect(wrapper.vm.hasBeenOpened).toBe(true)
    })

    it('emits show event', () => {
      wrapper = factory()
      wrapper.vm.handleShow()
      expect(wrapper.emitted('show')).toBeTruthy()
    })

    it('does nothing when disabled', () => {
      wrapper = factory({ disabled: true })
      wrapper.vm.handleShow()
      expect(wrapper.vm.isDropdownOpen).toBe(false)
    })
  })

  // ── handleHide ──
  describe('handleHide', () => {
    it('sets isDropdownOpen to false', () => {
      wrapper = factory()
      wrapper.vm.isDropdownOpen = true
      wrapper.vm.handleHide()
      expect(wrapper.vm.isDropdownOpen).toBe(false)
    })

    it('emits hide event', () => {
      wrapper = factory()
      wrapper.vm.handleHide()
      expect(wrapper.emitted('hide')).toBeTruthy()
    })
  })

  // ── toggleDropdown ──
  describe('toggleDropdown', () => {
    it('opens when closed', () => {
      wrapper = factory()
      wrapper.vm.toggleDropdown()
      expect(wrapper.vm.isDropdownOpen).toBe(true)
    })

    it('closes when open', () => {
      wrapper = factory()
      wrapper.vm.isDropdownOpen = true
      wrapper.vm.toggleDropdown()
      expect(wrapper.vm.isDropdownOpen).toBe(false)
    })
  })

  // ── handleVisibilityChange ──
  describe('handleVisibilityChange', () => {
    it('shows when open=true and currently closed', () => {
      wrapper = factory()
      wrapper.vm.handleVisibilityChange(true)
      expect(wrapper.vm.isDropdownOpen).toBe(true)
    })

    it('hides when open=false and currently open', () => {
      wrapper = factory()
      wrapper.vm.isDropdownOpen = true
      wrapper.vm.handleVisibilityChange(false)
      expect(wrapper.vm.isDropdownOpen).toBe(false)
    })
  })

  // ── handleChange ──
  describe('handleChange', () => {
    it('emits update:modelValue for single selection', () => {
      wrapper = factory({ options: sampleOptions })
      wrapper.vm.handleChange(1)
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([1])
    })

    it('emits blur for single selection', () => {
      wrapper = factory({ options: sampleOptions })
      wrapper.vm.handleChange(1)
      expect(wrapper.emitted('blur')).toBeTruthy()
    })

    it('hides dropdown for single selection', () => {
      wrapper = factory({ options: sampleOptions })
      wrapper.vm.isDropdownOpen = true
      wrapper.vm.handleChange(1)
      expect(wrapper.vm.isDropdownOpen).toBe(false)
    })

    it('emits update:modelValue for multiple selection', () => {
      wrapper = factory({ options: sampleOptions, multiple: true })
      wrapper.vm.handleChange([1, 2])
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([[1, 2]])
    })

    it('does not hide dropdown for multiple selection', () => {
      wrapper = factory({ options: sampleOptions, multiple: true })
      wrapper.vm.isDropdownOpen = true
      wrapper.vm.handleChange([1, 2])
      expect(wrapper.vm.isDropdownOpen).toBe(true)
    })
  })

  // ── handleEscape ──
  describe('handleEscape', () => {
    it('calls handleHide', () => {
      wrapper = factory()
      wrapper.vm.isDropdownOpen = true
      wrapper.vm.handleEscape()
      expect(wrapper.vm.isDropdownOpen).toBe(false)
    })
  })

  // ── isSelected ──
  describe('isSelected', () => {
    it('returns false for null option', () => {
      wrapper = factory({ modelValue: 1 })
      expect(wrapper.vm.isSelected(null)).toBe(false)
    })

    it('returns false when no value', () => {
      wrapper = factory()
      expect(wrapper.vm.isSelected({ id: 1 })).toBe(false)
    })

    it('returns true when value matches option id', () => {
      wrapper = factory({ modelValue: 1 })
      expect(wrapper.vm.isSelected({ id: 1 })).toBe(true)
    })

    it('returns false when value does not match', () => {
      wrapper = factory({ modelValue: 2 })
      expect(wrapper.vm.isSelected({ id: 1 })).toBe(false)
    })

    it('handles array value for multiple', () => {
      wrapper = factory({ modelValue: [1, 2] })
      expect(wrapper.vm.isSelected({ id: 1 })).toBe(true)
    })
  })

  // ── isDisabled ──
  describe('isDisabled', () => {
    it('returns false for null option', () => {
      wrapper = factory()
      expect(wrapper.vm.isDisabled(null)).toBe(false)
    })

    it('returns true when item has children and onlyLeafNodeSelectable', () => {
      wrapper = factory({ onlyLeafNodeSelectable: true })
      expect(wrapper.vm.isDisabled({ id: 1, children: [{ id: 2 }] })).toBe(true)
    })

    it('returns falsy when item has no children', () => {
      wrapper = factory({ onlyLeafNodeSelectable: true })
      expect(wrapper.vm.isDisabled({ id: 1, children: [] })).toBeFalsy()
    })

    it('returns false when onlyLeafNodeSelectable is false', () => {
      wrapper = factory()
      expect(wrapper.vm.isDisabled({ id: 1, children: [{ id: 2 }] })).toBe(false)
    })
  })

  // ── displayFullPath ──
  describe('displayFullPath', () => {
    it('returns null when fullPath is false', () => {
      wrapper = factory({ modelValue: 1 })
      expect(wrapper.vm.displayFullPath).toBeNull()
    })

    it('returns null when no modelValue', () => {
      wrapper = factory({ fullPath: true })
      expect(wrapper.vm.displayFullPath).toBeNull()
    })
  })

  // ── changeHandler ──
  describe('changeHandler', () => {
    it('emits blur for null item', () => {
      wrapper = factory()
      wrapper.vm.changeHandler(null)
      expect(wrapper.emitted('blur')).toBeTruthy()
    })

    it('handles array in single mode using first item', () => {
      wrapper = factory({ options: sampleOptions })
      wrapper.vm.changeHandler([{ id: 11 }])
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([11])
      expect(wrapper.emitted('blur')).toBeTruthy()
    })

    it('returns early when array is empty in single mode', () => {
      wrapper = factory({ options: sampleOptions })
      wrapper.vm.changeHandler([])
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    })

    it('handles array in multiple mode by mapping ids', () => {
      wrapper = factory({ options: sampleOptions, multiple: true })
      wrapper.vm.changeHandler([{ id: 1 }, { id: 2 }])
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([[1, 2]])
    })

    it('appends single id to multiple mode values', () => {
      wrapper = factory({ options: sampleOptions, multiple: true, modelValue: [2] })
      wrapper.vm.changeHandler({ id: 1, children: [] })
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([[2, 1]])
    })

    it('uses unassignedValue when id falsy in single mode', () => {
      wrapper = factory({ options: sampleOptions, unassignedValue: 999 })
      wrapper.vm.changeHandler({ id: 0, children: [] })
      expect(wrapper.emitted('update:modelValue')[0]).toEqual([999])
    })

    it('skips when item disabled', () => {
      wrapper = factory({ options: sampleOptions, onlyLeafNodeSelectable: true })
      wrapper.vm.changeHandler({ id: 1, children: [{ id: 11 }] })
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    })

    it('skips when item already selected (single)', () => {
      wrapper = factory({ options: sampleOptions, modelValue: 1 })
      wrapper.vm.changeHandler({ id: 1, children: [] })
      expect(wrapper.emitted('update:modelValue')).toBeFalsy()
    })
  })

  // ── handleExpandedKeysUpdate ──
  describe('handleExpandedKeysUpdate', () => {
    it('updates expandedKeys', () => {
      wrapper = factory()
      wrapper.vm.handleExpandedKeysUpdate([1, 2])
      expect(wrapper.vm.expandedKeys).toEqual([1, 2])
    })
  })

  // ── handleToggle ──
  describe('handleToggle', () => {
    it('opens when closed', () => {
      wrapper = factory()
      wrapper.vm.handleToggle()
      expect(wrapper.vm.isDropdownOpen).toBe(true)
    })

    it('closes when open', () => {
      wrapper = factory()
      wrapper.vm.isDropdownOpen = true
      wrapper.vm.handleToggle()
      expect(wrapper.vm.isDropdownOpen).toBe(false)
    })
  })

  // ── handleSearchKeyDown ──
  describe('handleSearchKeyDown', () => {
    it('handles Escape with empty search term hides dropdown', () => {
      wrapper = factory()
      wrapper.vm.isDropdownOpen = true
      const event = { key: 'Escape', preventDefault: vi.fn(), stopPropagation: vi.fn() }
      wrapper.vm.handleSearchKeyDown(event)
      expect(wrapper.vm.isDropdownOpen).toBe(false)
    })

    it('Escape clears search term first', () => {
      wrapper = factory()
      wrapper.vm.searchTerm = 'foo'
      const event = { key: 'Escape', preventDefault: vi.fn(), stopPropagation: vi.fn() }
      wrapper.vm.handleSearchKeyDown(event)
      expect(wrapper.vm.searchTerm).toBe('')
      expect(event.preventDefault).toHaveBeenCalled()
    })

    it('Enter delegates to infiniteTreeRef.selectFocusedItem when available', () => {
      wrapper = factory()
      const selectFocusedItem = vi.fn()
      wrapper.vm.infiniteTreeRef = { selectFocusedItem }
      const event = { key: 'Enter', preventDefault: vi.fn(), stopPropagation: vi.fn() }
      wrapper.vm.handleSearchKeyDown(event)
      expect(selectFocusedItem).toHaveBeenCalled()
    })

    it('ArrowDown delegates moveFocus down', () => {
      wrapper = factory()
      const moveFocus = vi.fn()
      wrapper.vm.infiniteTreeRef = { moveFocus }
      const event = { key: 'ArrowDown', preventDefault: vi.fn(), stopPropagation: vi.fn() }
      wrapper.vm.handleSearchKeyDown(event)
      expect(moveFocus).toHaveBeenCalledWith('down')
    })

    it('ArrowUp delegates moveFocus up', () => {
      wrapper = factory()
      const moveFocus = vi.fn()
      wrapper.vm.infiniteTreeRef = { moveFocus }
      const event = { key: 'ArrowUp', preventDefault: vi.fn(), stopPropagation: vi.fn() }
      wrapper.vm.handleSearchKeyDown(event)
      expect(moveFocus).toHaveBeenCalledWith('up')
    })

    it('ArrowRight delegates toggleFocusedItem', () => {
      wrapper = factory()
      const toggleFocusedItem = vi.fn()
      wrapper.vm.infiniteTreeRef = { toggleFocusedItem }
      const event = { key: 'ArrowRight', preventDefault: vi.fn(), stopPropagation: vi.fn() }
      wrapper.vm.handleSearchKeyDown(event)
      expect(toggleFocusedItem).toHaveBeenCalled()
    })
  })

  // ── handleDropdownKeyDown ──
  describe('handleDropdownKeyDown', () => {
    it('Escape hides dropdown', () => {
      wrapper = factory()
      wrapper.vm.isDropdownOpen = true
      const event = {
        key: 'Escape',
        preventDefault: vi.fn(),
        stopPropagation: vi.fn(),
        currentTarget: { querySelectorAll: () => [] },
      }
      wrapper.vm.handleDropdownKeyDown(event)
      expect(wrapper.vm.isDropdownOpen).toBe(false)
    })

    it('Tab with no focusable elements does not error', () => {
      wrapper = factory()
      const event = {
        key: 'Tab',
        preventDefault: vi.fn(),
        stopPropagation: vi.fn(),
        currentTarget: { querySelectorAll: () => [] },
      }
      expect(() => wrapper.vm.handleDropdownKeyDown(event)).not.toThrow()
    })
  })

  // ── lazyCurrentOptions ──
  describe('lazyCurrentOptions', () => {
    it('returns empty before opened', () => {
      wrapper = factory({ options: sampleOptions })
      expect(wrapper.vm.lazyCurrentOptions).toEqual([])
    })

    it('returns currentOptions when opened', () => {
      wrapper = factory({ options: sampleOptions })
      wrapper.vm.hasBeenOpened = true
      wrapper.vm.currentOptions = sampleOptions
      expect(wrapper.vm.lazyCurrentOptions).toEqual(sampleOptions)
    })
  })

  // ── flattenedOptions ──
  describe('flattenedOptions', () => {
    it('flattens the options tree', () => {
      wrapper = factory({ options: sampleOptions })
      expect(wrapper.vm.flattenedOptions.length).toBeGreaterThan(0)
    })
  })

  // ── displayOptions ──
  describe('displayOptions', () => {
    it('returns options', () => {
      wrapper = factory({ options: sampleOptions })
      expect(wrapper.vm.displayOptions).toEqual(sampleOptions)
    })
  })

  // ── handleVisibilityChange noop ──
  describe('handleVisibilityChange noop cases', () => {
    it('does nothing when already open and asked to open', () => {
      wrapper = factory()
      wrapper.vm.isDropdownOpen = true
      wrapper.vm.handleVisibilityChange(true)
      expect(wrapper.vm.isDropdownOpen).toBe(true)
    })

    it('does nothing when already closed and asked to close', () => {
      wrapper = factory()
      wrapper.vm.handleVisibilityChange(false)
      expect(wrapper.vm.isDropdownOpen).toBe(false)
    })
  })

  // ── popupContainer (get-popup-container) ──
  describe('popupContainer', () => {
    const popupContainerOf = (w) =>
      w.findComponent({ name: 'MPopover' }).vm.$attrs['get-popup-container']

    it('anchors to the nearest .ps scroll viewport ancestor', () => {
      wrapper = factory()
      const ps = document.createElement('div')
      ps.className = 'ps'
      const row = document.createElement('div')
      ps.appendChild(row)
      const trigger = document.createElement('span')
      row.appendChild(trigger)

      expect(popupContainerOf(wrapper)(trigger)).toBe(ps)
    })

    it('falls back to document.body when no .ps ancestor exists', () => {
      wrapper = factory()
      const trigger = document.createElement('span')
      document.createElement('div').appendChild(trigger)

      expect(popupContainerOf(wrapper)(trigger)).toBe(document.body)
    })

    it('honours a provided POPUP_CONTAINER_KEY over the .ps anchor', () => {
      const provided = document.createElement('aside')
      wrapper = shallowMount(BaseTreePicker, {
        props: {},
        global: { provide: { flotoPopupContainer: () => provided } },
      })
      const ps = document.createElement('div')
      ps.className = 'ps'
      const trigger = document.createElement('span')
      ps.appendChild(document.createElement('div')).appendChild(trigger)

      expect(popupContainerOf(wrapper)(trigger)).toBe(provided)
    })

    it('defers to a caller-provided get-popup-container override', () => {
      const custom = document.createElement('aside')
      wrapper = shallowMount(BaseTreePicker, {
        props: {},
        attrs: { 'get-popup-container': () => custom },
      })

      expect(popupContainerOf(wrapper)(document.createElement('span'))).toBe(custom)
    })
  })
})
