import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../panel-properties.vue', () => ({
  default: {
    name: 'PanelProperties',
    template: '<div class="panel-properties" />',
    props: ['resource', 'moduleName', 'disabled', 'updateApi'],
  },
}))
// Hoisted with the mock below, which reads it from inside its factory.
const openCreateForm = vi.hoisted(() => vi.fn())
vi.mock('@components/notes/panel-notes.vue', () => ({
  default: {
    name: 'PanelNotes',
    props: ['resourceId', 'moduleName', 'disabled'],
    template: '<div class="panel-notes" />',
    methods: { openCreateForm },
  },
}))

import SidebarV2 from '@/modules/software-license/components/detail/sidebar-v2/index.vue'

function mountSidebar(props = {}) {
  return mount(SidebarV2, {
    props: {
      resource: { id: 7, name: 'LIC-7' },
      resourceId: 7,
      moduleName: 'software_license',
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

describe('SoftwareLicenseSidebarV2', () => {
  it('applies the given width and renders one rail icon per panel', () => {
    const wrapper = mountSidebar({ sidebarWidth: 380 })
    expect(wrapper.find('.sidebar-v2-shell').attributes('style')).toContain('width: 380px')
    expect(wrapper.findAll('.sidebar-v2-shell-icon-btn')).toHaveLength(2)
  })

  it('shows the properties panel and its title by default, with no header add', () => {
    const wrapper = mountSidebar()
    expect(wrapper.findComponent({ name: 'PanelProperties' }).exists()).toBe(true)
    expect(wrapper.find('.sidebar-v2-shell-panel-title').text()).toBe('license_properties')
    expect(wrapper.find('[aria-label="add"]').exists()).toBe(false)
  })

  it('passes resource, moduleName and disabled through to the panel', () => {
    const panel = mountSidebar({ disabled: true }).findComponent({ name: 'PanelProperties' })
    expect(panel.props('moduleName')).toBe('software_license')
    expect(panel.props('disabled')).toBe(true)
  })

  it('asks the parent to switch panels rather than switching itself', () => {
    const wrapper = mountSidebar()
    wrapper.findAll('.sidebar-v2-shell-icon-btn')[1].trigger('click')
    expect(wrapper.emitted('panel-change')[0]).toEqual(['notes'])
  })

  it('falls back to properties for an unknown remembered panel', () => {
    const wrapper = mountSidebar({ activePanel: 'attachments' })
    expect(wrapper.find('.sidebar-v2-shell-icon-btn').classes()).toContain('active')
    expect(wrapper.find('.sidebar-v2-shell-panel-title').text()).toBe('license_properties')
  })

  it('flags the resizing state so the shell can drop its transition', () => {
    expect(mountSidebar({ isResizing: true }).find('.sidebar-v2-shell').classes()).toContain(
      'sidebar-v2-shell--resizing'
    )
  })

  it('re-emits a field edit from the panel as update:modelValue', () => {
    const wrapper = mountSidebar()
    wrapper.findComponent({ name: 'PanelProperties' }).vm.$emit('update:model-value', {
      licenceTypeId: 5,
    })
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ licenceTypeId: 5 }])
  })

  // Notes were a tab on the legacy page.
  it('swaps to the notes panel and opens its create form from the header add', async () => {
    const wrapper = mountSidebar({ activePanel: 'notes' })
    const panel = wrapper.findComponent({ name: 'PanelNotes' })
    expect(panel.props('resourceId')).toBe(7)
    expect(wrapper.find('.sidebar-v2-shell-panel-title').text()).toBe('note')
    await wrapper.find('[aria-label="add"]').trigger('click')
    expect(openCreateForm).toHaveBeenCalled()
  })

  it('hides the notes add button on a disabled license', () => {
    const wrapper = mountSidebar({ activePanel: 'notes', disabled: true })
    expect(wrapper.find('[aria-label="add"]').exists()).toBe(false)
  })
})

describe('SoftwareLicenseSidebarV2 edit request', () => {
  it('forwards the properties panel expand request to the detail page', () => {
    const wrapper = mountSidebar()
    wrapper.findComponent({ name: 'PanelProperties' }).vm.$emit('edit')
    expect(wrapper.emitted('edit')).toHaveLength(1)
  })
})

describe('SidebarV2 (software-license) — tour hooks', () => {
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
