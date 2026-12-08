import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/components/table/resizable-table.vue', () => ({
  default: {
    name: 'ResizableTable',
    props: ['stickyHeaders', 'useScroll', 'minHeight', 'selectable'],
    emits: ['resize-done'],
    template: '<div class="resizable-table"><slot /></div>',
  },
}))

vi.mock('@/modules/computer/helpers/options-map', () => ({
  architectureOptions: () => [
    { key: 'x64', text: '64-bit' },
    { key: 'x86', text: '32-bit' },
  ],
}))

vi.mock('@/modules/packages/helpers/option-map', () => ({
  packageFileTypeOptions: () => [
    { value: 'exe', text: 'EXE' },
    { value: 'msi', text: 'MSI' },
  ],
  userTypeOptions: () => [
    { key: 'system_user', text: 'System User' },
    { key: 'logged_in_user', text: 'Logged In User' },
  ],
}))

vi.mock('@/modules/patch/components/bulk-actions.vue', () => ({
  default: {
    name: 'BulkActions',
    props: ['mode', 'moduleName', 'selectedItemIds', 'toggleSelectAll', 'refreshList'],
    template: '<div class="bulk-actions" />',
  },
}))

vi.mock('@/constants', () => ({
  default: { PACKAGES: 'packages' },
}))

import SelectedPackagesList from '../selected-packages-list.vue'

const defaultProps = {
  items: [
    { id: 1, configId: 1, userType: 'system_user' },
    { id: 2, configId: 2, userType: 'logged_in_user' },
  ],
  packages: [
    { id: 1, name: 'PKG-001', displayName: 'Package One', osArchitecture: 'x64', fileType: 'exe' },
    { id: 2, name: 'PKG-002', displayName: 'Package Two', osArchitecture: 'x86', fileType: 'msi' },
  ],
}

describe('SelectedPackagesList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = mount(SelectedPackagesList, { props: defaultProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('items defaults to empty array', () => {
    const wrapper = mount(SelectedPackagesList)
    expect(wrapper.props('items')).toEqual([])
  })

  it('packages defaults to empty array', () => {
    const wrapper = mount(SelectedPackagesList)
    expect(wrapper.props('packages')).toEqual([])
  })

  it('selectable defaults to false', () => {
    const wrapper = mount(SelectedPackagesList)
    expect(wrapper.props('selectable')).toBe(false)
  })

  it('selectedItemIds initializes as empty', () => {
    const wrapper = mount(SelectedPackagesList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.selectedItemIds).toEqual([])
  })

  it('columns has 6 entries', () => {
    const wrapper = mount(SelectedPackagesList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.columns).toHaveLength(6)
  })

  it('itemToDisplay merges items with matching packages', () => {
    const wrapper = mount(SelectedPackagesList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.itemToDisplay).toHaveLength(2)
    expect(state.itemToDisplay[0].name).toBe('PKG-001')
    expect(state.itemToDisplay[0].displayName).toBe('Package One')
  })

  it('itemToDisplay works when packages is empty', () => {
    const wrapper = mount(SelectedPackagesList, {
      props: { ...defaultProps, packages: [] },
    })
    const state = wrapper.vm.$.setupState
    expect(state.itemToDisplay).toHaveLength(2)
  })

  it('toggleSelectAll(true) selects all items', () => {
    const wrapper = mount(SelectedPackagesList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.toggleSelectAll(true)
    expect(state.selectedItemIds).toHaveLength(2)
  })

  it('toggleSelectAll(false) deselects all items', () => {
    const wrapper = mount(SelectedPackagesList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.selectedItemIds = [1, 2]
    state.toggleSelectAll(false)
    expect(state.selectedItemIds).toEqual([])
  })

  it('toggleSelectItem adds item when not selected', () => {
    const wrapper = mount(SelectedPackagesList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.toggleSelectItem({ id: 1 })
    expect(state.selectedItemIds).toContain(1)
  })

  it('toggleSelectItem removes item when already selected', () => {
    const wrapper = mount(SelectedPackagesList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.selectedItemIds = [1, 2]
    state.toggleSelectItem({ id: 1 })
    expect(state.selectedItemIds).not.toContain(1)
    expect(state.selectedItemIds).toContain(2)
  })

  it('columnStyle returns width from columnWidths', () => {
    const wrapper = mount(SelectedPackagesList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    state.columnWidths = [100, 200, 150]
    const style = state.columnStyle({ key: 'name' }, 0)
    expect(style.width).toBe('100px')
  })

  it('columnStyle includes minWidth when column has it', () => {
    const wrapper = mount(SelectedPackagesList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    const style = state.columnStyle({ key: 'name', minWidth: '50px' }, 0)
    expect(style.minWidth).toBe('50px')
  })

  it('getFieldValue returns package field by configId', () => {
    const wrapper = mount(SelectedPackagesList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.getFieldValue({ configId: 1 }, 'name')).toBe('PKG-001')
  })

  it('getFieldValue returns undefined for non-matching configId', () => {
    const wrapper = mount(SelectedPackagesList, { props: defaultProps })
    const state = wrapper.vm.$.setupState
    expect(state.getFieldValue({ configId: 999 }, 'name')).toBeUndefined()
  })

  it('renders table element', () => {
    const wrapper = mount(SelectedPackagesList, { props: defaultProps })
    expect(wrapper.find('table').exists()).toBe(true)
  })

  it('does not show bulk action header when no items selected', () => {
    const wrapper = mount(SelectedPackagesList, { props: defaultProps })
    expect(wrapper.findComponent({ name: 'BulkActions' }).exists()).toBe(false)
  })
})
