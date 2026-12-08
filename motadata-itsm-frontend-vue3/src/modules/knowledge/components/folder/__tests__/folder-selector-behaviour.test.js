import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref, defineComponent, h } from 'vue'
import { crudContainerStub } from '@tests/helpers/slot-stub'

const ctl = vi.hoisted(() => ({ portal: null }))

vi.mock('@ant-design/icons-vue', () => ({
  SearchOutlined: { name: 'SearchOutlined', render: () => null },
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: ctl.portal }),
}))
vi.mock('vue-router', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('../folder-api', () => ({
  searchFoldersApi: vi.fn(),
  addFolderApi: vi.fn(),
  updateFoldersApi: vi.fn(),
  updateFolderApi: vi.fn(),
  removeFolderApi: vi.fn(),
}))

const { SortableList, FolderItem, FolderForm, MInput } = await vi.hoisted(async () => {
  const { defineComponent, h } = await import('vue')
  return {
    SortableList: defineComponent({
      name: 'SortableList',
      props: ['modelValue', 'disabled'],
      emits: ['update'],
      setup:
        (p, { slots }) =>
        () =>
          h(
            'ul',
            { class: 'sortable' },
            (p.modelValue || []).map((item) => slots.item?.({ item }))
          ),
    }),
    FolderItem: defineComponent({
      name: 'FolderItem',
      props: ['folder', 'active', 'disabled', 'hideCount'],
      emits: ['click', 'keydown', 'edit', 'remove'],
      setup: (p) => () => h('li', { class: 'folder-item' }, p.folder?.name),
    }),
    FolderForm: defineComponent({
      name: 'FolderForm',
      props: ['folder', 'disabled', 'resetForm'],
      setup: () => () => h('div', { class: 'folder-form' }),
    }),
    MInput: defineComponent({
      name: 'MInput',
      props: ['modelValue', 'placeholder'],
      emits: ['update:modelValue', 'enterKey'],
      setup:
        (_, { slots }) =>
        () =>
          h('input', { class: 'q' }, slots.suffix?.()),
    }),
  }
})
vi.mock('@/components/sortable/sortable-list.vue', () => ({ default: SortableList }))
vi.mock('../folder-item.vue', () => ({ default: FolderItem }))
vi.mock('../folder-form.vue', () => ({ default: FolderForm }))

import FolderSelector from '../folder-selector.vue'
import {
  searchFoldersApi,
  addFolderApi,
  updateFolderApi,
  updateFoldersApi,
  removeFolderApi,
} from '../folder-api'

const FOLDERS = [
  { id: 1, name: 'Docs' },
  { id: 2, name: 'HR' },
  { id: 9, name: 'Trash', isTrash: true },
]
const wrappers = []
let errors

beforeEach(() => {
  ctl.portal = ref(false)
  errors = []
  searchFoldersApi.mockReset().mockResolvedValue({ items: [], total: 0 })
  addFolderApi.mockReset().mockResolvedValue({ id: 1 })
  updateFolderApi.mockReset().mockResolvedValue({ id: 1 })
  updateFoldersApi.mockReset().mockResolvedValue({})
  removeFolderApi.mockReset().mockResolvedValue({})
})
afterEach(() => {
  wrappers.splice(0).forEach((w) => w.unmount())
  expect(errors).toEqual([])
})

function mountCmp(props = {}, crudOpts = {}) {
  const crud = crudContainerStub({ items: FOLDERS.map((f) => ({ ...f })), ...crudOpts })
  const w = mount(FolderSelector, {
    props,
    global: {
      config: { errorHandler: (e) => errors.push(e) },
      stubs: { FlotoCrudContainer: crud.stub, MInput },
    },
  })
  wrappers.push(w)
  return { w, crud }
}
const items = (w) => w.findAllComponents(FolderItem)

describe('FolderSelector behaviour', () => {
  describe('list rendering', () => {
    it('renders All Folders, the sortable folders (not trash) and a trash row', () => {
      const { w } = mountCmp()
      expect(items(w).map((i) => i.props('folder').name)).toEqual([
        'all_folder',
        'Docs',
        'HR',
        'Trash',
      ])
    })

    it('marks the folder that matches the value as active', () => {
      const { w } = mountCmp({ value: { id: 2 } })
      expect(items(w).map((i) => i.props('active'))).toEqual([false, false, true, false])
    })

    it('marks All Folders active for id 0 and Trash active when it is selected', () => {
      expect(items(mountCmp({ value: { id: 0 } }).w)[0].props('active')).toBe(true)
      expect(
        items(mountCmp({ value: { id: 9 } }).w)
          .at(-1)
          .props('active')
      ).toBe(true)
    })

    it('hides the trash row, create button and drag sorting for read-only mode', () => {
      const { w } = mountCmp({ disabled: true })
      expect(items(w).map((i) => i.props('folder').name)).toEqual(['all_folder', 'Docs', 'HR'])
      expect(w.findComponent(SortableList).props('disabled')).toBe(true)
      expect(w.find('[data-slot="add-controls"] .stub-MButton').exists()).toBe(false)
    })

    it('passes hide-count and disabled down to folder rows', () => {
      const { w } = mountCmp({ hideCount: true, disabled: true })
      expect(items(w)[1].props()).toMatchObject({ hideCount: true, disabled: true })
    })

    it('replaces missing trash rows with nothing to render but still draws the row for editors', () => {
      const { w } = mountCmp({}, { items: [{ id: 1, name: 'Docs' }] })
      expect(items(w).map((i) => i.props('folder')?.name)).toEqual([
        'all_folder',
        'Docs',
        undefined,
      ])
    })
  })

  describe('selection', () => {
    it('clicking rows emits change with the folder, id 0 for All Folders', async () => {
      const { w } = mountCmp()
      await items(w)[0].vm.$emit('click')
      await items(w)[1].vm.$emit('click')
      await items(w).at(-1).vm.$emit('click')
      expect(w.emitted('change')).toEqual([[{ id: 0 }], [{ id: 1, name: 'Docs' }], [FOLDERS[2]]])
    })

    it.each([
      ['Enter', true],
      ['Escape', false],
    ])('keydown %s selects the folder: %s', async (key, selects) => {
      const { w } = mountCmp()
      const ev = new KeyboardEvent('keydown', { key, cancelable: true })
      await items(w)[1].vm.$emit('keydown', ev)
      await items(w)[0].vm.$emit('keydown', ev)
      await items(w).at(-1).vm.$emit('keydown', ev)
      expect(w.emitted('change')?.length ?? 0).toBe(selects ? 3 : 0)
      expect(ev.defaultPrevented).toBe(selects)
    })

    it('ignores keydown events that are not keyboard events', async () => {
      const { w } = mountCmp()
      await items(w)[1].vm.$emit('keydown', { key: 'Enter' })
      expect(w.emitted('change')).toBeUndefined()
    })
  })

  describe('toolbar', () => {
    it('create button starts the create form', async () => {
      const { w, crud } = mountCmp()
      await w.find('[data-slot="add-controls"] .stub-MButton').trigger('click')
      expect(crud.spies.create).toHaveBeenCalled()
    })

    it('pressing enter in the search box refreshes the list', async () => {
      const { w, crud } = mountCmp()
      await w.findComponent(MInput).vm.$emit('enterKey')
      expect(crud.spies.refreshList).toHaveBeenCalled()
    })

    it('typed search text is sent with the next fetch', async () => {
      const { w } = mountCmp()
      await w.findComponent(MInput).vm.$emit('update:modelValue', 'hr')
      await w.vm.getFolders(10, 0)
      expect(searchFoldersApi).toHaveBeenCalledWith(
        'knowledge',
        { name: 'hr', publicOnly: false },
        10,
        0
      )
    })

    it('portal users only fetch public folders', async () => {
      ctl.portal = ref(true)
      const { w } = mountCmp()
      await w.vm.getFolders(10, 0)
      expect(searchFoldersApi.mock.calls[0][1].publicOnly).toBe(true)
    })
  })

  describe('form slots', () => {
    const editing = { id: 4, name: 'HR' }

    it('shows edit title, update label and the folder form for an existing folder', () => {
      const { w } = mountCmp({}, { editingItem: editing })
      expect(w.find('[data-slot="form-header"]').text()).toBe('edit_folder')
      expect(w.find('[data-slot="form-actions"]').text()).toContain('update')
      expect(w.findComponent(FolderForm).props('folder')).toEqual(editing)
      expect(w.findComponent(FolderForm).props('disabled')).toBe(false)
    })

    it('shows add title for a new folder', () => {
      const { w } = mountCmp({}, { editingItem: { name: '' } })
      expect(w.find('[data-slot="form-header"]').text()).toBe('add_folder')
      expect(w.find('[data-slot="form-actions"]').text()).toContain('add')
    })

    it('locks the form for the Trash folder', () => {
      const { w } = mountCmp({}, { editingItem: { id: 9, name: 'Trash' } })
      expect(w.findComponent(FolderForm).props('disabled')).toBe(true)
    })

    it('submit and cancel buttons call the container callbacks', async () => {
      const { w, crud } = mountCmp({}, { editingItem: editing })
      const [submit, cancel] = w.findAll('[data-slot="form-actions"] .stub-MButton')
      await submit.trigger('click')
      await cancel.trigger('click')
      expect(crud.spies.submit).toHaveBeenCalled()
      expect(crud.spies.cancel).toHaveBeenCalled()
    })

    it('has no form header when read-only', () => {
      const { w } = mountCmp({ disabled: true }, { editingItem: editing })
      expect(w.find('[data-slot="form-header"]').exists()).toBe(false)
    })
  })

  describe('row actions', () => {
    it('edit on a folder and on the trash row call the container edit', async () => {
      const { w, crud } = mountCmp()
      await items(w)[1].vm.$emit('edit')
      await items(w).at(-1).vm.$emit('edit')
      expect(crud.spies.edit).toHaveBeenNthCalledWith(1, FOLDERS[0])
      expect(crud.spies.edit).toHaveBeenNthCalledWith(2, FOLDERS[2])
    })

    it('removing a folder deletes it then swaps in the refreshed trash folder', async () => {
      searchFoldersApi.mockResolvedValue({ items: [{ id: 9, isTrash: true, count: 3 }] })
      const { w, crud } = mountCmp()
      await items(w)[1].vm.$emit('remove')
      await flushPromises()
      expect(crud.spies.remove).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }))
      expect(searchFoldersApi).toHaveBeenCalledWith('knowledge', {}, 1)
      expect(crud.spies.replaceItem).toHaveBeenCalledWith({ id: 9, isTrash: true, count: 3 })
    })
  })

  describe('persistence callbacks', () => {
    it.each([
      ['createFn', addFolderApi],
      ['updateFn', updateFolderApi],
    ])(
      '%s strips write users and tech readers when permission is all technicians',
      async (fn, api) => {
        const { w } = mountCmp()
        await w.vm[fn]({
          id: 1,
          writePermission: 'all_technician',
          writeUsers: [1],
          techReadPermission: 'all_technician',
          readPermissionTechnicianIds: [2],
        })
        expect(api).toHaveBeenCalledWith('knowledge', {
          id: 1,
          writePermission: 'all_technician',
          writeUsers: [],
          techReadPermission: 'all_technician',
          readPermissionTechnicianIds: [],
        })
      }
    )

    it('updateFn resolves with the saved folder', async () => {
      updateFolderApi.mockResolvedValue({ id: 4, name: 'saved' })
      const { w } = mountCmp()
      expect(await w.vm.updateFn({ id: 4 })).toEqual({ id: 4, name: 'saved' })
    })

    it('removeFn deletes by id and clears the selection', async () => {
      const { w } = mountCmp()
      await w.vm.removeFn({ id: 3 })
      expect(removeFolderApi).toHaveBeenCalledWith('knowledge', 3)
      expect(w.emitted('change')).toEqual([[null]])
    })

    it('a submitted folder re-emits only when it is the selected one', () => {
      const { w } = mountCmp({ value: { id: 1 } })
      w.vm.handleItemSubmitted({ id: 2 })
      expect(w.emitted('change')).toBeUndefined()
      w.vm.handleItemSubmitted({ id: 1, name: 'renamed' })
      expect(w.emitted('change')).toEqual([[{ id: 1, name: 'renamed' }]])
    })

    it('handles a submitted folder when nothing is selected', () => {
      const { w } = mountCmp()
      w.vm.handleItemSubmitted({ id: 1 })
      expect(w.emitted('change')).toBeUndefined()
    })
  })

  describe('drag sorting', () => {
    const event = () => ({
      items: [{ id: 2 }, { id: 1 }, { id: 3 }],
      updatedItems: [{ id: 2 }, { id: 1 }],
      oldData: [{ id: 1 }, { id: 2 }, { id: 3 }],
    })

    it('saves the new order for moved folders only and keeps the optimistic list', async () => {
      const { w, crud } = mountCmp()
      const ev = event()
      await w.findComponent(SortableList).vm.$emit('update', ev)
      await flushPromises()
      expect(crud.spies.replaceAllItems).toHaveBeenCalledTimes(1)
      expect(crud.spies.replaceAllItems).toHaveBeenCalledWith(ev.items)
      expect(updateFoldersApi).toHaveBeenCalledWith('knowledge', [
        { id: 2, order: 1 },
        { id: 1, order: 2 },
      ])
    })

    it('rolls the list back when the save fails', async () => {
      updateFoldersApi.mockRejectedValue(new Error('x'))
      const { w, crud } = mountCmp()
      const ev = event()
      await w.findComponent(SortableList).vm.$emit('update', ev)
      await flushPromises()
      expect(crud.spies.replaceAllItems).toHaveBeenLastCalledWith(ev.oldData)
    })
  })

  describe('loading', () => {
    it('re-emits loaded folders to the parent', async () => {
      searchFoldersApi.mockResolvedValue({ items: FOLDERS, total: 3 })
      const { w } = mountCmp()
      await w.vm.getFolders(5, 0)
      expect(w.emitted('folders-loaded')[0][0].total).toBe(3)
    })

    it('editFolder forwards to the container and tolerates a missing container', () => {
      const { w, crud } = mountCmp()
      w.vm.editFolder({ id: 2 })
      expect(crud.exposed.editItem).toHaveBeenCalledWith({ id: 2 })
      w.vm.folderListRef = null
      expect(() => w.vm.editFolder({ id: 2 })).not.toThrow()
    })
  })
})
