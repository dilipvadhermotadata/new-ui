import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('mousetrap', () => ({
  default: {
    bind: vi.fn(),
    unbind: vi.fn(),
    reset: vi.fn(),
  },
}))

vi.mock('@/utils/value', () => ({
  getDropdownItemValue: vi.fn((item) => item?.key ?? item?.id ?? item?.value),
  getDropdownItemKeyExist: vi.fn(() => 'key'),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'test-guid'),
}))

vi.mock('@components/DropdownTrigger.vue', () => ({
  default: {
    name: 'DropdownTrigger',
    template: '<div class="dropdown-trigger" />',
    props: [
      'toggle',
      'selectedItem',
      'disabled',
      'allowClear',
      'focusEventBrodcast',
      'isOpen',
      'textOnly',
      'asInput',
      'asTag',
      'coloredText',
      'size',
      'bordered',
      'inputClasses',
      'placeholder',
    ],
  },
}))

vi.mock('@components/tree-picker/multiple-trigger.vue', () => ({
  default: {
    name: 'MultipleTrigger',
    template: '<div class="multiple-trigger" />',
    props: [
      'toggle',
      'selectedItems',
      'disabled',
      'allowClear',
      'asTag',
      'focusEventBrodcast',
      'asInput',
      'inputClasses',
      'placeholder',
      'options',
      'maxVisibleTags',
    ],
  },
}))

vi.mock('@/state/auth', () => ({
  useAuthComputed: vi.fn(() => ({
    isRtl: { value: false },
  })),
}))

vi.mock('@/utils/emitter', () => ({
  default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

vi.mock('lodash/findIndex', () => ({
  default: vi.fn(() => -1),
}))

import DropdownPicker from '../_base-dropdown_picker.vue'

describe('FlotoDropdownPicker', () => {
  let wrapper

  const sampleOptions = [
    { id: 1, key: 1, name: 'Option 1' },
    { id: 2, key: 2, name: 'Option 2' },
    { id: 3, key: 3, name: 'Option 3' },
  ]

  const factory = (props = {}) => {
    return shallowMount(DropdownPicker, {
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

    it('has component name FlotoDropdownPicker', () => {
      wrapper = factory()
      expect(wrapper.vm.$options.name).toBe('FlotoDropdownPicker')
    })
  })

  // ── Props defaults ──
  describe('props defaults', () => {
    it('allowClear defaults to true', () => {
      wrapper = factory()
      expect(wrapper.props('allowClear')).toBe(true)
    })

    it('mandatorySelection defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('mandatorySelection')).toBe(false)
    })

    it('searchable defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('searchable')).toBe(false)
    })

    it('multiple defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('multiple')).toBe(false)
    })

    it('disabled defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('disabled')).toBe(false)
    })

    it('asTag defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('asTag')).toBe(false)
    })

    it('options defaults to empty array', () => {
      wrapper = factory()
      expect(wrapper.props('options')).toEqual([])
    })

    it('hiddenOptionsKeys defaults to empty array', () => {
      wrapper = factory()
      expect(wrapper.props('hiddenOptionsKeys')).toEqual([])
    })

    it('visibleOptionsKeys defaults to empty array', () => {
      wrapper = factory()
      expect(wrapper.props('visibleOptionsKeys')).toEqual([])
    })

    it('showNoData defaults to true', () => {
      wrapper = factory()
      expect(wrapper.props('showNoData')).toBe(true)
    })

    it('avoidKeyboardNavigation defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('avoidKeyboardNavigation')).toBe(false)
    })

    it('isLargeDataSet defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('isLargeDataSet')).toBe(false)
    })

    it('overlayClassName defaults to picker-overlay', () => {
      wrapper = factory()
      expect(wrapper.props('overlayClassName')).toBe('picker-overlay')
    })

    it('maxVisibleTags defaults to 1', () => {
      wrapper = factory()
      expect(wrapper.props('maxVisibleTags')).toBe(1)
    })

    it('bordered defaults to true', () => {
      wrapper = factory()
      expect(wrapper.props('bordered')).toBe(true)
    })

    it('immediateSearch defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('immediateSearch')).toBe(false)
    })

    it('searchTermMinLength defaults to 0', () => {
      wrapper = factory()
      expect(wrapper.props('searchTermMinLength')).toBe(0)
    })
  })

  // ── isDropdownOpen ──
  describe('isDropdownOpen', () => {
    it('starts as false', () => {
      wrapper = factory()
      expect(wrapper.vm.isDropdownOpen).toBe(false)
    })
  })

  // ── popoverPlacement ──
  describe('popoverPlacement', () => {
    it('defaults to bottomLeft when not RTL', () => {
      wrapper = factory()
      expect(wrapper.vm.popoverPlacement).toBe('bottomLeft')
    })

    it('uses prop when provided', () => {
      wrapper = factory({ popoverPlacement: 'topLeft' })
      expect(wrapper.vm.popoverPlacement).toBe('topLeft')
    })
  })

  // ── innerOptions ──
  describe('innerOptions', () => {
    it('returns props.options', () => {
      wrapper = factory({ options: sampleOptions })
      expect(wrapper.vm.innerOptions).toEqual(sampleOptions)
    })

    it('filters by hiddenOptionsKeys', () => {
      wrapper = factory({ options: sampleOptions, hiddenOptionsKeys: [1] })
      expect(wrapper.vm.innerOptions).toHaveLength(2)
      expect(wrapper.vm.innerOptions.find((o) => o.key === 1)).toBeUndefined()
    })

    it('filters by visibleOptionsKeys', () => {
      wrapper = factory({ options: sampleOptions, visibleOptionsKeys: [1, 2] })
      expect(wrapper.vm.innerOptions).toHaveLength(2)
    })

    it('filters mandatory selection (removes 0 key)', () => {
      const opts = [{ id: 0, key: 0, name: 'None' }, ...sampleOptions]
      wrapper = factory({ options: opts, mandatorySelection: true })
      expect(wrapper.vm.innerOptions.find((o) => o.key === 0)).toBeUndefined()
    })
  })

  // ── optionsWithoutArchived ──
  describe('optionsWithoutArchived', () => {
    it('filters archived items', () => {
      const opts = [
        { id: 1, key: 1, name: 'Active' },
        { id: 2, key: 2, name: 'Archived', archived: true },
      ]
      wrapper = factory({ options: opts })
      expect(wrapper.vm.optionsWithoutArchived).toHaveLength(1)
      expect(wrapper.vm.optionsWithoutArchived[0].name).toBe('Active')
    })
  })

  // ── optionsToDisplay ──
  describe('optionsToDisplay', () => {
    it('returns optionsWithoutArchived by default', () => {
      wrapper = factory({ options: sampleOptions })
      expect(wrapper.vm.optionsToDisplay).toEqual(sampleOptions)
    })

    it('removes selected items for multiple', () => {
      wrapper = factory({ options: sampleOptions, multiple: true, modelValue: [1] })
      expect(wrapper.vm.optionsToDisplay.find((o) => o.key === 1)).toBeUndefined()
    })
  })

  // ── filteredOptions ──
  describe('filteredOptions', () => {
    it('returns undefined when no searchQuery', () => {
      wrapper = factory({ options: sampleOptions })
      expect(wrapper.vm.filteredOptions).toBeUndefined()
    })
  })

  // ── selectedItem ──
  describe('selectedItem', () => {
    it('returns undefined when no options', () => {
      wrapper = factory()
      expect(wrapper.vm.selectedItem).toBeUndefined()
    })

    it('finds item by modelValue for single selection', () => {
      wrapper = factory({ options: sampleOptions, modelValue: 1 })
      expect(wrapper.vm.selectedItem).toEqual(sampleOptions[0])
    })

    it('returns array for multiple selection', () => {
      wrapper = factory({ options: sampleOptions, modelValue: [1, 2], multiple: true })
      expect(wrapper.vm.selectedItem).toHaveLength(2)
    })

    it('hides a non-matching local option from server results but keeps it selected', () => {
      const unassigned = { id: 0, key: 0, name: 'Unassigned' }
      const searchFn = vi.fn(() => Promise.resolve())
      wrapper = factory({ options: [unassigned], modelValue: 0, searchFn })
      wrapper.vm.searchedOptions = [unassigned, sampleOptions[0]]
      wrapper.vm.searchQuery = 'huma'
      expect(wrapper.vm.optionsToDisplay).toEqual([sampleOptions[0]])
      expect(wrapper.vm.selectedItem).toEqual(unassigned)
      for (const term of ['una', 'assig', 'GNED']) {
        wrapper.vm.searchQuery = term
        expect(wrapper.vm.optionsToDisplay).toEqual([unassigned, sampleOptions[0]])
      }
    })

    it('keeps a selected option when a local search hides it (no searchFn)', () => {
      const unassigned = { id: 0, key: 0, name: 'Unassigned' }
      wrapper = factory({ options: [unassigned, ...sampleOptions], modelValue: 0 })
      wrapper.vm.searchQuery = 'option 1'
      expect(wrapper.vm.optionsToDisplay).toEqual([sampleOptions[0]])
      expect(wrapper.vm.selectedItem).toEqual(unassigned)
      wrapper.vm.searchQuery = 'assig'
      expect(wrapper.vm.optionsToDisplay).toEqual([unassigned])
    })
  })

  // ── selectedItemsForMultiple ──
  describe('selectedItemsForMultiple', () => {
    it('returns empty array when not multiple', () => {
      wrapper = factory({ options: sampleOptions, modelValue: 1 })
      expect(wrapper.vm.selectedItemsForMultiple).toEqual([])
    })

    it('returns keys for multiple selection', () => {
      wrapper = factory({ options: sampleOptions, modelValue: [1, 2], multiple: true })
      expect(wrapper.vm.selectedItemsForMultiple).toHaveLength(2)
    })
  })

  // ── handleShow ──
  describe('handleShow', () => {
    it('sets isDropdownOpen to true', () => {
      wrapper = factory()
      wrapper.vm.handleShow()
      expect(wrapper.vm.isDropdownOpen).toBe(true)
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

  // ── selectItem ──
  describe('selectItem', () => {
    it('emits update:modelValue for single selection', () => {
      wrapper = factory({ options: sampleOptions })
      wrapper.vm.selectItem(sampleOptions[0])
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
    })

    it('toggles item in array for multiple selection', () => {
      wrapper = factory({ options: sampleOptions, multiple: true, modelValue: [] })
      wrapper.vm.selectItem(sampleOptions[0])
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      expect(emitted[0][0]).toContain(1)
    })

    it('removes item from array if already selected', () => {
      wrapper = factory({ options: sampleOptions, multiple: true, modelValue: [1, 2] })
      wrapper.vm.selectItem(sampleOptions[0])
      const emitted = wrapper.emitted('update:modelValue')
      expect(emitted).toBeTruthy()
      expect(emitted[0][0]).not.toContain(1)
    })
  })

  // ── handleChange ──
  describe('handleChange', () => {
    it('emits update:modelValue and blur for single', () => {
      wrapper = factory({ options: sampleOptions })
      wrapper.vm.handleChange(1)
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('blur')).toBeTruthy()
    })

    it('emits update:modelValue and blur for multiple', () => {
      wrapper = factory({ options: sampleOptions, multiple: true })
      wrapper.vm.handleChange([1, 2])
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('blur')).toBeTruthy()
    })

    it('clears searchQuery for single selection', () => {
      wrapper = factory({ options: sampleOptions })
      wrapper.vm.searchQuery = 'test'
      wrapper.vm.handleChange(1)
      expect(wrapper.vm.searchQuery).toBe('')
    })
  })

  // ── searchQuery watcher ──
  describe('searchQuery', () => {
    it('emits search-term when searchQuery changes', async () => {
      wrapper = factory({ options: sampleOptions })
      wrapper.vm.searchQuery = 'test'
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('search-term')).toBeTruthy()
      expect(wrapper.emitted('search-term')[0]).toEqual(['test'])
    })
  })

  // ── resetCurrentIndex ──
  describe('resetCurrentIndex', () => {
    it('resets to 0 when options exist', () => {
      wrapper = factory({ options: sampleOptions })
      wrapper.vm.resetCurrentIndex()
      expect(wrapper.vm.currentIndex).toBe(0)
    })

    it('does nothing when avoidKeyboardNavigation', () => {
      wrapper = factory({ options: sampleOptions, avoidKeyboardNavigation: true })
      wrapper.vm.currentIndex = 5
      wrapper.vm.resetCurrentIndex()
      expect(wrapper.vm.currentIndex).toBe(5)
    })
  })

  // ── Exposed methods ──
  describe('exposed methods', () => {
    it('exposes show method', () => {
      wrapper = factory()
      expect(typeof wrapper.vm.show).toBe('function')
    })

    it('exposes hide method', () => {
      wrapper = factory()
      expect(typeof wrapper.vm.hide).toBe('function')
    })

    it('exposes dummyChange method', () => {
      wrapper = factory()
      expect(typeof wrapper.vm.dummyChange).toBe('function')
    })

    it('exposes forceSync method', () => {
      wrapper = factory()
      expect(typeof wrapper.vm.forceSync).toBe('function')
    })
  })

  // ── Mount-time value resolve ──
  describe('resolve on mount', () => {
    it('calls searchFn on mount when value is resolvable', () => {
      const searchFn = vi.fn(() => Promise.resolve([]))
      wrapper = shallowMount(DropdownPicker, {
        props: { searchFn, modelValue: 99 },
      })
      expect(searchFn).toHaveBeenCalled()
    })

    it('does not emit selected on mount for a static-option picker', () => {
      wrapper = shallowMount(DropdownPicker, {
        props: { modelValue: 2, options: sampleOptions },
      })
      expect(wrapper.emitted('selected')).toBeUndefined()
    })
  })

  // ── popupContainer (get-popup-container) ──
  describe('popupContainer', () => {
    const popupContainerOf = (w) =>
      w.findComponent({ name: 'MPopover' }).vm.$attrs['get-popup-container']
    const triggerInsidePs = () => {
      const ps = document.createElement('div')
      ps.className = 'ps'
      const trigger = document.createElement('span')
      ps.appendChild(document.createElement('div')).appendChild(trigger)
      return { ps, trigger }
    }

    it('anchors to the nearest .ps scroll viewport ancestor', () => {
      wrapper = factory()
      const { ps, trigger } = triggerInsidePs()
      expect(popupContainerOf(wrapper)(trigger)).toBe(ps)
    })

    it('honours a provided POPUP_CONTAINER_KEY over the .ps anchor', () => {
      const provided = document.createElement('aside')
      wrapper = shallowMount(DropdownPicker, {
        global: { provide: { flotoPopupContainer: () => provided } },
      })
      const { trigger } = triggerInsidePs()
      expect(popupContainerOf(wrapper)(trigger)).toBe(provided)
    })

    it('defers to a caller-provided get-popup-container override', () => {
      const custom = document.createElement('aside')
      wrapper = shallowMount(DropdownPicker, {
        attrs: { 'get-popup-container': () => custom },
        global: { provide: { flotoPopupContainer: () => document.body } },
      })
      expect(popupContainerOf(wrapper)(document.createElement('span'))).toBe(custom)
    })
  })
})
