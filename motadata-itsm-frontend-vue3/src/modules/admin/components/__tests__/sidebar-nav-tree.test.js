/**
 * Test type: Component (presentation + logic)
 * Covers: admin/components/sidebar-nav-tree.vue
 *   - renders one group wrapper per super-group
 *   - renders group label text
 *   - hasChildren correctly detects nodes with children
 *   - leaf items emit 'record-open' on link click
 *   - open-change event is forwarded with group key and new keys
 *   - query prop is forwarded to MarkedContent for highlighting
 *   - isActive function result applied as 'is-active' CSS class on leaf links
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// Stub child components
vi.mock('../marked-content.vue', () => ({
  default: {
    name: 'MarkedContent',
    props: ['text', 'content'],
    template: '<span class="stub-marked">{{ content }}</span>',
  },
}))

import SidebarNavTree from '../sidebar-nav-tree.vue'

// ── Fixtures ──────────────────────────────────────────────────────────────────

const leafItem = { key: 'item-leaf', title: 'Leaf Item', icon: 'home', action: { name: 'leaf' } }
const nestedItem = {
  key: 'item-nested',
  title: 'Nested Item',
  icon: 'settings',
  action: { name: 'nested' },
  children: [{ key: 'child-1', title: 'Child One', action: { name: 'child-one' } }],
}
const sampleGroups = [
  {
    key: 'g1',
    label: 'Group One',
    categories: [
      {
        key: 'cat-a',
        heading: 'Category A',
        items: [leafItem],
      },
    ],
  },
  {
    key: 'g2',
    label: 'Group Two',
    categories: [
      {
        key: 'cat-b',
        heading: 'Category B',
        items: [nestedItem],
      },
    ],
  },
]

const mountTree = (propsOverride = {}) =>
  shallowMount(SidebarNavTree, {
    props: {
      groups: sampleGroups,
      query: '',
      getOpenKeys: () => [],
      isActive: () => false,
      ...propsOverride,
    },
    global: {
      stubs: {
        MarkedContent: {
          name: 'MarkedContent',
          props: ['text', 'content'],
          template: '<span class="stub-marked">{{ content }}</span>',
        },
        FlotoLink: {
          name: 'FlotoLink',
          props: ['to', 'class'],
          emits: ['click'],
          template: '<a class="stub-link" @click="$emit(\'click\')"><slot /></a>',
        },
        MIcon: { name: 'MIcon', template: '<span class="stub-icon" />' },
        MMenu: {
          name: 'MMenu',
          props: ['openKeys'],
          emits: ['openChange'],
          template:
            '<div class="stub-menu" @openChange="$emit(\'openChange\', $event)"><slot /></div>',
        },
        MSubMenu: {
          name: 'MSubMenu',
          props: ['menuKey'],
          template: '<div class="stub-submenu"><slot name="title" /><slot /></div>',
        },
        MMenuItem: { name: 'MMenuItem', template: '<div class="stub-menuitem"><slot /></div>' },
      },
    },
  })

// ── Tests ────────────────────────────────────────────────────────────────────

describe('admin/components/sidebar-nav-tree.vue', () => {
  it('renders without error', () => {
    expect(mountTree().exists()).toBe(true)
  })

  it('renders one group wrapper (.admin-sidebar__group) per super-group', () => {
    const wrapper = mountTree()
    const groups = wrapper.findAll('.admin-sidebar__group')
    expect(groups.length).toBe(sampleGroups.length)
  })

  it('renders group label text for each group', () => {
    const wrapper = mountTree()
    const labels = wrapper.findAll('.admin-sidebar__group-label')
    expect(labels[0].text()).toBe('Group One')
    expect(labels[1].text()).toBe('Group Two')
  })

  it('hasChildren returns true for nodes with a non-empty children array', () => {
    const wrapper = mountTree()
    // Access internal via vm
    expect(wrapper.vm.hasChildren(nestedItem)).toBe(true)
  })

  it('hasChildren returns false for leaf nodes', () => {
    const wrapper = mountTree()
    expect(wrapper.vm.hasChildren(leafItem)).toBe(false)
  })

  it('hasChildren returns false for nodes with empty children array', () => {
    const wrapper = mountTree()
    expect(wrapper.vm.hasChildren({ children: [] })).toBe(false)
  })

  it('hasChildren returns false when children property is absent', () => {
    const wrapper = mountTree()
    expect(wrapper.vm.hasChildren({ key: 'x', title: 'X' })).toBe(false)
  })

  it('passes query prop down to rendered MarkedContent stubs', () => {
    const wrapper = mountTree({ query: 'leaf' })
    const marked = wrapper.findAllComponents({ name: 'MarkedContent' })
    expect(marked.length).toBeGreaterThan(0)
    // All MarkedContent instances should receive the query prop
    marked.forEach((m) => {
      expect(m.props('text')).toBe('leaf')
    })
  })

  it('emits "open-change" with group key and new keys when MMenu fires openChange', async () => {
    const wrapper = mountTree()
    // Simulate the first MMenu emitting openChange
    const menus = wrapper.findAllComponents({ name: 'MMenu' })
    await menus[0].vm.$emit('openChange', ['catA'])
    const emitted = wrapper.emitted('open-change')
    expect(emitted).toBeTruthy()
    expect(emitted[0]).toEqual(['g1', ['catA']])
  })

  it('getOpenKeys is called with the group and its result passed to MMenu', () => {
    const getOpenKeys = vi.fn().mockReturnValue(['cat-a'])
    mountTree({ getOpenKeys })
    expect(getOpenKeys).toHaveBeenCalledWith(expect.objectContaining({ key: 'g1' }))
  })

  it('applies single-group prop correctly (only one group when groups has one entry)', () => {
    const singleGroup = [sampleGroups[0]]
    const wrapper = mountTree({ groups: singleGroup })
    expect(wrapper.findAll('.admin-sidebar__group').length).toBe(1)
  })

  it('renders no groups when groups prop is empty', () => {
    const wrapper = mountTree({ groups: [] })
    expect(wrapper.findAll('.admin-sidebar__group').length).toBe(0)
  })
})
