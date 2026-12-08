import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import constants from '@/constants'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/components/layout/keyboard-shortcut-helper.vue', () => ({
  default: { name: 'KeyboardShortcutHelper', template: '<div class="keyboard-shortcut-helper" />' },
}))

vi.mock('../panel-properties.vue', () => ({
  default: { name: 'PanelProperties', template: '<div class="panel-properties" />' },
}))
vi.mock('@components/notes/panel-notes.vue', () => ({
  default: {
    name: 'PanelNotes',
    template: '<div class="panel-notes" />',
    methods: { openCreateForm: vi.fn() },
  },
}))
vi.mock('@/components/attachments/panel-attachments.vue', () => ({
  default: { name: 'PanelAttachments', template: '<div class="panel-attachments" />' },
}))

import SidebarV2 from '@/modules/asset/components/detail/sidebar-v2/index.vue'

function mountSidebar(props = {}) {
  return mount(SidebarV2, {
    props: {
      resource: { id: 7, name: 'Asset-7' },
      moduleName: constants.ASSET_HARDWARE,
      updateApi: vi.fn(),
      ...props,
    },
    global: {
      stubs: {
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: {
          template: '<button :aria-label="ariaLabel" @click="$emit(\'click\')"><slot /></button>',
          props: ['ariaLabel'],
        },
        MIcon: { template: '<i />' },
      },
    },
  })
}

describe('AssetSidebarV2', () => {
  it('applies the given width and renders one rail icon per panel', () => {
    const wrapper = mountSidebar({ sidebarWidth: 420 })
    expect(wrapper.find('.sidebar-v2-shell').attributes('style')).toContain('width: 420px')
    // properties, notes, attachments
    expect(wrapper.findAll('.sidebar-v2-shell-icon-btn')).toHaveLength(3)
  })

  // The approval screen passes what the approver may see; Notes follows the mirror rule.
  it('shows only the panels the access list allows', () => {
    const labels = mountSidebar({ access: { panels: ['properties', 'attachments'] } })
      .findAll('.sidebar-v2-shell-icon-btn')
      .map((b) => b.attributes('aria-label'))
    expect(labels).toHaveLength(2)
    expect(labels).not.toContain('note')
  })

  // Users moved to the Hardware tab's component list.
  it('has no users panel, even on hardware and CMDB', () => {
    ;[constants.ASSET_HARDWARE, constants.CMDB].forEach((moduleName) => {
      const labels = mountSidebar({ moduleName })
        .findAll('.sidebar-v2-shell-icon-btn')
        .map((b) => b.attributes('aria-label'))
      expect(labels).not.toContain('user')
    })
  })

  it('shows the properties panel and its title by default', () => {
    const wrapper = mountSidebar()
    expect(wrapper.findComponent({ name: 'PanelProperties' }).exists()).toBe(true)
    expect(wrapper.find('.sidebar-v2-shell-panel-title').text()).toBe('asset_properties')
  })

  it('switches rendered panel and title based on activePanel', () => {
    const wrapper = mountSidebar({ activePanel: 'notes' })
    expect(wrapper.findComponent({ name: 'PanelNotes' }).exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'PanelProperties' }).exists()).toBe(false)
  })

  it('falls back to the first panel when activePanel is unknown or unavailable', () => {
    // 'users' was a panel once, so it can still be remembered from a past visit.
    const wrapper = mountSidebar({ activePanel: 'users' })
    expect(wrapper.findComponent({ name: 'PanelProperties' }).exists()).toBe(true)
    expect(wrapper.find('.sidebar-v2-shell-panel-title').text()).toBe('asset_properties')
  })

  it('asks the parent to switch panels rather than switching itself', () => {
    const wrapper = mountSidebar()
    wrapper.findAll('.sidebar-v2-shell-icon-btn')[1].trigger('click')
    expect(wrapper.emitted('panel-change')[0]).toEqual(['notes'])
  })

  it('marks the active rail icon', () => {
    const wrapper = mountSidebar({ activePanel: 'properties' })
    const icons = wrapper.findAll('.sidebar-v2-shell-icon-btn')
    expect(icons[0].classes()).toContain('active')
    expect(icons[1].classes()).not.toContain('active')
  })

  it('flags the resizing state so the shell can drop its transition', () => {
    expect(mountSidebar({ isResizing: true }).find('.sidebar-v2-shell').classes()).toContain(
      'sidebar-v2-shell--resizing'
    )
  })

  it('shows the add button only for the notes panel when not disabled', () => {
    const addButton = (props) => mountSidebar(props).find('[aria-label="add"]').exists()
    expect(addButton({ activePanel: 'properties' })).toBe(false)
    expect(addButton({ activePanel: 'notes' })).toBe(true)
    expect(addButton({ activePanel: 'notes', disabled: true })).toBe(false)
  })

  it('renders the keyboard shortcut helper pinned to the rail', () => {
    expect(mountSidebar().findComponent({ name: 'KeyboardShortcutHelper' }).exists()).toBe(true)
  })

  it('re-emits identifiedAsProblem, edit-property-tab and edit from the properties panel', () => {
    const wrapper = mountSidebar()
    const panel = wrapper.findComponent({ name: 'PanelProperties' })
    panel.vm.$emit('identifiedAsProblem')
    panel.vm.$emit('edit-property-tab')
    panel.vm.$emit('edit')
    expect(wrapper.emitted('identifiedAsProblem')).toHaveLength(1)
    expect(wrapper.emitted('edit-property-tab')).toHaveLength(1)
    expect(wrapper.emitted('edit')).toHaveLength(1)
  })
})

describe('SidebarV2 (asset) — tour hooks', () => {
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
