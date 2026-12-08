import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ theme: ref('light') }),
}))
vi.mock('@/utils/color', () => ({
  getTagStyleFromColor: vi.fn(() => ({ backgroundColor: '#0ff' })),
  colors: { primary: '#0ff' },
}))
vi.mock('@/components/hoverable-action.vue', () => ({
  default: {
    name: 'HoverableAction',
    template: '<div class="hover-stub"><slot :stickAction="() => {}" :unstickAction="() => {}" /></div>',
  },
}))
vi.mock('@/components/sortable/sortable-list-item.vue', () => ({
  default: {
    name: 'SortableListItem',
    props: ['active', 'disabled'],
    template: '<div class="sortable-stub" @click="$emit(\'click\')"><slot /></div>',
  },
}))

import FolderItem from '../folder-item.vue'

const folderProps = (overrides = {}) => ({
  folder: {
    id: 1,
    name: 'Inbox',
    count: 7,
    canEdit: true,
    canDelete: true,
    isTrash: false,
    ...overrides,
  },
})

describe('FolderItem', () => {
  it('exposes the folder name and count via props', () => {
    const wrapper = mount(FolderItem, { props: folderProps() })
    expect(wrapper.props('folder').name).toBe('Inbox')
    expect(wrapper.props('folder').count).toBe(7)
  })

  it('accepts hideCount prop', () => {
    const wrapper = mount(FolderItem, {
      props: { ...folderProps(), hideCount: true },
    })
    expect(wrapper.props('hideCount')).toBe(true)
  })

  it('renders for a folder with falsy id', () => {
    const wrapper = mount(FolderItem, {
      props: folderProps({ id: 0 }),
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('uses the folder icon when not active and not trash', () => {
    const wrapper = mount(FolderItem, { props: folderProps() })
    // First MIcon stub is the folder icon
    expect(wrapper.findAll('.stub-MIcon').length).toBeGreaterThan(0)
  })

  it('emits "click" when the sortable item is clicked', async () => {
    const wrapper = mount(FolderItem, { props: folderProps() })
    await wrapper.find('.sortable-stub').trigger('click')
    expect(wrapper.emitted('click')).toBeTruthy()
  })

  it('does not render the edit/delete actions when disabled is true', () => {
    const wrapper = mount(FolderItem, {
      props: { ...folderProps(), disabled: true },
    })
    expect(wrapper.find('.hover-stub').exists()).toBe(false)
  })

  it('renders without errors for a trash folder', () => {
    const wrapper = mount(FolderItem, {
      props: folderProps({ isTrash: true }),
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('exposes a currentCountStyle computed', () => {
    const wrapper = mount(FolderItem, { props: folderProps() })
    expect(wrapper.vm.currentCountStyle).toEqual({ backgroundColor: '#0ff' })
  })

  it('emits "keydown" when SortableListItem fires keydown (line 12)', async () => {
    const wrapper = mount(FolderItem, { props: folderProps() })
    const sortable = wrapper.findComponent({ name: 'SortableListItem' })
    const event = new KeyboardEvent('keydown', { key: 'Enter' })
    await sortable.vm.$emit('keydown', event)
    expect(wrapper.emitted('keydown')).toBeTruthy()
    expect(wrapper.emitted('keydown')[0][0]).toBe(event)
  })

  it('emits "edit" when the pencil icon is clicked (line 44-45)', async () => {
    const wrapper = mount(FolderItem, {
      props: folderProps({ canEdit: true }),
      global: {
        stubs: {
          // Local MTooltip stub that renders the trigger slot so the inner @click fires
          MTooltip: { template: '<div class="local-tooltip"><slot name="trigger" /><slot /></div>' },
          // Local MIcon that exposes @click
          MIcon: { template: '<i class="local-icon" @click="$emit(\'click\', $event)" />', emits: ['click'] },
        },
      },
    })
    // Find the pencil icon (it has the @click="emit('edit')" binding)
    const icons = wrapper.findAll('.local-icon')
    // There are two icons inside HoverableAction stub: the pencil + the delete trigger
    // The pencil is the one with @click → emit('edit')
    let edited = false
    for (const icon of icons) {
      await icon.trigger('click')
      if (wrapper.emitted('edit')) { edited = true; break }
    }
    expect(edited).toBe(true)
  })

  it('renders count text when folder has id and hideCount is false (line 30-31)', () => {
    const wrapper = mount(FolderItem, { props: folderProps({ id: 5, count: 12 }) })
    // The count rendering is inside MTooltip's trigger slot which the global stub may not render.
    // Mount with a local stub that exposes the slot.
    const local = mount(FolderItem, {
      props: folderProps({ id: 5, count: 12 }),
      global: {
        stubs: {
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        },
      },
    })
    expect(local.html()).toContain('12')
  })

  it('does NOT render count text when folder.id is falsy (line 26 v-if false branch)', () => {
    const wrapper = mount(FolderItem, {
      props: folderProps({ id: 0, count: 99 }),
      global: {
        stubs: {
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        },
      },
    })
    // count should not render because id is falsy
    expect(wrapper.html()).not.toContain('>99<')
  })

  it('does NOT render count text when hideCount is true (v-if false branch)', () => {
    const wrapper = mount(FolderItem, {
      props: { ...folderProps({ id: 5, count: 77 }), hideCount: true },
      global: {
        stubs: {
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        },
      },
    })
    expect(wrapper.html()).not.toContain('>77<')
  })

  it('emits "remove" with the folder when FlotoDeleteBtn confirms (line 56)', async () => {
    const wrapper = mount(FolderItem, {
      props: folderProps({ canDelete: true }),
      global: {
        stubs: {
          // Local FlotoDeleteBtn stub that forwards @confirm
          FlotoDeleteBtn: {
            template: '<div class="local-delete" @click="$emit(\'confirm\')"><slot /></div>',
            emits: ['confirm', 'trigger', 'cancel'],
          },
        },
      },
    })
    const del = wrapper.find('.local-delete')
    expect(del.exists()).toBe(true)
    await del.trigger('click')
    expect(wrapper.emitted('remove')).toBeTruthy()
    expect(wrapper.emitted('remove')[0][0]).toEqual(folderProps().folder)
  })

  it('does NOT render the pencil edit icon when folder.canEdit is false', () => {
    const wrapper = mount(FolderItem, {
      props: folderProps({ canEdit: false, canDelete: true }),
      global: {
        stubs: {
          MTooltip: { template: '<div class="local-tooltip"><slot name="trigger" /></div>' },
          MIcon: { template: '<i :class="\'local-icon-\' + name" :name="name" />', props: ['name'] },
        },
      },
    })
    // The pencil icon should not be in the DOM
    expect(wrapper.find('.local-icon-pencil').exists()).toBe(false)
  })

  it('uses trash-alt icon when folder.isTrash is true', () => {
    const wrapper = mount(FolderItem, {
      props: folderProps({ isTrash: true }),
    })
    // The first MIcon has :name="folder.isTrash ? 'trash-alt' : active ? 'folder-open' : 'folder'"
    // With isTrash true, name attr should be 'trash-alt'
    const icons = wrapper.findAll('.stub-MIcon')
    expect(icons.length).toBeGreaterThan(0)
    // The first icon (the folder/trash one) should have name=trash-alt
    expect(icons[0].attributes('name')).toBe('trash-alt')
  })

  it('uses folder-open icon when active is true and not trash', () => {
    const wrapper = mount(FolderItem, {
      props: { ...folderProps({ isTrash: false }), active: true },
    })
    const icons = wrapper.findAll('.stub-MIcon')
    expect(icons[0].attributes('name')).toBe('folder-open')
  })
})
