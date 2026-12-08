import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

const portalRef = ref(false)
vi.mock('@/state/auth/helpers.js', () => ({
  useAuthComputed: () => ({ isPortalLogin: portalRef }),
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
}))

import FolderDetail from '../folder-detail.vue'

const baseProps = {
  folder: {
    id: 1,
    name: 'Inbox',
    description: 'A folder',
    readPermission: 'public',
    writePermission: 'all_technician',
    isTrash: false,
  },
}

beforeEach(() => {
  portalRef.value = false
})

describe('FolderDetail', () => {
  it('renders the folder name and description', () => {
    const wrapper = mount(FolderDetail, { props: baseProps })
    expect(wrapper.text()).toContain('Inbox')
    expect(wrapper.text()).toContain('A folder')
  })

  it('shows the edit button when not portal login and not trash', () => {
    const wrapper = mount(FolderDetail, { props: baseProps })
    expect(wrapper.find('.stub-MButton').exists()).toBe(true)
  })

  it('hides the edit button for portal login', () => {
    portalRef.value = true
    const wrapper = mount(FolderDetail, { props: baseProps })
    expect(wrapper.find('.stub-MButton').exists()).toBe(false)
  })

  it('hides the edit button for trash folders', () => {
    const wrapper = mount(FolderDetail, {
      props: { folder: { ...baseProps.folder, isTrash: true } },
    })
    expect(wrapper.find('.stub-MButton').exists()).toBe(false)
  })

  it('emits "edit" when the edit button is clicked', async () => {
    const wrapper = mount(FolderDetail, { props: baseProps })
    await wrapper.find('.stub-MButton').trigger('click')
    expect(wrapper.emitted('edit')).toHaveLength(1)
  })

  it('hides the read/write permissions block for portal login', () => {
    portalRef.value = true
    const wrapper = mount(FolderDetail, { props: baseProps })
    expect(wrapper.text()).not.toContain('read_permission')
  })

  it('readPermission computed maps the key to its text', () => {
    const wrapper = mount(FolderDetail, { props: baseProps })
    expect(wrapper.vm.readPermission).toBe('Public')
  })

  it('writePermission computed maps the key to its text', () => {
    const wrapper = mount(FolderDetail, { props: baseProps })
    expect(wrapper.vm.writePermission).toBe('All Technicians')
  })

  it('readPermission/writePermission are undefined when the key is unknown', () => {
    const wrapper = mount(FolderDetail, {
      props: { folder: { ...baseProps.folder, readPermission: 'nope', writePermission: 'nope' } },
    })
    expect(wrapper.vm.readPermission).toBeUndefined()
    expect(wrapper.vm.writePermission).toBeUndefined()
  })
})
