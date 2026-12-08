import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import ToolsSelectionDrawer from '../tools-selection-drawer.vue'

// `tools` is an Object keyed by module.key (NOT an array)
const MODULES = [
  { key: 'incident', name: 'incident', toolCount: 2 },
  { key: 'asset', name: 'asset', toolCount: 1 },
]
const TOOLS = {
  incident: [
    { id: 1, name: 'Create Incident', description: 'Open a new ticket', icon: 'plus' },
    { id: 2, name: 'Close Incident', description: 'Resolve a ticket', icon: 'check' },
  ],
  asset: [{ id: 3, name: 'Scan Asset', description: 'Discover hardware', icon: 'search' }],
}
// `groups` mirrors `tools` but splits each module's tools into named sections
const GROUPS = {
  incident: [
    { name: 'Manage', tools: [TOOLS.incident[0]] },
    { name: 'Resolve', tools: [TOOLS.incident[1]] },
  ],
  asset: [{ name: 'Discovery', tools: TOOLS.asset }],
}

const baseProps = {
  open: false,
  selectedTools: [],
  modules: [],
  tools: {},
}

const mountDrawer = (props = {}) =>
  mountWithPlugins(ToolsSelectionDrawer, { props: { ...baseProps, ...props } })

describe('tools-selection-drawer.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts in closed state', () => {
    const wrapper = mountDrawer()
    expect(wrapper.exists()).toBe(true)
  })

  describe('empty / no-data state (consolidated branch)', () => {
    it('shows FlotoNoData when open with no modules and no tools', () => {
      const wrapper = mountDrawer({ open: true })
      expect(wrapper.find('.stub-FlotoNoData').exists()).toBe(true)
      expect(wrapper.html()).toContain('no_tools_available')
    })

    it('shows FlotoNoData when a module is selected but it has no tools', () => {
      const wrapper = mountDrawer({
        open: true,
        modules: [{ key: 'empty', name: 'empty', toolCount: 0 }],
        tools: { empty: [] },
      })
      expect(wrapper.vm.$.setupState.selectedModule).toBe('empty')
      expect(wrapper.vm.$.setupState.filteredTools).toHaveLength(0)
      expect(wrapper.find('.stub-FlotoNoData').exists()).toBe(true)
    })

    it('does NOT show FlotoNoData when the selected module has tools', () => {
      const wrapper = mountDrawer({ open: true, modules: MODULES, tools: TOOLS })
      expect(wrapper.vm.$.setupState.filteredTools.length).toBeGreaterThan(0)
      expect(wrapper.find('.stub-FlotoNoData').exists()).toBe(false)
    })

    it('falls back to FlotoNoData when a search matches nothing', async () => {
      const wrapper = mountDrawer({ open: true, modules: MODULES, tools: TOOLS })
      wrapper.vm.$.setupState.toolSearchQuery = 'zzz-no-match'
      await nextTick()
      expect(wrapper.vm.$.setupState.filteredTools).toHaveLength(0)
      expect(wrapper.find('.stub-FlotoNoData').exists()).toBe(true)
    })
  })

  describe('module auto-selection', () => {
    it('auto-selects the first module when modules are provided', () => {
      const wrapper = mountDrawer({ open: true, modules: MODULES, tools: TOOLS })
      expect(wrapper.vm.$.setupState.selectedModule).toBe('incident')
    })

    it('re-selects first module when current selection is no longer present', async () => {
      const wrapper = mountDrawer({ open: true, modules: MODULES, tools: TOOLS })
      wrapper.vm.$.setupState.selectedModule = 'incident'
      await wrapper.setProps({ modules: [{ key: 'asset', name: 'asset', toolCount: 1 }] })
      expect(wrapper.vm.$.setupState.selectedModule).toBe('asset')
    })

    it('keeps current selection when it still exists in the new module list', async () => {
      const wrapper = mountDrawer({ open: true, modules: MODULES, tools: TOOLS })
      wrapper.vm.$.setupState.selectedModule = 'asset'
      await wrapper.setProps({ modules: [...MODULES] })
      expect(wrapper.vm.$.setupState.selectedModule).toBe('asset')
    })
  })

  describe('filteredTools', () => {
    it('returns all tools of the selected module with no query', () => {
      const wrapper = mountDrawer({ open: true, modules: MODULES, tools: TOOLS })
      expect(wrapper.vm.$.setupState.filteredTools.map((t) => t.id)).toEqual([1, 2])
    })

    it('filters by name (case-insensitive)', async () => {
      const wrapper = mountDrawer({ open: true, modules: MODULES, tools: TOOLS })
      wrapper.vm.$.setupState.toolSearchQuery = 'CLOSE'
      await nextTick()
      expect(wrapper.vm.$.setupState.filteredTools.map((t) => t.id)).toEqual([2])
    })

    it('filters by description', async () => {
      const wrapper = mountDrawer({ open: true, modules: MODULES, tools: TOOLS })
      wrapper.vm.$.setupState.toolSearchQuery = 'resolve'
      await nextTick()
      expect(wrapper.vm.$.setupState.filteredTools.map((t) => t.id)).toEqual([2])
    })

    it('returns empty array for a module with no tools entry', async () => {
      const wrapper = mountDrawer({ open: true, modules: MODULES, tools: {} })
      expect(wrapper.vm.$.setupState.filteredTools).toEqual([])
    })
  })

  describe('selection logic', () => {
    it('getSelectedCount counts selected tools per module', () => {
      const wrapper = mountDrawer({
        open: true,
        modules: MODULES,
        tools: TOOLS,
        selectedTools: [1, 3],
      })
      expect(wrapper.vm.$.setupState.getSelectedCount('incident')).toBe(1)
      expect(wrapper.vm.$.setupState.getSelectedCount('asset')).toBe(1)
      expect(wrapper.vm.$.setupState.getSelectedCount('missing')).toBe(0)
    })

    it('toggleTool adds an id and removes it on second call', () => {
      const wrapper = mountDrawer({ open: true, modules: MODULES, tools: TOOLS })
      const { toggleTool, selectedToolIds } = wrapper.vm.$.setupState
      toggleTool(1)
      expect(selectedToolIds.has(1)).toBe(true)
      toggleTool(1)
      expect(selectedToolIds.has(1)).toBe(false)
    })

    it('initialises selectedToolIds from the selectedTools prop', () => {
      const wrapper = mountDrawer({ selectedTools: [1, 2] })
      expect([...wrapper.vm.$.setupState.selectedToolIds]).toEqual([1, 2])
    })

    it('resets selectedToolIds when the selectedTools prop changes', async () => {
      const wrapper = mountDrawer({ selectedTools: [1] })
      await wrapper.setProps({ selectedTools: [2, 3] })
      expect([...wrapper.vm.$.setupState.selectedToolIds]).toEqual([2, 3])
    })
  })

  describe('handleAdd', () => {
    it('emits update:selectedTools, add and update:open=false with selected ids', () => {
      const wrapper = mountDrawer({ open: true, modules: MODULES, tools: TOOLS })
      const state = wrapper.vm.$.setupState
      state.toggleTool(1)
      state.toggleTool(2)
      state.handleAdd()
      expect(wrapper.emitted('update:selectedTools')[0]).toEqual([[1, 2]])
      expect(wrapper.emitted('add')[0]).toEqual([[1, 2]])
      expect(wrapper.emitted('update:open')[0]).toEqual([false])
    })

    it('emits an empty list when nothing is selected', () => {
      const wrapper = mountDrawer({ open: true, modules: MODULES, tools: TOOLS })
      wrapper.vm.$.setupState.handleAdd()
      expect(wrapper.emitted('add')[0]).toEqual([[]])
    })
  })

  describe('search reset', () => {
    it('clears the search query when the drawer is opened', async () => {
      const wrapper = mountDrawer({ open: false, modules: MODULES, tools: TOOLS })
      wrapper.vm.$.setupState.toolSearchQuery = 'incident'
      await nextTick()
      await wrapper.setProps({ open: true })
      expect(wrapper.vm.$.setupState.toolSearchQuery).toBe('')
    })
  })

  describe('groups / sub-grouping', () => {
    it('splits the selected module into its named groups', () => {
      const wrapper = mountDrawer({ open: true, modules: MODULES, tools: TOOLS, groups: GROUPS })
      const groups = wrapper.vm.$.setupState.filteredGroups
      expect(groups.map((g) => g.name)).toEqual(['Manage', 'Resolve'])
      expect(groups[0].tools.map((t) => t.id)).toEqual([1])
    })

    it('filters tools inside each group and drops groups the search empties', async () => {
      const wrapper = mountDrawer({ open: true, modules: MODULES, tools: TOOLS, groups: GROUPS })
      wrapper.vm.$.setupState.toolSearchQuery = 'close'
      await nextTick()
      expect(wrapper.vm.$.setupState.filteredGroups.map((g) => g.name)).toEqual(['Resolve'])
    })

    it('returns no groups for a module missing from the groups prop', () => {
      const wrapper = mountDrawer({ open: true, modules: MODULES, tools: TOOLS, groups: {} })
      expect(wrapper.vm.$.setupState.filteredGroups).toEqual([])
    })

    it('renders group name headings in the tool panel', () => {
      const wrapper = mountDrawer({ open: true, modules: MODULES, tools: TOOLS, groups: GROUPS })
      expect(wrapper.text()).toContain('Manage')
      expect(wrapper.text()).toContain('Resolve')
    })
  })

  describe('parent/child module nesting', () => {
    const PARENT_MODULES = [
      { key: 'incident', name: 'incident', toolCount: 2 },
      {
        key: 'asset',
        name: 'asset',
        toolCount: 2,
        isParent: true,
        childKeys: ['asset_hardware', 'asset_software'],
      },
      { key: 'asset_hardware', name: 'asset_hardware', toolCount: 1, parentKey: 'asset' },
      { key: 'asset_software', name: 'asset_software', toolCount: 1, parentKey: 'asset' },
    ]
    const PARENT_TOOLS = {
      incident: TOOLS.incident,
      asset_hardware: [
        { id: 10, name: 'Scan Hardware', description: 'Discover hardware', icon: 'search' },
      ],
      asset_software: [
        { id: 11, name: 'Scan Software', description: 'Discover software', icon: 'search' },
      ],
    }

    it('auto-selects the first non-parent module on mount', () => {
      const wrapper = mountDrawer({ open: true, modules: PARENT_MODULES, tools: PARENT_TOOLS })
      expect(wrapper.vm.$.setupState.selectedModule).toBe('incident')
    })

    it('keeps child rows hidden until their parent is expanded', () => {
      const wrapper = mountDrawer({ open: true, modules: PARENT_MODULES, tools: PARENT_TOOLS })
      expect(wrapper.vm.$.setupState.visibleModules.map((m) => m.key)).toEqual([
        'incident',
        'asset',
      ])
    })

    it('expands a parent and selects its first child on click', () => {
      const wrapper = mountDrawer({ open: true, modules: PARENT_MODULES, tools: PARENT_TOOLS })
      wrapper.vm.$.setupState.selectRailEntry(PARENT_MODULES[1])
      expect(wrapper.vm.$.setupState.expandedParents.has('asset')).toBe(true)
      expect(wrapper.vm.$.setupState.selectedModule).toBe('asset_hardware')
      expect(wrapper.vm.$.setupState.visibleModules.map((m) => m.key)).toEqual([
        'incident',
        'asset',
        'asset_hardware',
        'asset_software',
      ])
    })

    it('collapses an expanded parent on a second click', () => {
      const wrapper = mountDrawer({ open: true, modules: PARENT_MODULES, tools: PARENT_TOOLS })
      const { selectRailEntry } = wrapper.vm.$.setupState
      selectRailEntry(PARENT_MODULES[1])
      selectRailEntry(PARENT_MODULES[1])
      expect(wrapper.vm.$.setupState.expandedParents.has('asset')).toBe(false)
    })

    it('selects a child module directly without touching expansion state', () => {
      const wrapper = mountDrawer({ open: true, modules: PARENT_MODULES, tools: PARENT_TOOLS })
      wrapper.vm.$.setupState.selectRailEntry(PARENT_MODULES[3])
      expect(wrapper.vm.$.setupState.selectedModule).toBe('asset_software')
      expect(wrapper.vm.$.setupState.expandedParents.has('asset')).toBe(false)
    })

    it("sums selections across a parent's children for the badge count", () => {
      const wrapper = mountDrawer({
        open: true,
        modules: PARENT_MODULES,
        tools: PARENT_TOOLS,
        selectedTools: [10, 11],
      })
      expect(wrapper.vm.$.setupState.getSelectedCount('asset')).toBe(2)
      expect(wrapper.vm.$.setupState.getSelectedCount('asset_hardware')).toBe(1)
    })
  })
})
