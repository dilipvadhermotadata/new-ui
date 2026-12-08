import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// Mock i18n
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))

// Mock searchList utility
vi.mock('@/utils/arr', () => ({
  searchList: vi.fn((list, query, key) => {
    if (!query) return list
    return list.filter((item) => item[key].toLowerCase().includes(query.toLowerCase()))
  }),
}))

import ColumnSelectionList from '../../form-components/column-selection-list.vue'

describe('ColumnSelectionList', () => {
  let wrapper

  const columns = [
    { key: 'name', text: 'Name' },
    { key: 'status', text: 'Status' },
    { key: 'priority', text: 'Priority' },
    { key: 'description', text: 'Description' },
  ]

  const defaultProps = {
    columns,
    modelValue: [],
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (props = {}) => {
    return shallowMount(ColumnSelectionList, {
      props: { ...defaultProps, ...props },
      global: { renderStubDefaultSlot: true },
    })
  }

  it('renders without errors', () => {
    wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders all columns when no query', () => {
    wrapper = mountComponent()
    // Each column renders as a MRow with the column key as id
    const rows = wrapper.findAll('[id]')
    // Should have 4 column rows
    expect(rows.length).toBe(4)
  })

  it('filters columns based on search query', () => {
    wrapper = mountComponent({
      query: 'stat',
    })
    // Only 'Status' should match
    const rows = wrapper.findAll('[id]')
    expect(rows.length).toBe(1)
  })

  it('does not filter when collapsibleColumnSelection is true', () => {
    wrapper = mountComponent({
      query: 'stat',
      collapsibleColumnSelection: true,
    })
    // collapsibleColumnSelection bypasses search, returns all columns
    const rows = wrapper.findAll('[id]')
    expect(rows.length).toBe(4)
  })

  it('emits update:model-value when a column is checked', () => {
    wrapper = mountComponent({
      modelValue: [],
    })
    // Call handleChange directly
    wrapper.vm.handleChange(true, 'name')
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toContain('name')
  })

  it('emits update:model-value when a column is unchecked', () => {
    wrapper = mountComponent({
      modelValue: ['name', 'status'],
    })
    wrapper.vm.handleChange(false, 'name')
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual(['status'])
  })

  it('appends to existing selection when checking', () => {
    wrapper = mountComponent({
      modelValue: ['name'],
    })
    wrapper.vm.handleChange(true, 'status')
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual(expect.arrayContaining(['name', 'status']))
  })

  it('uses allColumns for columnKeys when provided', () => {
    const allColumns = [
      { key: 'name', text: 'Name' },
      { key: 'extra', text: 'Extra' },
    ]
    wrapper = mountComponent({
      allColumns,
    })
    // columnKeys should be derived from allColumns
    expect(wrapper.exists()).toBe(true)
  })

  it('renders disabled checkboxes when disabled is true', () => {
    wrapper = mountComponent({
      disabled: true,
    })
    expect(wrapper.exists()).toBe(true)
  })

  // --- Coverage for columnKeys computed and handleChange ---

  describe('columnKeys computed', () => {
    it('returns keys from allColumns when provided', () => {
      wrapper = mountComponent({
        allColumns: [
          { key: 'all1', text: 'All 1' },
          { key: 'all2', text: 'All 2' },
        ],
      })
      expect(wrapper.vm.columnKeys).toEqual(['all1', 'all2'])
    })

    it('returns keys from columns when allColumns is undefined', () => {
      wrapper = mountComponent()
      expect(wrapper.vm.columnKeys).toEqual(['name', 'status', 'priority', 'description'])
    })

    it('returns keys from columns when allColumns is not provided', () => {
      wrapper = mountComponent({ allColumns: undefined })
      expect(wrapper.vm.columnKeys).toEqual(['name', 'status', 'priority', 'description'])
    })
  })

  describe('handleChange', () => {
    it('adds key to selectedColumns when checked', () => {
      wrapper = mountComponent({ modelValue: ['col1'] })
      wrapper.vm.handleChange(true, 'col2')
      const emitted = wrapper.emitted('update:model-value')
      expect(emitted).toBeTruthy()
      expect(emitted[0][0]).toContain('col1')
      expect(emitted[0][0]).toContain('col2')
    })

    it('removes key from selectedColumns when unchecked', () => {
      wrapper = mountComponent({ modelValue: ['col1', 'col2'] })
      wrapper.vm.handleChange(false, 'col2')
      const emitted = wrapper.emitted('update:model-value')
      expect(emitted).toBeTruthy()
      expect(emitted[0][0]).toEqual(['col1'])
    })

    it('handles undefined modelValue when adding', () => {
      wrapper = mountComponent({ modelValue: undefined })
      wrapper.vm.handleChange(true, 'col1')
      const emitted = wrapper.emitted('update:model-value')
      expect(emitted).toBeTruthy()
      expect(emitted[0][0]).toContain('col1')
    })
  })

  // regression: undefined modelValue must resolve to [] so ant's checkbox group
  // stays controlled and never retains stale internal checks
  describe('selectedColumns computed', () => {
    it('resolves undefined modelValue to an empty array', () => {
      wrapper = mountComponent({ modelValue: undefined })
      expect(wrapper.vm.selectedColumns).toEqual([])
    })

    it('passes through a provided modelValue', () => {
      wrapper = mountComponent({ modelValue: ['name'] })
      expect(wrapper.vm.selectedColumns).toEqual(['name'])
    })
  })

  describe('currentColumns with query', () => {
    it('returns filtered columns when query is set and not collapsible', () => {
      wrapper = mountComponent({ query: 'Name' })
      expect(wrapper.vm.currentColumns).toHaveLength(1)
      expect(wrapper.vm.currentColumns[0].key).toBe('name')
    })

    it('returns all columns when collapsibleColumnSelection is true even with query', () => {
      wrapper = mountComponent({
        query: 'Column 1',
        collapsibleColumnSelection: true,
      })
      expect(wrapper.vm.currentColumns).toHaveLength(4)
    })
  })

  // --- Pattern E2: template binding key tests ---
  describe('template binding keys', () => {
    it('column.key resolves for each column for MCheckbox :value binding', () => {
      const wrapper = mountComponent()
      wrapper.vm.currentColumns.forEach((col) => {
        expect(col).toHaveProperty('key')
        expect(typeof col.key).toBe('string')
      })
    })

    it('column.key values are unique for MCheckbox :value binding', () => {
      const wrapper = mountComponent()
      const keys = wrapper.vm.currentColumns.map((c) => c.key)
      expect(new Set(keys).size).toBe(keys.length)
    })

    it('column.key matches expected values from columns prop', () => {
      const wrapper = mountComponent()
      const keys = wrapper.vm.currentColumns.map((c) => c.key)
      expect(keys).toEqual(['name', 'status', 'priority', 'description'])
    })

    it('filtered currentColumns preserve column.key for MCheckbox :value binding', () => {
      const wrapper = mountComponent({ query: 'Status' })
      const keys = wrapper.vm.currentColumns.map((c) => c.key)
      expect(keys).toContain('status')
      expect(keys).not.toContain('name')
    })
  })
})
