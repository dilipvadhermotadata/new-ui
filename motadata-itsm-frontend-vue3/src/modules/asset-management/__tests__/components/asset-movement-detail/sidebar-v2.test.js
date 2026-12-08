/**
 * Test type: Component
 * Covers: modules/asset-management/components/asset-movement-detail/sidebar-v2/index.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock(
  '@/modules/asset-management/components/asset-movement-detail/sidebar-v2/panel-properties.vue',
  () => ({
    default: {
      name: 'PanelProperties',
      props: ['isDraft', 'isTransferReceived', 'isApproval', 'disabled'],
      template: '<div class="panel-properties" />',
    },
  })
)
vi.mock('@components/notes/panel-notes.vue', () => ({
  default: {
    name: 'PanelNotes',
    props: ['disabled'],
    template: '<div class="panel-notes" />',
    methods: { openCreateForm: vi.fn() },
  },
}))
vi.mock('@/components/attachments/panel-attachments.vue', () => ({
  default: {
    name: 'PanelAttachments',
    props: ['disabled'],
    template: '<div class="panel-attachments" />',
  },
}))

import SidebarV2 from '@/modules/asset-management/components/asset-movement-detail/sidebar-v2/index.vue'

function mountSidebar(props = {}) {
  return mount(SidebarV2, {
    props: {
      resource: { id: 1 },
      resourceId: 1,
      moduleName: 'asset_movement',
      updateApi: vi.fn(),
      ...props,
    },
    global: {
      stubs: {
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: {
          props: ['ariaLabel'],
          template: '<button :data-label="ariaLabel" @click="$emit(\'click\')"><slot /></button>',
        },
        MIcon: { template: '<i />' },
      },
    },
  })
}

describe('AssetMovementSidebarV2', () => {
  it('rails properties, notes and attachments', () => {
    const ids = mountSidebar()
      .findAll('[data-panel]')
      .map((b) => b.attributes('data-panel'))
    expect(ids).toEqual(['properties', 'notes', 'attachments'])
  })

  it('passes the edit-gate state down to the properties panel', () => {
    const panel = mountSidebar({
      isDraft: true,
      isTransferReceived: true,
      isApproval: true,
    }).findComponent({ name: 'PanelProperties' })
    expect(panel.props()).toMatchObject({
      isDraft: true,
      isTransferReceived: true,
      isApproval: true,
    })
  })

  it('emits panel-change from the rail', async () => {
    const wrapper = mountSidebar()
    await wrapper.find('[data-panel="notes"]').trigger('click')
    expect(wrapper.emitted('panel-change')[0]).toEqual(['notes'])
  })

  // The legacy Notes tab was `alwaysEditable`; only the approval screen read it only.
  it('keeps notes editable on a closed movement, read-only on the approval screen', () => {
    const open = mountSidebar({ activePanel: 'notes', disabled: true })
    expect(open.findComponent({ name: 'PanelNotes' }).props('disabled')).toBe(false)
    expect(open.find('[data-label="add"]').exists()).toBe(true)
    const approval = mountSidebar({ activePanel: 'notes', isApproval: true })
    expect(approval.findComponent({ name: 'PanelNotes' }).props('disabled')).toBe(true)
    expect(approval.find('[data-label="add"]').exists()).toBe(false)
  })

  it('applies the attachments gate it is given', () => {
    const panel = mountSidebar({
      activePanel: 'attachments',
      attachmentsDisabled: true,
    }).findComponent({ name: 'PanelAttachments' })
    expect(panel.props('disabled')).toBe(true)
  })

  it('falls back to properties for an unknown saved panel', () => {
    expect(mountSidebar({ activePanel: 'gone' }).find('.panel-properties').exists()).toBe(true)
  })

  // Asset movement ships without the detail tour.
  it('has no tour trigger on the rail', () => {
    expect(mountSidebar().findComponent({ name: 'DetailTourTrigger' }).exists()).toBe(false)
  })
})
