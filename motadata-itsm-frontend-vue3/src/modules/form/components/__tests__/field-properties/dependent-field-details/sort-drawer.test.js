import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@components/sortable/sortable-list.vue', () => ({
  default: { template: '<div />', name: 'SortableList' },
}))

vi.mock('@components/sortable/sortable-list-item.vue', () => ({
  default: { template: '<div><slot /></div>', name: 'SortableListItem' },
}))

import { shallowMount } from '@vue/test-utils'
import SortDrawer from '../../../field-properties/dependent-field-details/sort-drawer.vue'

const parentNode = { id: '1', name: 'Parent Node', children: [] }

describe('SortDrawer', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(SortDrawer, {
      props: { parentNode, open: false },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('open prop defaults to false', () => {
    const wrapper = shallowMount(SortDrawer, { props: { parentNode } })
    expect(wrapper.props('open')).toBe(false)
  })

  it('rootSorting prop defaults to false', () => {
    const wrapper = shallowMount(SortDrawer, { props: { parentNode } })
    expect(wrapper.props('rootSorting')).toBe(false)
  })

  it('sortableItems defaults to empty array', () => {
    const wrapper = shallowMount(SortDrawer, { props: { parentNode } })
    expect(wrapper.props('sortableItems')).toEqual([])
  })

  it('sortedChildren initialized from sortableItems', () => {
    const items = [
      { id: 1, name: 'Child 1' },
      { id: 2, name: 'Child 2' },
    ]
    const wrapper = shallowMount(SortDrawer, {
      props: { parentNode, sortableItems: items },
    })
    expect(wrapper.vm.$.setupState.sortedChildren).toEqual(items)
  })

  it('handleOrderChange updates sortedChildren', () => {
    const wrapper = shallowMount(SortDrawer, { props: { parentNode } })
    const newItems = [{ id: 1, name: 'Item 1' }]
    wrapper.vm.$.setupState.handleOrderChange({ items: newItems })
    expect(wrapper.vm.$.setupState.sortedChildren).toEqual(newItems)
  })

  it('handleSubmit emits update-root when rootSorting is true', async () => {
    const wrapper = shallowMount(SortDrawer, {
      props: { parentNode, rootSorting: true },
    })
    const items = [{ id: 1 }, { id: 2 }]
    wrapper.vm.$.setupState.sortedChildren = items
    await wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.emitted('update-root')).toBeTruthy()
    expect(wrapper.emitted('update-root')[0]).toEqual([items])
  })

  it('handleSubmit emits update-children when rootSorting is false', async () => {
    const wrapper = shallowMount(SortDrawer, {
      props: { parentNode, rootSorting: false },
    })
    const items = [{ id: 1 }]
    wrapper.vm.$.setupState.sortedChildren = items
    await wrapper.vm.$.setupState.handleSubmit()
    expect(wrapper.emitted('update-children')).toBeTruthy()
    expect(wrapper.emitted('update-children')[0]).toEqual([parentNode, items])
  })

  it('handleSubmit emits hide after updating', async () => {
    const wrapper = shallowMount(SortDrawer, {
      props: { parentNode, rootSorting: true },
    })
    wrapper.vm.$.setupState.sortedChildren = []
    await wrapper.vm.$.setupState.handleSubmit()
    // hide is emitted via nextTick
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.emitted('hide')).toBeTruthy()
  })

  it('watch on sortableItems updates sortedChildren', async () => {
    const wrapper = shallowMount(SortDrawer, {
      props: { parentNode, sortableItems: [] },
    })
    await wrapper.setProps({ sortableItems: [{ id: 10, name: 'New Item' }] })
    expect(wrapper.vm.$.setupState.sortedChildren).toEqual([{ id: 10, name: 'New Item' }])
  })
})
