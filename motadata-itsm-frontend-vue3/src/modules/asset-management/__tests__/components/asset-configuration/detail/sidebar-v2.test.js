/**
 * Test type: Component
 * Covers: modules/asset-management/components/asset-configuration/detail/sidebar-v2/index.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock(
  '@/modules/asset-management/components/asset-configuration/detail/sidebar-v2/panel-properties.vue',
  () => ({
    default: {
      name: 'PanelProperties',
      props: ['resource', 'moduleName', 'disabled'],
      emits: ['update:model-value'],
      template: '<div class="panel-properties" />',
    },
  })
)

import SidebarV2 from '@/modules/asset-management/components/asset-configuration/detail/sidebar-v2/index.vue'

function mountSidebar(props = {}) {
  return mount(SidebarV2, {
    props: { resource: { id: 1 }, moduleName: 'asset_configuration', ...props },
    global: {
      stubs: {
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: { template: '<button @click="$emit(\'click\')"><slot /></button>' },
        MIcon: { template: '<i />' },
      },
    },
  })
}

describe('AssetConfigurationSidebarV2', () => {
  it('rails only the properties panel, as legacy had no notes or attachments', () => {
    const ids = mountSidebar()
      .findAll('[data-panel]')
      .map((b) => b.attributes('data-panel'))
    expect(ids).toEqual(['properties'])
  })

  it('passes disabled down and relays field edits', () => {
    const w = mountSidebar({ disabled: true })
    const panel = w.findComponent({ name: 'PanelProperties' })
    expect(panel.props('disabled')).toBe(true)
    panel.vm.$emit('update:model-value', { notifiedTechnicians: [1] })
    expect(w.emitted('update:model-value')[0]).toEqual([{ notifiedTechnicians: [1] }])
  })

  it('falls back to properties for an unknown saved panel', () => {
    expect(mountSidebar({ activePanel: 'notes' }).find('.panel-properties').exists()).toBe(true)
  })

  it('emits panel-change from the rail', async () => {
    const w = mountSidebar()
    await w.find('[data-panel="properties"]').trigger('click')
    expect(w.emitted('panel-change')[0]).toEqual(['properties'])
  })

  it('has no tour trigger on the rail', () => {
    expect(mountSidebar().findComponent({ name: 'DetailTourTrigger' }).exists()).toBe(false)
  })
})
