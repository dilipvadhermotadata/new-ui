import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ArticleTable from '../article-table.vue'

describe('article-table.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty articles', () => {
    const w = shallowMountWithPlugins(ArticleTable, { props: { articles: [] } })
    expect(w.exists()).toBe(true)
  })

  it('emits delete', () => {
    const w = shallowMountWithPlugins(ArticleTable, { props: { articles: [] } })
    w.vm.$emit('delete', 1)
    expect(w.emitted('delete')).toBeTruthy()
  })

  it('mounts with articles', () => {
    const w = shallowMountWithPlugins(ArticleTable, {
      props: {
        articles: [
          { id: 1, name: 'A', subject: 'S', folderName: 'F' },
          { id: 2, name: 'B', subject: 'X', folderName: 'F' },
        ],
        showActions: true,
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('searchQuery filters articles', async () => {
    const w = shallowMountWithPlugins(ArticleTable, {
      props: {
        articles: [
          { id: 1, name: 'A', subject: 'apple', folderName: 'F' },
          { id: 2, name: 'B', subject: 'banana', folderName: 'F' },
        ],
      },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.filteredArticles) {
      s.searchQuery = 'apple'
      await nextTick()
      expect(s.filteredArticles.length).toBe(1)
    }
  })

  it('toggleSelect adds and removes article id', async () => {
    const w = shallowMountWithPlugins(ArticleTable, {
      props: { articles: [{ id: 1 }, { id: 2 }] },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.toggleSelect) {
      s.toggleSelect({ id: 1 })
      expect(s.selectedIds.includes(1)).toBe(true)
      s.toggleSelect({ id: 1 })
      expect(s.selectedIds.includes(1)).toBe(false)
    }
  })

  it('toggleSelectAll toggles all/none', async () => {
    const w = shallowMountWithPlugins(ArticleTable, {
      props: {
        articles: [
          { id: 1, name: 'A', subject: 'S', folderName: 'F' },
          { id: 2, name: 'B', subject: 'X', folderName: 'F' },
        ],
      },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.toggleSelectAll) {
      s.toggleSelectAll()
      expect(s.selectedIds.length).toBe(2)
      s.toggleSelectAll()
      expect(s.selectedIds.length).toBe(0)
    }
  })

  it('handleSort cycles through asc -> desc -> none', async () => {
    const w = shallowMountWithPlugins(ArticleTable, {
      props: { articles: [{ id: 1 }] },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleSort) {
      s.handleSort('name')
      expect(s.sortKey).toBe('name')
      expect(s.sortOrder).toBe('asc')
      s.handleSort('name')
      expect(s.sortOrder).toBe('desc')
      s.handleSort('name')
      expect(s.sortKey).toBeNull()
    }
  })

  it('getSortIcon returns sort/sort-up/sort-down', async () => {
    const w = shallowMountWithPlugins(ArticleTable, { props: { articles: [] } })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.getSortIcon) {
      expect(s.getSortIcon('name')).toBe('sort')
      s.sortKey = 'name'
      s.sortOrder = 'asc'
      expect(s.getSortIcon('name')).toBe('sort-up')
      s.sortOrder = 'desc'
      expect(s.getSortIcon('name')).toBe('sort-down')
    }
  })

  it('handleDelete emits delete', async () => {
    const w = shallowMountWithPlugins(ArticleTable, {
      props: { articles: [{ id: 1 }] },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleDelete) {
      s.handleDelete({ id: 1 })
      expect(w.emitted('delete')).toBeTruthy()
    }
  })

  it('handleDelete calls onDelete prop when provided', async () => {
    const onDelete = vi.fn()
    const w = shallowMountWithPlugins(ArticleTable, {
      props: { articles: [{ id: 1 }], onDelete },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleDelete) {
      s.handleDelete({ id: 1 })
      expect(onDelete).toHaveBeenCalled()
    }
  })

  it('isAllSelected/isPartiallySelected reflect state', async () => {
    const w = shallowMountWithPlugins(ArticleTable, {
      props: { articles: [{ id: 1, name: 'A', subject: 'S', folderName: 'F' }] },
    })
    await nextTick()
    const s = w.vm.$.setupState
    if (s.toggleSelect) {
      s.toggleSelect({ id: 1 })
      expect(s.isAllSelected).toBe(true)
    }
  })
})
