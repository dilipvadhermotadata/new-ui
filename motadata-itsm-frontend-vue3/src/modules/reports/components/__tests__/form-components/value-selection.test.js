import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))

vi.mock('@components/sortable/virtual-sortable-list.vue', () => ({
  default: {
    name: 'VirtualSortableList',
    template:
      '<div class="stub-VirtualSortableList"><slot v-for="item in modelValue" :key="item.key || item" :item="item" name="item" /></div>',
    props: ['modelValue', 'tag', 'handle', 'disabled'],
    emits: ['update:model-value'],
  },
}))

vi.mock('../../form-components/column-selection-list.vue', () => ({
  default: {
    name: 'ColumnSelectionList',
    template: '<div class="stub-ColumnSelectionList" />',
    props: ['columns', 'disabled', 'query', 'modelValue'],
    emits: ['update:model-value'],
  },
}))

import ValueSelection from '../../form-components/value-selection.vue'

describe('ValueSelection', () => {
  const availableValues = [
    { key: 'open', text: 'Open' },
    { key: 'closed', text: 'Closed' },
    { key: 'pending', text: 'Pending' },
  ]

  function createWrapper(props = {}) {
    return shallowMount(ValueSelection, {
      props: {
        availableValues,
        ...props,
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders select all checkbox', () => {
    const wrapper = createWrapper()
    const checkboxes = wrapper.findAllComponents({ name: 'MCheckbox' })
    expect(checkboxes.length).toBeGreaterThanOrEqual(1)
  })

  it('renders VirtualSortableList for selected values', () => {
    const wrapper = createWrapper()
    const sortableList = wrapper.findComponent({ name: 'VirtualSortableList' })
    expect(sortableList.exists()).toBe(true)
  })

  it('renders search input for excluded values', () => {
    const wrapper = createWrapper()
    const input = wrapper.findComponent({ name: 'MInput' })
    expect(input.exists()).toBe(true)
  })

  it('renders ColumnSelectionList for remaining values', () => {
    const wrapper = createWrapper()
    const list = wrapper.findComponent({ name: 'ColumnSelectionList' })
    expect(list.exists()).toBe(true)
  })

  describe('selectedValues computed', () => {
    it('returns all available keys when modelValue is undefined', () => {
      const wrapper = createWrapper()
      expect(wrapper.vm.selectedValues).toEqual(['open', 'closed', 'pending'])
    })

    it('returns all available keys when modelValue is empty array', () => {
      const wrapper = createWrapper({ modelValue: [] })
      expect(wrapper.vm.selectedValues).toEqual(['open', 'closed', 'pending'])
    })

    it('returns modelValue when it has values', () => {
      const wrapper = createWrapper({ modelValue: ['open', 'pending'] })
      expect(wrapper.vm.selectedValues).toEqual(['open', 'pending'])
    })

    it('pre-selects all for large lists (>100) when modelValue is empty', () => {
      const bigList = Array.from({ length: 101 }, (_, i) => ({
        key: `k${i}`,
        text: `v${i}`,
      }))
      const wrapper = createWrapper({ availableValues: bigList })
      expect(wrapper.vm.selectedValues.length).toBe(101)
      expect(wrapper.vm.remainingValues.length).toBe(0)
    })
  })

  describe('remainingValues computed', () => {
    it('returns empty when all values are selected', () => {
      const wrapper = createWrapper()
      expect(wrapper.vm.remainingValues).toEqual([])
    })

    it('returns unselected values', () => {
      const wrapper = createWrapper({ modelValue: ['open'] })
      expect(wrapper.vm.remainingValues).toEqual([
        { key: 'closed', text: 'Closed' },
        { key: 'pending', text: 'Pending' },
      ])
    })
  })

  describe('handleSelectAll', () => {
    it('selects all values when checked', () => {
      const wrapper = createWrapper({ modelValue: ['open'] })
      wrapper.vm.handleSelectAll(true)
      expect(wrapper.emitted('update:model-value')[0][0]).toEqual(['open', 'closed', 'pending'])
    })

    it('keeps only first value when unchecked', () => {
      const wrapper = createWrapper()
      wrapper.vm.handleSelectAll(false)
      expect(wrapper.emitted('update:model-value')[0][0]).toEqual(['open'])
    })
  })

  describe('changeSelectedValue', () => {
    it('adds value when isSelected is true', () => {
      const wrapper = createWrapper({ modelValue: ['open'] })
      wrapper.vm.changeSelectedValue(true, 'closed')
      expect(wrapper.emitted('update:model-value')[0][0]).toEqual(['open', 'closed'])
    })

    it('removes value when isSelected is false', () => {
      const wrapper = createWrapper({ modelValue: ['open', 'closed'] })
      wrapper.vm.changeSelectedValue(false, 'closed')
      expect(wrapper.emitted('update:model-value')[0][0]).toEqual(['open'])
    })
  })

  describe('handleOrderChange', () => {
    it('emits reordered values', () => {
      const wrapper = createWrapper({ modelValue: ['open', 'closed', 'pending'] })
      wrapper.vm.handleOrderChange(['pending', 'open', 'closed'])
      expect(wrapper.emitted('update:model-value')[0][0]).toEqual(['pending', 'open', 'closed'])
    })
  })

  describe('findName', () => {
    it('returns text for valid key', () => {
      const wrapper = createWrapper()
      expect(wrapper.vm.findName('open')).toBe('Open')
    })

    it('returns undefined for invalid key', () => {
      const wrapper = createWrapper()
      expect(wrapper.vm.findName('nonexistent')).toBeUndefined()
    })
  })

  describe('disabled state', () => {
    it('passes disabled to VirtualSortableList', () => {
      const wrapper = createWrapper({ disabled: true })
      const sortableList = wrapper.findComponent({ name: 'VirtualSortableList' })
      expect(sortableList.props('disabled')).toBe(true)
    })

    it('passes disabled to ColumnSelectionList', () => {
      const wrapper = createWrapper({ disabled: true })
      const list = wrapper.findComponent({ name: 'ColumnSelectionList' })
      expect(list.props('disabled')).toBe(true)
    })
  })

  describe('type prop', () => {
    it('uses type in section headings', () => {
      const wrapper = createWrapper({ type: 'columns' })
      expect(wrapper.text()).toContain('reportModule.selected_columns')
      expect(wrapper.text()).toContain('reportModule.excluded_columns')
    })

    it('defaults to values', () => {
      const wrapper = createWrapper()
      expect(wrapper.text()).toContain('reportModule.selected_values')
      expect(wrapper.text()).toContain('reportModule.excluded_values')
    })
  })

  describe('sortable prop', () => {
    it('disables VirtualSortableList when sortable is false', () => {
      const wrapper = createWrapper({ sortable: false })
      const sortableList = wrapper.findComponent({ name: 'VirtualSortableList' })
      expect(sortableList.props('disabled')).toBe(true)
    })

    it('enables VirtualSortableList when sortable is true', () => {
      const wrapper = createWrapper({ sortable: true })
      const sortableList = wrapper.findComponent({ name: 'VirtualSortableList' })
      expect(sortableList.props('disabled')).toBe(false)
    })
  })

  // --- Template rendering via mount with slot-rendering stubs ---

  describe('template rendering via mount', () => {
    function mountFull(props = {}) {
      return mount(ValueSelection, {
        props: {
          availableValues,
          ...props,
        },
        global: {
          stubs: {
            MRow: { template: '<div><slot /></div>' },
            MCol: { template: '<div><slot /></div>' },
            MCheckbox: {
              name: 'MCheckbox',
              template:
                '<label><input type="checkbox" :checked="checked" :disabled="disabled" @change="$emit(\'change\', $event.target.checked)" /><slot /></label>',
              props: ['checked', 'disabled'],
            },
            MDivider: { template: '<hr />' },
            MIcon: { template: '<i />' },
            MInput: {
              name: 'MInput',
              template: '<input :value="modelValue" />',
              props: ['modelValue', 'placeholder', 'autoFocus'],
            },
            VirtualSortableList: {
              name: 'VirtualSortableList',
              template:
                '<div class="sortable"><div v-for="item in modelValue" :key="item"><slot name="item" :item="item" /></div></div>',
              props: ['modelValue', 'tag', 'handle', 'disabled'],
            },
            ColumnSelectionList: {
              name: 'ColumnSelectionList',
              template: '<div class="col-list" />',
              props: ['columns', 'disabled', 'query'],
            },
          },
        },
      })
    }

    it('renders selected values with checkboxes', () => {
      const wrapper = mountFull()
      const checkboxes = wrapper.findAll('input[type="checkbox"]')
      // 1 select-all + 3 selected values = 4
      expect(checkboxes.length).toBe(4)
    })

    it('renders drag handle icons when sortable is true', () => {
      const wrapper = mountFull({ sortable: true })
      const icons = wrapper.findAll('i')
      expect(icons.length).toBeGreaterThanOrEqual(3)
    })

    it('does not render drag handle icons when sortable is false', () => {
      const wrapper = mountFull({ sortable: false })
      // Only the search icon should be present, not drag handles
      const sortable = wrapper.find('.sortable')
      const iconsInSortable = sortable.findAll('i')
      expect(iconsInSortable.length).toBe(0)
    })

    it('renders value names from availableValues', () => {
      const wrapper = mountFull()
      expect(wrapper.text()).toContain('Open')
      expect(wrapper.text()).toContain('Closed')
      expect(wrapper.text()).toContain('Pending')
    })

    it('shows deleted value text when findName returns undefined', () => {
      const wrapper = mountFull({ modelValue: ['nonexistent'] })
      expect(wrapper.text()).toContain('reportModule.deleted_values')
    })

    it('renders section headings', () => {
      const wrapper = mountFull()
      expect(wrapper.text()).toContain('reportModule.selected_values')
      expect(wrapper.text()).toContain('reportModule.excluded_values')
    })

    it('renders MDivider between sections', () => {
      const wrapper = mountFull()
      expect(wrapper.find('hr').exists()).toBe(true)
    })

    it('renders search input', () => {
      const wrapper = mountFull()
      const input = wrapper.find('input[type="text"], input:not([type])')
      expect(input.exists()).toBe(true)
    })

    it('renders ColumnSelectionList for remaining values', () => {
      const wrapper = mountFull({ modelValue: ['open'] })
      const colList = wrapper.find('.col-list')
      expect(colList.exists()).toBe(true)
    })

    it('renders before-content slot', () => {
      const wrapper = mount(ValueSelection, {
        props: { availableValues },
        slots: { 'before-content': '<div class="custom-before">Before</div>' },
        global: {
          stubs: {
            MRow: { template: '<div><slot /></div>' },
            MCol: { template: '<div><slot /></div>' },
            MCheckbox: { template: '<label><slot /></label>' },
            MDivider: { template: '<hr />' },
            MIcon: { template: '<i />' },
            MInput: { template: '<input />' },
            VirtualSortableList: {
              template: '<div><slot name="item" v-for="i in modelValue" :item="i" /></div>',
              props: ['modelValue'],
            },
            ColumnSelectionList: { template: '<div />' },
          },
        },
      })
      expect(wrapper.find('.custom-before').exists()).toBe(true)
      expect(wrapper.text()).toContain('Before')
    })
  })
})
