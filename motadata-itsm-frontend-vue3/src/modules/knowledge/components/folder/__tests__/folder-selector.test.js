import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@ant-design/icons-vue', () => ({
  SearchOutlined: { name: 'SearchOutlined', template: '<span class="search-outlined-stub" />' },
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: ref(false) }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

vi.mock('@/components/sortable/sortable-list.vue', () => ({
  default: { name: 'SortableList', template: '<div class="sortable-list-stub" />' },
}))

vi.mock('../folder-item.vue', () => ({
  default: { name: 'FolderItem', template: '<div class="folder-item-stub" />' },
}))

vi.mock('../folder-form.vue', () => ({
  default: { name: 'FolderForm', template: '<div class="folder-form-stub" />' },
}))

vi.mock('../folder-api', () => ({
  searchFoldersApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  addFolderApi: vi.fn().mockResolvedValue({ id: 1 }),
  updateFoldersApi: vi.fn().mockResolvedValue({}),
  updateFolderApi: vi.fn().mockResolvedValue({ id: 1 }),
  removeFolderApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/constants', () => ({
  default: { KNOWLEDGE: 'knowledge' },
}))

vi.mock('@utils/keyevents', () => ({
  keyEvents: { ENTER: 'Enter' },
}))

import FolderSelector from '../folder-selector.vue'
import {
  searchFoldersApi,
  addFolderApi,
  updateFolderApi,
  updateFoldersApi,
  removeFolderApi,
} from '../folder-api'

beforeEach(() => {
  vi.clearAllMocks()
  searchFoldersApi.mockResolvedValue({ items: [], total: 0 })
  addFolderApi.mockResolvedValue({ id: 1 })
  updateFolderApi.mockResolvedValue({ id: 1 })
  removeFolderApi.mockResolvedValue({})
})

describe('FolderSelector', () => {
  it('renders without errors', () => {
    const wrapper = mount(FolderSelector)
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes editFolder via defineExpose, delegating to the crud container ref', () => {
    const wrapper = mount(FolderSelector)
    const editItem = vi.fn()
    wrapper.vm.folderListRef = { editItem }
    wrapper.vm.editFolder({ id: 1 })
    expect(editItem).toHaveBeenCalledWith({ id: 1 })
  })

  it('setActiveFolder emits "change" with the folder', () => {
    const wrapper = mount(FolderSelector)
    wrapper.vm.setActiveFolder({ id: 7 })
    expect(wrapper.emitted('change')[0]).toEqual([{ id: 7 }])
  })

  it('handleItemSubmitted emits "change" only when the submitted item matches the current selection', () => {
    const wrapper = mount(FolderSelector, { props: { value: { id: 5 } } })
    wrapper.vm.handleItemSubmitted({ id: 5, name: 'updated' })
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0]).toEqual([{ id: 5, name: 'updated' }])
  })

  it('handleItemSubmitted does NOT emit "change" when the ids differ', () => {
    const wrapper = mount(FolderSelector, { props: { value: { id: 5 } } })
    wrapper.vm.handleItemSubmitted({ id: 99 })
    expect(wrapper.emitted('change')).toBeFalsy()
  })

  it('getFolders calls searchFoldersApi with the current query and emits folders-loaded', async () => {
    searchFoldersApi.mockResolvedValueOnce({ items: [{ id: 1 }], total: 1 })
    const wrapper = mount(FolderSelector)
    wrapper.vm.query = 'foo'
    const result = await wrapper.vm.getFolders(20, 0)
    expect(searchFoldersApi).toHaveBeenCalledWith(
      'knowledge',
      { name: 'foo', publicOnly: false },
      20,
      0
    )
    expect(result.items).toHaveLength(1)
    expect(wrapper.emitted('folders-loaded')[0][0].items).toHaveLength(1)
  })

  it('createFn calls addFolderApi with prepared data (writeUsers cleared for all_technician)', async () => {
    const wrapper = mount(FolderSelector)
    await wrapper.vm.createFn({
      name: 'New',
      writePermission: 'all_technician',
      writeUsers: [1, 2],
      techReadPermission: 'technician',
      readPermissionTechnicianIds: [3],
    })
    expect(addFolderApi).toHaveBeenCalledWith(
      'knowledge',
      expect.objectContaining({ writeUsers: [], readPermissionTechnicianIds: [3] })
    )
  })

  it('createFn keeps writeUsers when writePermission is not all_technician', async () => {
    const wrapper = mount(FolderSelector)
    await wrapper.vm.createFn({
      name: 'New',
      writePermission: 'technician',
      writeUsers: [9],
      techReadPermission: 'all_technician',
      readPermissionTechnicianIds: [3],
    })
    // techReadPermission === all_technician → readPermissionTechnicianIds cleared
    expect(addFolderApi).toHaveBeenCalledWith(
      'knowledge',
      expect.objectContaining({ writeUsers: [9], readPermissionTechnicianIds: [] })
    )
  })

  it('updateFn calls updateFolderApi with prepared data', async () => {
    const wrapper = mount(FolderSelector)
    await wrapper.vm.updateFn({ id: 5, name: 'X', writePermission: 'all_technician' })
    expect(updateFolderApi).toHaveBeenCalled()
  })

  it('removeFn calls removeFolderApi and emits change(null)', async () => {
    const wrapper = mount(FolderSelector)
    await wrapper.vm.removeFn({ id: 7 })
    expect(removeFolderApi).toHaveBeenCalledWith('knowledge', 7)
    expect(wrapper.emitted('change')[0]).toEqual([null])
  })

  it('handleRemoveFolder calls remove and replaces with the trash folder if found', async () => {
    searchFoldersApi.mockResolvedValueOnce({ items: [{ id: 99, isTrash: true }] })
    const wrapper = mount(FolderSelector)
    const removeFn = vi.fn().mockResolvedValue()
    const replaceFn = vi.fn()
    await wrapper.vm.handleRemoveFolder({ id: 1 }, removeFn, replaceFn)
    expect(removeFn).toHaveBeenCalledWith({ id: 1 })
    expect(replaceFn).toHaveBeenCalledWith({ id: 99, isTrash: true })
  })

  it('handleRemoveFolder skips replace when no trash folder is found', async () => {
    searchFoldersApi.mockResolvedValueOnce({ items: [] })
    const wrapper = mount(FolderSelector)
    const removeFn = vi.fn().mockResolvedValue()
    const replaceFn = vi.fn()
    await wrapper.vm.handleRemoveFolder({ id: 1 }, removeFn, replaceFn)
    expect(replaceFn).not.toHaveBeenCalled()
  })

  it('handleKeyDown invokes the callback for Enter key', () => {
    const wrapper = mount(FolderSelector)
    const cb = vi.fn()
    const event = new KeyboardEvent('keydown', { key: 'Enter' })
    Object.defineProperty(event, 'preventDefault', { value: vi.fn() })
    wrapper.vm.handleKeyDown(event, cb)
    expect(cb).toHaveBeenCalled()
  })

  it('handleKeyDown ignores non-Enter keys', () => {
    const wrapper = mount(FolderSelector)
    const cb = vi.fn()
    const event = new KeyboardEvent('keydown', { key: 'Escape' })
    wrapper.vm.handleKeyDown(event, cb)
    expect(cb).not.toHaveBeenCalled()
  })

  it('handleKeyDown defaults the callback to a no-op when none is provided', () => {
    const wrapper = mount(FolderSelector)
    expect(() =>
      wrapper.vm.handleKeyDown(new KeyboardEvent('keydown', { key: 'Enter' }))
    ).not.toThrow()
  })

  it('handleBulkUpdate replaces items, builds order map and calls the bulk update API', async () => {
    const wrapper = mount(FolderSelector)
    const replaceAllItems = vi.fn()
    await wrapper.vm.handleBulkUpdate(
      {
        items: [{ id: 1 }, { id: 2 }],
        updatedItems: [{ id: 2 }],
        oldData: [{ id: 2 }, { id: 1 }],
      },
      replaceAllItems
    )
    expect(replaceAllItems).toHaveBeenCalledWith([{ id: 1 }, { id: 2 }])
    expect(updateFoldersApi).toHaveBeenCalledWith('knowledge', [
      expect.objectContaining({ id: 2, order: 2 }),
    ])
  })

  it('handleBulkUpdate rolls back to oldData when the bulk update API rejects', async () => {
    updateFoldersApi.mockRejectedValueOnce(new Error('boom'))
    const wrapper = mount(FolderSelector)
    const replaceAllItems = vi.fn()
    await wrapper.vm.handleBulkUpdate(
      {
        items: [{ id: 1 }, { id: 2 }],
        updatedItems: [{ id: 1 }],
        oldData: [{ id: 2 }, { id: 1 }],
      },
      replaceAllItems
    )
    // First call: fresh items; second call: rollback
    expect(replaceAllItems).toHaveBeenCalledTimes(2)
    expect(replaceAllItems.mock.calls[1][0]).toEqual([{ id: 2 }, { id: 1 }])
  })
})
