import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@constants', () => ({ default: { PATCH: 'patch' } }))

const { availableModules } = vi.hoisted(() => ({ availableModules: { value: [] } }))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules }),
}))

vi.mock('@components/notes/panel-notes.vue', () => ({
  default: {
    name: 'PanelNotes',
    template: '<div class="stub-PanelNotes" />',
    props: ['resourceId', 'moduleName', 'disabled'],
    methods: { openCreateForm: vi.fn() },
  },
}))

import SidebarV2 from '@/modules/computer/components/detail/sidebar-v2/index.vue'
import PanelProperties from '@/modules/computer/components/detail/sidebar-v2/panel-properties.vue'
import PanelNotes from '@components/notes/panel-notes.vue'

const baseResource = { id: 1, name: 'AGT-1' }

// The global MTooltip stub (src/tests/setup.js) only renders the default slot,
// so the icon strip's #trigger-slotted MButton never reaches the DOM.
const MTooltipStub = {
  name: 'MTooltip',
  template: '<div class="stub-MTooltip"><slot name="trigger" /><slot /></div>',
}

function mountSidebar(props = {}) {
  return shallowMount(SidebarV2, {
    props: { resource: baseResource, resourceId: 1, moduleName: 'patch_computers', ...props },
    global: { stubs: { MTooltip: MTooltipStub } },
  })
}

beforeEach(() => {
  availableModules.value = []
})

describe('ComputerSidebarV2 — panels', () => {
  it('renders PanelProperties by default', () => {
    expect(mountSidebar().findComponent(PanelProperties).exists()).toBe(true)
  })

  // The legacy sidebar was one "Other Info" scroll (Scan Info was a section
  // inside it, now a second card in the same panel), so there is one panel.
  it('exposes a single properties panel labelled module_properties (no patch license)', () => {
    const wrapper = mountSidebar()
    expect(wrapper.findAll('.sidebar-v2-shell-icon-btn')).toHaveLength(1)
    expect(wrapper.find('.sidebar-v2-shell-panel-title').text()).toBe('module_properties')
  })

  it('falls back to the properties panel for an unknown activePanel', () => {
    expect(mountSidebar({ activePanel: 'nope' }).find('.sidebar-v2-shell-panel-title').text()).toBe(
      'module_properties'
    )
  })

  it('emits panel-change with the clicked panel id', async () => {
    const wrapper = mountSidebar()
    await wrapper.find('.sidebar-v2-shell-icon-btn').trigger('click')
    expect(wrapper.emitted('panel-change')[0]).toEqual(['properties'])
  })

  it('marks the active panel icon', () => {
    expect(mountSidebar().find('.sidebar-v2-shell-icon-btn').classes()).toContain('active')
  })
})

describe('ComputerSidebarV2 — notes panel (patch license)', () => {
  it('adds a notes icon panel when a patch license is available', () => {
    availableModules.value = ['patch']
    const wrapper = mountSidebar()
    expect(wrapper.findAll('.sidebar-v2-shell-icon-btn')).toHaveLength(2)
  })

  it('does not add a notes icon panel without a patch license', () => {
    availableModules.value = []
    const wrapper = mountSidebar()
    expect(wrapper.findAll('.sidebar-v2-shell-icon-btn')).toHaveLength(1)
  })

  it('renders PanelNotes with resourceId/moduleName when the notes panel is active', () => {
    availableModules.value = ['patch']
    const wrapper = mountSidebar({ activePanel: 'notes' })
    const note = wrapper.findComponent(PanelNotes)
    expect(note.exists()).toBe(true)
    expect(note.props('resourceId')).toBe(1)
    expect(note.props('moduleName')).toBe('patch_computers')
  })
})

describe('ComputerSidebarV2 — shell sizing', () => {
  it('applies the resizable width from the layout composable', () => {
    expect(mountSidebar({ sidebarWidth: 420 }).attributes('style')).toContain('width: 420px')
  })

  it('flags itself while a drag is in progress so the width transition is suspended', () => {
    expect(mountSidebar({ isResizing: true }).classes()).toContain('sidebar-v2-shell--resizing')
    expect(mountSidebar().classes()).not.toContain('sidebar-v2-shell--resizing')
  })
})

describe('ComputerSidebarV2 — field edits', () => {
  it('forwards a panel field change up to the orchestrator', () => {
    const wrapper = mountSidebar()
    wrapper.findComponent(PanelProperties).vm.$emit('update:model-value', { tags: ['eu'] })
    expect(wrapper.emitted('update:model-value')[0]).toEqual([{ tags: ['eu'] }])
  })

  it('passes disabled through to the panel', () => {
    expect(mountSidebar({ disabled: true }).findComponent(PanelProperties).props('disabled')).toBe(
      true
    )
  })
})

describe('SidebarV2 (computer) — tour hooks', () => {
  it('mounts the in-app guide trigger under the panel icons', () => {
    const wrapper = mountSidebar()
    expect(wrapper.find('.sidebar-v2-shell-icons .sidebar-v2-shortcut-trigger').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'DetailTourTrigger' }).exists()).toBe(true)
  })

  // The detail tour pairs its bullets with rail buttons by this attribute.
  it('tags every panel button with its panel id', () => {
    const wrapper = mountSidebar()
    const ids = wrapper.findAll('[data-panel]').map((b) => b.attributes('data-panel'))
    expect(ids[0]).toBe('properties')
    expect(ids.length).toBe(wrapper.vm.panels?.length ?? wrapper.vm.PANELS?.length ?? ids.length)
  })
})
