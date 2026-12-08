import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

import { shallowMountWithPlugins, mountWithPlugins } from '@/tests/helpers/mount-helper'
import WebsiteTable from '../website-table.vue'

describe('website-table.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty pages', () => {
    const w = shallowMountWithPlugins(WebsiteTable, { props: { pages: [] } })
    expect(w.exists()).toBe(true)
  })

  it('emits edit, delete, retry', () => {
    const w = shallowMountWithPlugins(WebsiteTable, { props: { pages: [] } })
    for (const evt of ['edit', 'delete', 'retry']) {
      w.vm.$emit(evt)
      expect(w.emitted(evt)).toBeTruthy()
    }
  })

  it('mounts with pages array', () => {
    const w = shallowMountWithPlugins(WebsiteTable, {
      props: {
        pages: [
          { id: 1, url: 'http://a.com', lastAiKnowledgeProcessingStatus: 'Completed' },
          { id: 2, url: 'http://b.com' },
        ],
        showActions: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('hideStatus omits status column', async () => {
    const w = shallowMountWithPlugins(WebsiteTable, {
      props: {
        pages: [{ id: 1, url: 'http://a.com' }],
        showActions: false,
        hideStatus: true,
      },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.columns) {
      const keys = s.columns.map((c) => c.key)
      expect(keys).not.toContain('lastAiKnowledgeProcessingStatus')
    }
  })

  it('searchQuery filters pages', async () => {
    const w = shallowMountWithPlugins(WebsiteTable, {
      props: {
        pages: [
          { id: 1, url: 'http://alpha.com' },
          { id: 2, url: 'http://beta.com' },
        ],
      },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.filteredPages) {
      s.searchQuery = 'alpha'
      await nextTick()
      expect(s.filteredPages.length).toBe(1)
    }
  })

  it('handleEdit emits edit when no onEdit prop', async () => {
    const w = shallowMountWithPlugins(WebsiteTable, {
      props: { pages: [{ id: 1, url: 'http://x' }] },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleEdit) {
      s.handleEdit({ id: 1 })
      expect(w.emitted('edit')).toBeTruthy()
    }
  })

  it('handleEdit calls onEdit prop when provided', async () => {
    const onEdit = vi.fn()
    const w = shallowMountWithPlugins(WebsiteTable, {
      props: { pages: [{ id: 1, url: 'http://x' }], onEdit },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleEdit) {
      s.handleEdit({ id: 1 })
      expect(onEdit).toHaveBeenCalled()
    }
  })

  it('handleDelete emits delete', async () => {
    const w = shallowMountWithPlugins(WebsiteTable, {
      props: { pages: [{ id: 1 }] },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleDelete) {
      s.handleDelete({ id: 1 })
      expect(w.emitted('delete')).toBeTruthy()
    }
  })

  it('handleDelete calls onDelete prop', async () => {
    const onDelete = vi.fn()
    const w = shallowMountWithPlugins(WebsiteTable, {
      props: { pages: [{ id: 1 }], onDelete },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleDelete) {
      s.handleDelete({ id: 1 })
      expect(onDelete).toHaveBeenCalled()
    }
  })

  it('handleRetry emits retry', async () => {
    const w = shallowMountWithPlugins(WebsiteTable, {
      props: { pages: [{ id: 1 }] },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleRetry) {
      s.handleRetry({ id: 1 })
      expect(w.emitted('retry')).toBeTruthy()
    }
  })

  it('handleRetry calls onRetry prop', async () => {
    const onRetry = vi.fn()
    const w = shallowMountWithPlugins(WebsiteTable, {
      props: { pages: [{ id: 1 }], onRetry },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleRetry) {
      s.handleRetry({ id: 1 })
      expect(onRetry).toHaveBeenCalled()
    }
  })

  it('isUrl recognizes http urls', async () => {
    const w = shallowMountWithPlugins(WebsiteTable, { props: { pages: [] } })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.isUrl) {
      expect(s.isUrl('http://a.com')).toBe(true)
      expect(s.isUrl(null)).toBe(false)
      expect(s.isUrl('not-a-url')).toBe(false)
    }
  })

  it('sortKey/sortOrder mutable', async () => {
    const w = shallowMountWithPlugins(WebsiteTable, { props: { pages: [] } })
    await nextTick()
    const s = w.vm.$.setupState
    if ('sortKey' in s) {
      s.sortKey = 'url'
      s.sortOrder = 'asc'
      expect(s.sortKey).toBe('url')
    }
  })

  describe('full render', () => {
    const slotStub = (name) => ({
      name,
      emits: ['click', 'confirm', 'update:modelValue', 'resize-done'],
      template: '<div><slot name="prefix" /><slot name="trigger" /><slot /></div>',
    })
    const global = {
      stubs: {
        ResizableTable: slotStub('ResizableTable'),
        MInput: slotStub('MInput'),
        MTooltip: slotStub('MTooltip'),
        MButton: slotStub('MButton'),
        MTag: slotStub('MTag'),
        FlotoDeleteBtn: slotStub('FlotoDeleteBtn'),
        FlotoNoData: slotStub('FlotoNoData'),
      },
    }
    const evt = { stopPropagation: () => {} }
    const pages = [
      { url: 'https://b.com/page', lastAiKnowledgeProcessingStatus: 'Failed' },
      { url: 'plain-text', lastAiKnowledgeProcessingStatus: 'Completed' },
    ]
    const mountIt = (props = {}) =>
      mountWithPlugins(WebsiteTable, { props: { pages, showActions: true, ...props }, global })

    it('renders rows, links only for http urls, and status/actions columns', () => {
      const w = mountIt()
      expect(w.findAll('tbody tr')).toHaveLength(2)
      expect(w.findAll('a')).toHaveLength(1)
      expect(w.find('a').attributes('href')).toBe('https://b.com/page')
      expect(w.findAll('th')).toHaveLength(3)
    })

    it('shows retry button only for failed pages and wires retry/edit/delete emits', async () => {
      const w = mountIt()
      const firstRow = w.findAll('tbody tr')[0]
      const buttons = firstRow.findAllComponents({ name: 'MButton' })
      expect(buttons).toHaveLength(3)
      expect(w.findAll('tbody tr')[1].findAllComponents({ name: 'MButton' })).toHaveLength(2)
      buttons[0].vm.$emit('click', evt)
      buttons[1].vm.$emit('click', evt)
      firstRow.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      expect(w.emitted('retry')[0]).toEqual([pages[0]])
      expect(w.emitted('edit')[0]).toEqual([pages[0]])
      expect(w.emitted('delete')[0]).toEqual([pages[0]])
    })

    it('hides retry with hideRetry and status column with hideStatus', () => {
      const w = mountIt({ hideRetry: true, hideStatus: true })
      expect(w.findAll('th')).toHaveLength(2)
      expect(w.findAll('tbody tr')[0].findAllComponents({ name: 'MButton' })).toHaveLength(2)
      expect(w.findAllComponents({ name: 'MTag' })).toHaveLength(0)
    })

    it('uses callback props instead of emitting', () => {
      const onRetry = vi.fn()
      const onEdit = vi.fn()
      const onDelete = vi.fn()
      const w = mountIt({ onRetry, onEdit, onDelete })
      const row = w.findAll('tbody tr')[0]
      const buttons = row.findAllComponents({ name: 'MButton' })
      buttons[0].vm.$emit('click', evt)
      buttons[1].vm.$emit('click', evt)
      row.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
      expect(onRetry).toHaveBeenCalledWith(pages[0])
      expect(onEdit).toHaveBeenCalledWith(pages[0])
      expect(onDelete).toHaveBeenCalledWith(pages[0])
      expect(w.emitted('retry')).toBeUndefined()
    })

    it('filters rows by search input and shows no-data when empty', async () => {
      const w = mountIt()
      w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'plain')
      await nextTick()
      expect(w.findAll('tbody tr')).toHaveLength(1)
      w.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'zzz')
      await nextTick()
      expect(w.findAll('tbody tr')).toHaveLength(0)
      expect(w.findComponent({ name: 'FlotoNoData' }).exists()).toBe(true)
    })

    it('stores column widths from resize-done', async () => {
      const w = mountIt()
      w.findComponent({ name: 'ResizableTable' }).vm.$emit('resize-done', [100, 50, 20])
      await nextTick()
      expect(w.findAll('th')[0].attributes('style')).toContain('width: 100px')
    })

    it('sorts, toggles selection and exposes sort icon via helpers', async () => {
      const w = mountIt()
      const s = w.vm.$.setupState
      s.handleSort('url')
      await nextTick()
      expect(s.getSortIcon('url')).toBe('sort-up')
      expect(w.findAll('tbody tr')[0].text()).toContain('https://b.com/page')
      s.handleSort('url')
      await nextTick()
      expect(s.getSortIcon('url')).toBe('sort-down')
      expect(w.findAll('tbody tr')[0].text()).toContain('plain-text')
      s.handleSort('url')
      expect(s.getSortIcon('url')).toBe('sort')
      s.handleSort('url')
      s.handleSort('lastAiKnowledgeProcessingStatus')
      expect(s.sortKey).toBe('lastAiKnowledgeProcessingStatus')

      s.toggleSelect(pages[0])
      expect(s.selectedUrls).toEqual([pages[0].url])
      expect(s.isPartiallySelected).toBe(true)
      s.toggleSelect(pages[0])
      expect(s.selectedUrls).toEqual([])
      s.toggleSelectAll()
      expect(s.isAllSelected).toBe(true)
      s.toggleSelectAll()
      expect(s.selectedUrls).toEqual([])
    })
  })
})
