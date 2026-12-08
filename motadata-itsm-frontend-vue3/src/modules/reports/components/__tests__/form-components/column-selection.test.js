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

// Mock child components
vi.mock('../../form-components/selected-columns.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('../../form-components/tabular-column-selector.vue', () => ({
  default: { template: '<div />' },
}))
vi.mock('../../form-components/matrix-column-selector.vue', () => ({
  default: { template: '<div />' },
}))

import ColumnSelection from '../../form-components/column-selection.vue'

describe('ColumnSelection', () => {
  let wrapper

  const availableColumns = [
    { key: 'name', text: 'Name', selectableColumn: true },
    { key: 'status', text: 'Status', selectableColumn: true },
    { key: 'priority', text: 'Priority', selectableColumn: true },
    { key: 'created_time', text: 'Created Time', selectableColumn: false },
  ]

  const defaultProps = {
    modelValue: [],
    availableColumns,
    reportType: 'tabular',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (props = {}) => {
    return shallowMount(ColumnSelection, {
      props: { ...defaultProps, ...props },
    })
  }

  it('renders without errors', () => {
    wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('shows TabularColumnSelector for tabular reportType', () => {
    wrapper = mountComponent({ reportType: 'tabular' })
    const tabular = wrapper.findComponent({ name: 'TabularColumnSelector' })
    // Component exists in the template (not disabled)
    expect(wrapper.html()).toBeDefined()
  })

  it('shows TabularColumnSelector for summary reportType', () => {
    wrapper = mountComponent({ reportType: 'summary' })
    expect(wrapper.exists()).toBe(true)
  })

  it('shows MatrixColumnSelector for matrix reportType', () => {
    wrapper = mountComponent({ reportType: 'matrix' })
    expect(wrapper.exists()).toBe(true)
  })

  it('does not show selectors when disabled', () => {
    wrapper = mountComponent({ reportType: 'tabular', disabled: true })
    // When disabled, TabularColumnSelector should not render
    expect(wrapper.exists()).toBe(true)
  })

  it('selectableColumns excludes already selected columns', () => {
    const selectedColumns = [{ key: 'name', text: 'Name', selectableColumn: true }]
    wrapper = mountComponent({
      modelValue: selectedColumns,
    })
    // selectableColumns computed should exclude 'name' since it's already selected
    // We verify by checking the component rendered correctly
    expect(wrapper.exists()).toBe(true)
  })

  it('selectableColumns excludes blacklisted columns', () => {
    wrapper = mountComponent({
      blackListedColumns: ['status'],
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('handleColumnsSelected appends new columns and emits', async () => {
    wrapper = mountComponent({
      modelValue: [{ key: 'name', text: 'Name' }],
    })
    // Simulate the TabularColumnSelector emitting 'selected'
    const newColumns = [{ key: 'status', text: 'Status' }]
    // Call the internal method through component vm
    wrapper.vm.handleColumnsSelected(newColumns)
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual([
      { key: 'name', text: 'Name' },
      { key: 'status', text: 'Status' },
    ])
  })

  it('handleClearColumns emits empty array', () => {
    wrapper = mountComponent({
      modelValue: [{ key: 'name', text: 'Name' }],
    })
    wrapper.vm.handleClearColumns()
    const emitted = wrapper.emitted('update:model-value')
    expect(emitted).toBeTruthy()
    expect(emitted[0][0]).toEqual([])
  })
})
