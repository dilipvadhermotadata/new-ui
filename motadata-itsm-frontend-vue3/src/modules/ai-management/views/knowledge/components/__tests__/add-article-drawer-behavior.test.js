import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  searchFolders: vi.fn(),
  searchKnowledge: vi.fn(),
  addApi: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/state/modulesStore', () => ({ useModulesStore: () => ({}) }))
vi.mock('@/modules/ai-management/ai-management-api', () => ({
  addKbArticlesToAiKnowledgeSetApi: mocks.addApi,
}))
vi.mock('@/modules/knowledge/components/folder/folder-api', () => ({
  searchFoldersApi: mocks.searchFolders,
}))
vi.mock('@/modules/knowledge/knowledge-api', () => ({ searchKnowledgeApi: mocks.searchKnowledge }))

import AddArticleDrawer from '../add-article-drawer.vue'

const slots = ['default', 'title', 'footer']
const DrawerStub = {
  name: 'MDrawer',
  props: ['visible'],
  emits: ['update:visible', 'close'],
  template: `<div class="drawer">${slots.map((s) => `<slot name="${s}" />`).join('')}</div>`,
}
const CheckboxStub = {
  name: 'MCheckbox',
  props: ['checked', 'indeterminate', 'disabled'],
  emits: ['update:checked'],
  template:
    '<input type="checkbox" class="cb" :disabled="disabled" :data-ind="indeterminate" :checked="checked" @change="$emit(\'update:checked\', $event.target.checked)" @click.stop />',
}
const PanelStub = {
  name: 'MCollapsePanel',
  template: '<section class="panel"><slot name="header" /><slot /></section>',
}
const CollapseStub = {
  name: 'MCollapse',
  props: ['activeKey'],
  emits: ['update:activeKey'],
  template: '<div><slot /></div>',
}
const ButtonStub = {
  name: 'MButton',
  props: ['disabled', 'loading'],
  template: '<button class="btn" :disabled="disabled" @click="$emit(\'click\')"><slot /></button>',
  emits: ['click'],
}
const InputStub = {
  name: 'MInput',
  props: ['modelValue'],
  emits: ['update:modelValue'],
  template:
    '<input class="search" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
}
const TitleStub = {
  name: 'ResourceListTitle',
  props: ['name', 'subject', 'link'],
  template: '<span class="title">{{ subject || name }}</span>',
}

const folders = [
  { id: 1, name: 'Alpha' },
  { id: 2, name: 'Beta' },
  { id: 3, name: 'Trash' },
]
const articlesByFolder = {
  1: [
    { id: 10, subject: 'Reset password' },
    { id: 11, name: 'VPN guide' },
  ],
  2: [{ id: 20, subject: 'Printers' }],
  3: [{ id: 30, subject: 'Deleted thing' }],
}

let wrapper
const mountIt = async (props = { visible: true }) => {
  wrapper = shallowMount(AddArticleDrawer, {
    props,
    global: {
      stubs: {
        MDrawer: DrawerStub,
        MCheckbox: CheckboxStub,
        MCollapse: CollapseStub,
        MCollapsePanel: PanelStub,
        MButton: ButtonStub,
        MInput: InputStub,
        ResourceListTitle: TitleStub,
        FlotoNoData: { name: 'FlotoNoData', template: '<div class="nodata" />' },
        MIcon: true,
      },
    },
  })
  await flushPromises()
  return wrapper
}
const state = () => wrapper.vm.$.setupState
const footerBtns = () => wrapper.findAll('.btn')
const addBtn = () => footerBtns()[1]
const panels = () => wrapper.findAll('.panel')
const expand = async (id) => {
  state().activeFolders = [id]
  await flushPromises()
}
const rowBoxes = (panelIdx) => panels()[panelIdx].findAll('.cb')

describe('add-article-drawer behavior', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mocks.searchFolders.mockResolvedValue({ items: folders.map((f) => ({ ...f })) })
    mocks.searchKnowledge.mockImplementation(async ({ folderId }) => ({
      items: (articlesByFolder[folderId] || []).map((a) => ({ ...a })),
    }))
    mocks.addApi.mockResolvedValue({})
  })
  afterEach(() => {
    wrapper?.unmount()
    vi.restoreAllMocks()
  })

  describe('loading', () => {
    it('does not fetch while hidden, fetches on first open', async () => {
      await mountIt({ visible: false })
      expect(mocks.searchFolders).not.toHaveBeenCalled()
      await wrapper.setProps({ visible: true })
      await flushPromises()
      expect(mocks.searchFolders).toHaveBeenCalledTimes(1)
    })

    it('hides the Trash folder and auto-expands the first folder with only published articles', async () => {
      await mountIt()
      expect(panels()).toHaveLength(2)
      expect(wrapper.text()).not.toContain('Trash')
      expect(mocks.searchKnowledge).toHaveBeenCalledTimes(1)
      const [params, quals] = mocks.searchKnowledge.mock.calls[0]
      expect(params).toEqual({ folderId: 1 })
      expect(quals).toHaveLength(1)
      expect(JSON.stringify(quals[0])).toContain('published')
      expect(wrapper.text()).toContain('Reset password')
      expect(wrapper.text()).toContain('VPN guide')
    })

    it('shows the empty state when there are no folders', async () => {
      mocks.searchFolders.mockResolvedValue({})
      await mountIt()
      expect(panels()).toHaveLength(0)
      expect(wrapper.find('.nodata').exists()).toBe(true)
      expect(wrapper.find('.cb').attributes('disabled')).toBeDefined()
    })

    it('shows the empty state when folder loading fails', async () => {
      mocks.searchFolders.mockRejectedValue(new Error('x'))
      await mountIt()
      expect(console.error).toHaveBeenCalled()
      expect(wrapper.find('.nodata').exists()).toBe(true)
      expect(state().loadingFolders).toBe(false)
    })

    it('shows "no data" inside a loaded folder with no published articles, and disables its checkbox', async () => {
      await mountIt()
      mocks.searchKnowledge.mockResolvedValueOnce({})
      await expand(2)
      const panel = panels()[1]
      expect(panel.find('.nodata').exists()).toBe(true)
      expect(panel.find('.cb').attributes('disabled')).toBeDefined()
    })

    it('leaves a folder unloaded (and retryable) when its article fetch fails', async () => {
      await mountIt()
      mocks.searchKnowledge.mockRejectedValueOnce(new Error('x'))
      await expand(2)
      expect(console.error).toHaveBeenCalled()
      expect(panels()[1].find('.nodata').exists()).toBe(false)
      await expand(1)
      await expand(2)
      expect(wrapper.text()).toContain('Printers')
    })

    it('does not refetch an already loaded folder', async () => {
      await mountIt()
      await expand(1)
      await expand(1)
      expect(mocks.searchKnowledge).toHaveBeenCalledTimes(1)
    })

    it('accepts string and non-array expanded keys', async () => {
      await mountIt()
      state().activeFolders = '2'
      await flushPromises()
      expect(mocks.searchKnowledge.mock.calls.at(-1)[0]).toEqual({ folderId: 2 })
      state().activeFolders = [null]
      await flushPromises()
      expect(mocks.searchKnowledge).toHaveBeenCalledTimes(2)
      state().activeFolders = [999]
      await flushPromises()
      expect(mocks.searchKnowledge).toHaveBeenCalledTimes(2)
    })

    it('reopening resets the selection and re-expands the first folder without refetching folders', async () => {
      await mountIt()
      rowBoxes(0)[1].element.checked = true
      await rowBoxes(0)[1].trigger('change')
      expect(state().selectedCount).toBe(1)
      await wrapper.setProps({ visible: false })
      await wrapper.setProps({ visible: true })
      await flushPromises()
      expect(state().selectedCount).toBe(0)
      expect(mocks.searchFolders).toHaveBeenCalledTimes(1)
      expect(state().activeFolders).toEqual([1])
    })
  })

  describe('selection', () => {
    const tick = (cb, checked) => {
      cb.element.checked = checked
      return cb.trigger('change')
    }

    it('Add is disabled until something is selected, and the header counts selected/total', async () => {
      await mountIt()
      expect(addBtn().attributes('disabled')).toBeDefined()
      expect(wrapper.text()).toContain('articles_selected_info')
      await tick(rowBoxes(0)[1], true)
      expect(addBtn().attributes('disabled')).toBeUndefined()
      expect(state().selectedCount).toBe(1)
      expect(state().totalArticles).toBe(2)
    })

    it('clicking a row toggles it on and off', async () => {
      await mountIt()
      const row = panels()[0].find('.border-dashed')
      await row.trigger('click')
      expect(state().isArticleSelected(10)).toBe(true)
      await row.trigger('click')
      expect(state().isArticleSelected(10)).toBe(false)
    })

    it('folder checkbox is indeterminate with a partial selection and checked when all selected', async () => {
      await mountIt()
      await tick(rowBoxes(0)[1], true)
      expect(state().isFolderIndeterminate(state().folders[0])).toBe(true)
      expect(state().isFolderSelected(state().folders[0])).toBe(false)
      await tick(rowBoxes(0)[2], true)
      expect(state().isFolderSelected(state().folders[0])).toBe(true)
      expect(state().isFolderIndeterminate(state().folders[0])).toBe(false)
    })

    it('folder checkbox selects then deselects every article in the folder', async () => {
      await mountIt()
      await tick(rowBoxes(0)[0], true)
      expect([...state().selectedArticlesMap].sort()).toEqual([10, 11])
      await tick(rowBoxes(0)[0], false)
      expect(state().selectedCount).toBe(0)
    })

    it('an unloaded folder checkbox is disabled; toggleFolder still loads then selects', async () => {
      await mountIt()
      expect(rowBoxes(1)[0].attributes('disabled')).toBeDefined()
      await state().toggleFolder(state().folders[1], true)
      expect([...state().selectedArticlesMap]).toEqual([20])
    })

    it('select-all loads every unloaded folder, selects all, and unchecks all', async () => {
      await mountIt()
      const all = wrapper.findAll('.cb')[0]
      await tick(all, true)
      await flushPromises()
      expect([...state().selectedArticlesMap].sort()).toEqual([10, 11, 20])
      expect(state().isAllSelected).toBe(true)
      expect(state().selectingAll).toBe(false)
      await tick(wrapper.findAll('.cb')[0], false)
      expect(state().selectedCount).toBe(0)
    })

    it('select-all shows indeterminate for a partial selection', async () => {
      await mountIt()
      await tick(rowBoxes(0)[1], true)
      expect(wrapper.findAll('.cb')[0].attributes('data-ind')).toBe('true')
    })

    it('Reset clears the selection', async () => {
      await mountIt()
      await tick(rowBoxes(0)[0], true)
      await footerBtns()[0].trigger('click')
      expect(state().selectedCount).toBe(0)
    })
  })

  describe('search', () => {
    it('filters articles by subject or name, hiding folders with no match', async () => {
      await mountIt()
      await wrapper.find('.search').setValue('vpn')
      expect(wrapper.text()).toContain('VPN guide')
      expect(wrapper.text()).not.toContain('Reset password')
      expect(panels()).toHaveLength(1)
    })

    it('a folder-name match keeps all its articles', async () => {
      await mountIt()
      await wrapper.find('.search').setValue('alph')
      expect(wrapper.text()).toContain('Reset password')
      expect(wrapper.text()).toContain('VPN guide')
    })

    it('shows the empty state when nothing matches', async () => {
      await mountIt()
      await wrapper.find('.search').setValue('zzz')
      expect(panels()).toHaveLength(0)
      expect(wrapper.find('.nodata').exists()).toBe(true)
    })

    it('select-all only affects articles visible under the filter', async () => {
      await mountIt()
      await wrapper.find('.search').setValue('vpn')
      const all = wrapper.findAll('.cb')[0]
      all.element.checked = true
      await all.trigger('change')
      await flushPromises()
      expect([...state().selectedArticlesMap]).toEqual([11])
    })

    it('deselect-all under a filter keeps hidden selections', async () => {
      await mountIt()
      state().selectedArticlesMap.add(10)
      state().selectedArticlesMap.add(11)
      await wrapper.find('.search').setValue('vpn')
      const all = wrapper.findAll('.cb')[0]
      all.element.checked = false
      await all.trigger('change')
      expect([...state().selectedArticlesMap]).toEqual([10])
    })
  })

  describe('Add', () => {
    const select = async (...ids) => {
      ids.forEach((id) => state().selectedArticlesMap.add(id))
      await flushPromises()
    }

    it('with a collection id posts numeric id + kb ids, then refreshes, closes and resets', async () => {
      await mountIt({ visible: true, collectionId: '42', sourceType: 'kb' })
      await select(10, 11)
      await addBtn().trigger('click')
      await flushPromises()
      expect(mocks.addApi).toHaveBeenCalledWith(42, [10, 11])
      expect(wrapper.emitted('refresh')).toEqual([['kb']])
      expect(wrapper.emitted('update:visible').at(-1)).toEqual([false])
      expect(wrapper.emitted('add')).toBeUndefined()
      expect(state().selectedCount).toBe(0)
      expect(state().addingArticles).toBe(false)
    })

    it('falls back to "kb" when sourceType is empty', async () => {
      await mountIt({ visible: true, collectionId: 1, sourceType: '' })
      await select(10)
      await addBtn().trigger('click')
      await flushPromises()
      expect(wrapper.emitted('refresh')).toEqual([['kb']])
    })

    it('keeps the drawer open and selection intact when the API fails', async () => {
      mocks.addApi.mockRejectedValue(new Error('x'))
      await mountIt({ visible: true, collectionId: 5 })
      await select(10)
      await addBtn().trigger('click')
      await flushPromises()
      expect(console.error).toHaveBeenCalled()
      expect(wrapper.emitted('refresh')).toBeUndefined()
      expect(wrapper.emitted('update:visible')).toBeUndefined()
      expect(state().selectedCount).toBe(1)
      expect(state().addingArticles).toBe(false)
    })

    it('without a collection id emits the selected articles tagged with their folder', async () => {
      await mountIt({ visible: true })
      await select(10, 20)
      await wrapper.vm.$.setupState.toggleFolder(state().folders[1], true)
      await state().handleAdd()
      expect(mocks.addApi).not.toHaveBeenCalled()
      const [emitted] = wrapper.emitted('add')[0]
      expect(emitted).toEqual([
        { id: 10, subject: 'Reset password', folder: 'Alpha' },
        { id: 20, subject: 'Printers', folder: 'Beta' },
      ])
      expect(wrapper.emitted('update:visible').at(-1)).toEqual([false])
      expect(state().selectedCount).toBe(0)
    })

    it('does nothing when nothing is selected', async () => {
      await mountIt({ visible: true, collectionId: 5 })
      await state().handleAdd()
      expect(mocks.addApi).not.toHaveBeenCalled()
      expect(wrapper.emitted('add')).toBeUndefined()
    })
  })

  it('closing the drawer emits update:visible=false', async () => {
    await mountIt()
    wrapper.findComponent({ name: 'MDrawer' }).vm.$emit('close')
    expect(wrapper.emitted('update:visible').at(-1)).toEqual([false])
  })
})
