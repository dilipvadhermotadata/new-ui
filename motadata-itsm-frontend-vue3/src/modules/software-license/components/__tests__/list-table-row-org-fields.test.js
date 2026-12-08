/**
 * Test type: Component
 * Covers: list-table-row.vue cells for Location / Department / Vendor / Company columns.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia, defineStore } from 'pinia'
import { bindingStub, bindingStubComponent, expectBound } from '@tests/helpers/binding-stub'

vi.mock('@/state/modulesStore', () => {
  const useModulesStore = defineStore('modules', {
    actions: { getModuleRoute: vi.fn(() => ({ name: 'software-license.view' })) },
  })
  return { useModulesStore }
})

vi.mock('@components/resource/resource-list-title.vue', () =>
  bindingStub('ResourceListTitle', ['name'])
)
vi.mock('@/components/data-picker/software-license-type-picker.vue', () =>
  bindingStub('SoftwareLicenseTypePicker', ['modelValue'])
)
vi.mock('@/components/table/list-table-custom-field-value.vue', () =>
  bindingStub('ListTableCustomFieldValue', ['column'])
)
vi.mock('@/components/data-picker/vendor-picker.vue', () =>
  bindingStub('VendorPicker', ['modelValue', 'disabled'])
)
vi.mock('@/components/data-picker/company-picker.vue', () =>
  bindingStub('CompanyPicker', ['modelValue', 'disabled'])
)
vi.mock('@/filters/datetime', () => ({ default: vi.fn((v) => `formatted_${v}`) }))

import TableListRow from '../list-table-row.vue'

// Global Floto pickers are app-registered; register the stubs so they resolve here.
const globalPickers = {
  FlotoLocationPicker: bindingStubComponent('FlotoLocationPicker', ['modelValue', 'disabled']),
  FlotoDepartmentPicker: bindingStubComponent('FlotoDepartmentPicker', ['modelValue', 'disabled']),
}

const item = { id: 1, name: 'LIC-1', locationId: 7, departmentId: 2, vendorId: 5, companyId: 9 }

function mountRow(key) {
  return mount(TableListRow, {
    props: {
      index: 0,
      columnWidths: [100],
      moduleName: 'software_license',
      item,
      selectedItemIds: [],
      onRowClick: vi.fn(),
      update: vi.fn(),
      columns: [{ key }],
    },
    global: { components: globalPickers, stubs: globalPickers },
  })
}

describe('TableListRow — org field columns', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it.each([
    ['locationId', 'FlotoLocationPicker', 7],
    ['departmentId', 'FlotoDepartmentPicker', 2],
    ['vendorId', 'VendorPicker', 5],
    ['companyId', 'CompanyPicker', 9],
  ])('renders %s as a read-only %s', (key, stubName, value) => {
    const wrapper = mountRow(key)
    expectBound(wrapper, stubName, 'modelValue', value)
    // Bare `disabled` reaches the untyped stub prop as '' (unset would be 'null').
    expect(wrapper.find(`.stub-${stubName}`).attributes('data-disabled')).toBe('')
    expect(wrapper.text()).not.toContain('Column Slot Missing')
  })
})
