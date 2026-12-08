import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@filters/datetime', () => ({ default: vi.fn((v) => `dt_${v}`) }))
vi.mock('@filters/bytes', () => ({ default: vi.fn((v) => `${v}B`) }))
vi.mock('@components/resource/resource-list-title.vue', () => ({ default: { name: 'ResourceListTitle', template: '<div />' } }))
vi.mock('@components/data-picker/patch-category-picker.vue', () => ({ default: { name: 'PatchCategoryPicker', template: '<div />' } }))
vi.mock('@components/data-picker/patch-severity-picker.vue', () => ({ default: { name: 'PatchSeverityPicker', template: '<div />' } }))
vi.mock('@components/data-picker/patch-approval-status-picker.vue', () => ({ default: { name: 'PatchApprovalStatusPicker', template: '<div />' } }))
vi.mock('@components/data-picker/patch-download-status-picker.vue', () => ({ default: { name: 'PatchDownloadStatusPicker', template: '<div />' } }))
vi.mock('@components/data-picker/patch-test-status-picker.vue', () => ({ default: { name: 'PatchTestStatusPicker', template: '<div />' } }))
vi.mock('@components/data-picker/patch-status-picker.vue', () => ({ default: { name: 'PatchStatusPicker', template: '<div />' } }))
vi.mock('@components/data-picker/patch-source-picker.vue', () => ({ default: { name: 'PatchSourcePicker', template: '<div />' } }))
vi.mock('@components/data-picker/patch-upload-status-picker.vue', () => ({ default: { name: 'PatchUploadStatusPicker', template: '<div />' } }))
vi.mock('@state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => '/patch/1') })),
}))

import ListTableRow from '../list-table-row.vue'

describe('PatchTableRow (list-table-row.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const item = {
    id: 1, name: 'PATCH-001', displayName: 'Test Patch', category: 'hotfix',
    severity: 'critical', status: 'published', source: 'patch_scanning',
    approvalStatus: 'approved', downloadStatus: 'success', testStatus: 'not_tested',
    superseded: true, patchUnInstallationSupported: false,
    tags: ['tag1', 'tag2'], bulletinId: 'MS24-001', kbId: 'KB123',
    releaseDate: 1700000000000, downloadSize: 1024, uuid: 'uuid-1',
    missingSystems: 5, installedSystems: 10, updatedAt: 1700000000000,
    createdBy: 1, lastUpdatedByData: { id: 2 },
  }

  const mountComponent = (props = {}) => shallowMount(ListTableRow, {
    props: {
      item,
      index: 0,
      columns: [{ key: 'name' }, { key: 'title' }],
      moduleName: 'patch',
      onRowClick: vi.fn(),
      toggleSelectItem: vi.fn(),
      ...props,
    },
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('renders checkbox column', () => {
    const wrapper = mountComponent()
    expect(wrapper.find('.checkbox').exists()).toBe(true)
  })

  it('applies active-cursor class at correct position', () => {
    const wrapper = mountComponent({ currentCursorPosition: 0 })
    expect(wrapper.find('tr').classes()).toContain('active-cursor')
  })

  it('applies active-item class when selected', () => {
    const wrapper = mountComponent({ selectedItemIds: [1] })
    expect(wrapper.find('tr').classes()).toContain('active-item')
  })

  it('calls onRowClick when row clicked', async () => {
    const onRowClick = vi.fn()
    const wrapper = mountComponent({ onRowClick })
    await wrapper.find('tr').trigger('click')
    expect(onRowClick).toHaveBeenCalledWith(item)
  })

  it('renders displayName for title column', () => {
    const wrapper = mountComponent({ columns: [{ key: 'title' }] })
    expect(wrapper.text()).toContain('Test Patch')
  })

  it('renders kbId or --- for missing', () => {
    const wrapper = mountComponent({ columns: [{ key: 'kbId' }] })
    expect(wrapper.text()).toContain('KB123')
  })

  it('renders superseded as yes/no', () => {
    const wrapper = mountComponent({ columns: [{ key: 'superseded' }] })
    expect(wrapper.text()).toContain('yes')
  })

  it('renders tags joined by comma', () => {
    const wrapper = mountComponent({ columns: [{ key: 'tags' }] })
    expect(wrapper.text()).toContain('tag1, tag2')
  })

  it('renders --- for empty tags', () => {
    const wrapper = mountComponent({
      columns: [{ key: 'tags' }],
      item: { ...item, tags: [] },
    })
    expect(wrapper.text()).toContain('---')
  })

  it('shows Column Slot Missing for unknown key', () => {
    const wrapper = mountComponent({ columns: [{ key: 'unknownColumn' }] })
    expect(wrapper.text()).toContain('Column Slot Missing!')
  })

  it('calls toggleSelectItem when checkbox change is triggered', async () => {
    const toggleSelectItem = vi.fn()
    const wrapper = mountComponent({ toggleSelectItem })
    const checkbox = wrapper.findComponent({ name: 'MCheckbox' })
    await checkbox.vm.$emit('change')
    expect(toggleSelectItem).toHaveBeenCalledWith(item)
  })

  it('applies column width style from columnWidths prop', () => {
    const wrapper = mountComponent({
      columns: [{ key: 'name' }, { key: 'title' }],
      columnWidths: [200, 300],
    })
    const tds = wrapper.findAll('td')
    // First td is checkbox, column tds start at index 1
    const nameTd = tds[1]
    const titleTd = tds[2]
    expect(nameTd.attributes('style')).toContain('width: 200px')
    expect(titleTd.attributes('style')).toContain('width: 300px')
  })

  it('does not apply width style when columnWidths entry is falsy', () => {
    const wrapper = mountComponent({
      columns: [{ key: 'name' }],
      columnWidths: [0],
    })
    const tds = wrapper.findAll('td')
    const nameTd = tds[1]
    expect(nameTd.attributes('style')).toBeFalsy()
  })

  it('checkbox checked state reflects selectedItemIds when item is selected', () => {
    const wrapper = mountComponent({ selectedItemIds: [1] })
    const checkbox = wrapper.findComponent({ name: 'MCheckbox' })
    expect(checkbox.attributes('checked')).toBeTruthy()
  })

  it('checkbox is not checked when item not in selectedItemIds', () => {
    const wrapper = mountComponent({ selectedItemIds: [999] })
    const checkbox = wrapper.findComponent({ name: 'MCheckbox' })
    // When item.id (1) is not in selectedItemIds ([999]), checked evaluates to false
    expect(checkbox.attributes('checked')).toBe('false')
  })
})
