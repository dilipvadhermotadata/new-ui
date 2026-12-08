import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', template: '<div class="company-picker-stub" />' },
}))

const enableMspRef = ref(false)
vi.mock('@/state/msp-config/helpers.js', () => ({
  useMspConfigComputed: () => ({ enableMsp: enableMspRef }),
}))

vi.mock('@/state/technician/helpers.js', () => ({
  useTechnicianComputed: () => ({
    technicianOptions: ref([
      { id: 1, name: 'Alice' },
      { id: 2, name: 'Bob' },
      { id: 3, name: 'Carol' },
    ]),
  }),
}))

vi.mock('@/state/user-group/helpers.js', () => ({
  useUserGroupComputed: () => ({
    technicianGroupsOptions: ref([
      { key: 10, text: 'Group A' },
      { key: 20, text: 'Group B' },
    ]),
  }),
  useUserGroupMethods: () => ({ initUserGroups: vi.fn() }),
}))

vi.mock('../helpers/utils', () => ({
  readPermissions: () => [
    { key: 'public', text: 'Public' },
    { key: 'requester', text: 'Requester' },
  ],
  writePermissions: () => [
    { key: 'all_technician', text: 'All Technicians' },
    { key: 'technician', text: 'Technician' },
  ],
  techReadPermissions: () => [
    { key: 'all_technician', text: 'All Technicians' },
    { key: 'technician', text: 'Technician' },
    { key: 'technician_group', text: 'Technician Group' },
  ],
}))

import FolderForm from '../folder-form.vue'

const baseFolder = () => ({
  name: 'My Folder',
  description: '',
  readPermission: 'public',
  writePermission: 'all_technician',
  techReadPermission: 'all_technician',
  readPermissionTechnicianIds: [],
  writeUsers: [],
})

const mountFolderForm = (folderOverrides = {}, props = {}) => {
  const resetForm = vi.fn()
  return {
    resetForm,
    wrapper: mount(FolderForm, {
      props: {
        folder: { ...baseFolder(), ...folderOverrides },
        resetForm,
        ...props,
      },
    }),
  }
}

beforeEach(() => {
  enableMspRef.value = false
})

describe('FolderForm', () => {
  it('renders without errors', () => {
    const { wrapper } = mountFolderForm()
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes the option lists derived from helpers', () => {
    const { wrapper } = mountFolderForm()
    expect(wrapper.vm.readPermissionOptions.map((o) => o.key)).toEqual(['public', 'requester'])
    expect(wrapper.vm.writePermissionOptions.map((o) => o.key)).toEqual([
      'all_technician',
      'technician',
    ])
    expect(wrapper.vm.techReadPermissionOptions).toHaveLength(3)
  })

  it('hides the company picker when MSP is disabled', () => {
    const { wrapper } = mountFolderForm()
    expect(wrapper.find('.company-picker-stub').exists()).toBe(false)
  })

  it('shows the company picker when MSP is enabled', () => {
    enableMspRef.value = true
    const { wrapper } = mountFolderForm()
    expect(wrapper.find('.company-picker-stub').exists()).toBe(true)
  })

  it('calls resetForm with empty readUsers when readPermission changes', async () => {
    const { wrapper, resetForm } = mountFolderForm()
    resetForm.mockClear()
    wrapper.vm.$props.folder.readPermission = 'requester'
    await wrapper.vm.$nextTick()
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ readUsers: [] })
    )
  })

  it('calls resetForm with mirrored writePermission when techReadPermission changes', async () => {
    const { wrapper, resetForm } = mountFolderForm()
    resetForm.mockClear()
    wrapper.vm.$props.folder.techReadPermission = 'technician'
    await wrapper.vm.$nextTick()
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ writePermission: 'technician' })
    )
  })

  it('calls resetForm with empty writeUsers when writePermission changes and no read technicians', async () => {
    const { wrapper, resetForm } = mountFolderForm()
    resetForm.mockClear()
    wrapper.vm.$props.folder.writePermission = 'technician'
    await wrapper.vm.$nextTick()
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ writeUsers: [] })
    )
  })

  it('calls resetForm with the read technicians as writeUsers when present', async () => {
    const { wrapper, resetForm } = mountFolderForm({
      readPermissionTechnicianIds: [1, 2],
    })
    resetForm.mockClear()
    wrapper.vm.$props.folder.writePermission = 'technician'
    await wrapper.vm.$nextTick()
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ writeUsers: [1, 2] })
    )
  })

  it('handleReadPermissionTechnicianIdsChange computes excluded ids for "technician" mode', () => {
    const { wrapper } = mountFolderForm({
      techReadPermission: 'technician',
      readPermissionTechnicianIds: [1],
    })
    wrapper.vm.handleReadPermissionTechnicianIdsChange()
    // technicianOptions has 1, 2, 3 — selecting 1 excludes 2 and 3
    expect(wrapper.vm.excludedTechnicianWriteUserIds).toEqual([2, 3])
  })

  it('handleReadPermissionTechnicianIdsChange computes visible group ids for "technician_group" mode', () => {
    const { wrapper } = mountFolderForm({
      techReadPermission: 'technician_group',
      readPermissionTechnicianIds: [10],
    })
    wrapper.vm.handleReadPermissionTechnicianIdsChange()
    expect(wrapper.vm.visibleGroupWriteUserIds).toEqual([10])
  })

  it('resetWriteUsers is a no-op when techReadPermission is "all_technician"', () => {
    const { wrapper, resetForm } = mountFolderForm()
    resetForm.mockClear()
    wrapper.vm.resetWriteUsers()
    expect(resetForm).not.toHaveBeenCalled()
  })

  it('resetWriteUsers writes the read technician ids when techRead === writePermission', () => {
    const { wrapper, resetForm } = mountFolderForm({
      techReadPermission: 'technician',
      writePermission: 'technician',
      readPermissionTechnicianIds: [5],
    })
    resetForm.mockClear()
    wrapper.vm.resetWriteUsers()
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ writeUsers: [5] })
    )
  })

  it('on mount with an existing folder.id, resetForm is invoked once with the folder data', () => {
    const resetForm = vi.fn()
    mount(FolderForm, {
      props: {
        folder: { ...baseFolder(), id: 7, writeUsers: [9] },
        resetForm,
      },
    })
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ id: 7, writeUsers: [9] })
    )
  })
})
