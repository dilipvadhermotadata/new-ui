/**
 * Test type: Component
 * Covers: sort-drawer.vue — title branch (root vs sub), watch initializes
 * sortedChildren from prop, submit calls updateCategoriesApi with re-numbered
 * order, root vs children emit branches, hide flow.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const updateCategoriesApiMock = vi.hoisted(() => vi.fn().mockResolvedValue({}))

vi.mock('../../category-api', () => ({
  updateCategoriesApi: updateCategoriesApiMock,
}))

vi.mock('@/components/sortable/sortable-list.vue', () => ({
  default: {
    name: 'SortableList',
    props: ['modelValue', 'tag'],
    emits: ['update'],
    template: `<div class="stub-sortable-list">
      <template v-for="item in (modelValue || [])" :key="item.id">
        <slot name="item" :item="item" />
      </template>
    </div>`,
  },
}))

vi.mock('@/components/sortable/sortable-list-item.vue', () => ({
  default: {
    name: 'SortableListItem',
    props: ['useMargin', 'useSeperator', 'useBg'],
    template: '<div class="stub-sortable-item"><slot /></div>',
  },
}))

import SortDrawer from '../../components/sort-drawer.vue'

const flotoDrawerStub = {
  name: 'FlotoDrawer',
  props: ['open'],
  emits: ['hide'],
  template:
    '<div class="stub-drawer" :data-open="open"><slot name="title" /><slot /><slot name="actions" /></div>',
}

const mountDrawer = (props = {}) =>
  mount(SortDrawer, {
    props: {
      parentNode: { id: 1, name: 'Parent', children: [] },
      moduleName: 'request',
      sortableItems: [],
      ...props,
    },
    global: {
      stubs: { FlotoDrawer: flotoDrawerStub },
    },
  })

describe('SortDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('title branch', () => {
    it('shows root reorder title when rootSorting=true', () => {
      const wrapper = mountDrawer({ rootSorting: true, open: true })
      expect(wrapper.text()).toContain('reorder_category')
    })

    it('shows sub-category reorder title with parent name when rootSorting=false', () => {
      const wrapper = mountDrawer({
        rootSorting: false,
        open: true,
        parentNode: { id: 5, name: 'Hardware', children: [] },
      })
      expect(wrapper.text()).toContain('reorder_sub_category_of')
      expect(wrapper.text()).toContain('Hardware')
    })
  })

  describe('sortedChildren initialization', () => {
    it('clones sortableItems into sortedChildren on mount (immediate watcher)', () => {
      const items = [{ id: 1 }, { id: 2 }]
      const wrapper = mountDrawer({ sortableItems: items, open: true })
      const list = wrapper.findComponent({ name: 'SortableList' })
      expect(list.props('modelValue')).toEqual(items)
      // It's a clone, not the same reference
      expect(list.props('modelValue')).not.toBe(items)
    })

    it('updates sortedChildren when sortableItems prop changes', async () => {
      const wrapper = mountDrawer({ sortableItems: [{ id: 1 }], open: true })
      await wrapper.setProps({ sortableItems: [{ id: 2 }, { id: 3 }] })
      const list = wrapper.findComponent({ name: 'SortableList' })
      expect(list.props('modelValue').map((i) => i.id)).toEqual([2, 3])
    })

    it('updates sortedChildren when SortableList emits update', async () => {
      const wrapper = mountDrawer({ sortableItems: [{ id: 1 }, { id: 2 }] })
      const list = wrapper.findComponent({ name: 'SortableList' })
      await list.vm.$emit('update', { items: [{ id: 2 }, { id: 1 }] })
      expect(list.props('modelValue').map((i) => i.id)).toEqual([2, 1])
    })
  })

  describe('handleSubmit', () => {
    it('calls updateCategoriesApi with re-numbered order', async () => {
      const wrapper = mountDrawer({
        sortableItems: [{ id: 'a' }, { id: 'b' }],
        moduleName: 'request',
      })
      const updateBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.attributes('id') === 'update-btn')
      await updateBtn.trigger('click')
      await new Promise((r) => setTimeout(r, 0))

      expect(updateCategoriesApiMock).toHaveBeenCalledWith('request', [
        { id: 'a', order: 1 },
        { id: 'b', order: 2 },
      ])
    })

    it('emits update-root with sortedChildren when rootSorting=true', async () => {
      const wrapper = mountDrawer({
        rootSorting: true,
        sortableItems: [{ id: 'a' }, { id: 'b' }],
      })
      const updateBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.attributes('id') === 'update-btn')
      await updateBtn.trigger('click')
      await new Promise((r) => setTimeout(r, 0))

      expect(wrapper.emitted('update-root')).toBeTruthy()
      expect(wrapper.emitted('update-children')).toBeUndefined()
    })

    it('emits update-children with parentNode + sortedChildren when rootSorting=false', async () => {
      const parentNode = { id: 5, name: 'Hardware', children: [] }
      const wrapper = mountDrawer({
        rootSorting: false,
        parentNode,
        sortableItems: [{ id: 'a' }, { id: 'b' }],
      })
      const updateBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.attributes('id') === 'update-btn')
      await updateBtn.trigger('click')
      await new Promise((r) => setTimeout(r, 0))

      const emitted = wrapper.emitted('update-children')
      expect(emitted).toBeTruthy()
      expect(emitted[0][0]).toEqual(parentNode)
      expect(emitted[0][1].map((i) => i.id)).toEqual(['a', 'b'])
    })

    it('emits hide after successful update', async () => {
      const wrapper = mountDrawer({
        rootSorting: true,
        sortableItems: [{ id: 'a' }],
      })
      const updateBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.attributes('id') === 'update-btn')
      await updateBtn.trigger('click')
      await new Promise((r) => setTimeout(r, 0))
      // wait for nextTick + microtask
      await new Promise((r) => setTimeout(r, 0))

      expect(wrapper.emitted('hide')).toBeTruthy()
    })
  })

  describe('cancel button', () => {
    it('emits hide when cancel is clicked', async () => {
      const wrapper = mountDrawer({ open: true })
      const cancelBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.attributes('id') === 'cancel-btn')
      await cancelBtn.trigger('click')
      expect(wrapper.emitted('hide')).toHaveLength(1)
    })
  })

  describe('FlotoDrawer @hide passthrough', () => {
    it('emits hide when FlotoDrawer itself emits hide', async () => {
      const wrapper = mountDrawer({ open: true })
      await wrapper.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
      expect(wrapper.emitted('hide')).toHaveLength(1)
    })
  })

  describe('#item slot rendering', () => {
    it('renders item names inside SortableList via the #item slot', () => {
      const wrapper = mountDrawer({
        sortableItems: [
          { id: 1, name: 'Hardware' },
          { id: 2, name: 'Software' },
        ],
        open: true,
      })
      expect(wrapper.text()).toContain('Hardware')
      expect(wrapper.text()).toContain('Software')
    })
  })
})
