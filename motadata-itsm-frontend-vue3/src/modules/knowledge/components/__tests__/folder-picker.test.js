import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('../folder/folder-api', () => ({
  searchFoldersApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))
vi.mock('@/constants', () => ({
  default: { KNOWLEDGE: 'knowledge' },
}))

import FolderPicker from '../folder-picker.vue'
import { searchFoldersApi } from '../folder/folder-api'

beforeEach(() => {
  vi.clearAllMocks()
  searchFoldersApi.mockResolvedValue({ items: [], total: 0 })
})

describe('FolderPicker', () => {
  it('renders the FlotoDropdownPicker', () => {
    const wrapper = mount(FolderPicker)
    expect(wrapper.find('.stub-FlotoDropdownPicker').exists()).toBe(true)
  })

  it('uses modelValue when provided', () => {
    const wrapper = mount(FolderPicker, { props: { modelValue: 5 } })
    expect(wrapper.vm.currentValue).toBe(5)
  })

  it('falls back to legacy "value" prop when modelValue is undefined', () => {
    const wrapper = mount(FolderPicker, { props: { value: 10 } })
    expect(wrapper.vm.currentValue).toBe(10)
  })

  it('transformFolder filters out trash and maps id/name to key/text', () => {
    const wrapper = mount(FolderPicker)
    const result = wrapper.vm.transformFolder({
      items: [
        { id: 1, name: 'A', isTrash: false },
        { id: 2, name: 'Trash', isTrash: true },
        { id: 3, name: 'B' },
      ],
    })
    expect(result).toEqual([
      { key: 1, text: 'A' },
      { key: 3, text: 'B' },
    ])
  })

  it('handleChange emits both update:modelValue and change', () => {
    const wrapper = mount(FolderPicker)
    wrapper.vm.handleChange(7)
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([7])
    expect(wrapper.emitted('change')[0]).toEqual([7])
  })

  it('searchFolders calls API with name + selectedName when no current value', async () => {
    const wrapper = mount(FolderPicker)
    await wrapper.vm.searchFolders('foo', [{ text: 'a' }, { text: 'b' }])
    expect(searchFoldersApi).toHaveBeenCalledWith('knowledge', {
      name: 'foo',
      selectedName: ['a', 'b'],
    })
  })

  it('searchFolders calls API with ids and archived param when modelValue is set and not dirty', async () => {
    searchFoldersApi.mockResolvedValueOnce({ items: [{ id: 5 }], total: 1 })
    const wrapper = mount(FolderPicker, { props: { modelValue: 5 } })
    await wrapper.vm.searchFolders('', [])
    expect(searchFoldersApi).toHaveBeenCalledWith(
      'knowledge',
      { ids: [5] },
      1,
      0,
      { archived: true }
    )
  })

  it('searchFolders wraps single id in an array', async () => {
    const wrapper = mount(FolderPicker, { props: { modelValue: 8 } })
    await wrapper.vm.searchFolders('', [])
    expect(searchFoldersApi.mock.calls[0][1].ids).toEqual([8])
  })

  it('searchFolders preserves array modelValue', async () => {
    const wrapper = mount(FolderPicker, { props: { modelValue: [1, 2] } })
    await wrapper.vm.searchFolders('', [])
    expect(searchFoldersApi.mock.calls[0][1].ids).toEqual([1, 2])
  })

  it('searchFolders merges previously-selected options with new search results, deduping by id', async () => {
    const wrapper = mount(FolderPicker, { props: { modelValue: 5 } })

    // First call: hydrates selectedValueOptions with current selection
    searchFoldersApi.mockResolvedValueOnce({ items: [{ id: 5, name: 'Selected' }] })
    await wrapper.vm.searchFolders('', [])

    // Second call: returns a fresh search list including the same id 5
    searchFoldersApi.mockResolvedValueOnce({
      items: [
        { id: 5, name: 'Selected' },
        { id: 6, name: 'Other' },
      ],
    })
    const result = await wrapper.vm.searchFolders('foo', [])
    // Result should NOT contain id=5 from new fetch (deduped) but should re-append the cached one
    const ids = result.items.map((i) => i.id)
    expect(ids.filter((id) => id === 5)).toHaveLength(1)
    expect(ids).toContain(6)
  })
})
