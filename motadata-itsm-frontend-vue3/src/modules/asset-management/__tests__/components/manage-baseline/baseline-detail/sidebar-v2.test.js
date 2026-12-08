/**
 * Test type: Component
 * Covers: modules/asset-management/components/manage-baseline/baseline-detail/sidebar-v2/index.vue
 * and its panel-properties.vue
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
const usePinnedFields = vi.fn()
const useCustomizableLayout = vi.fn()
vi.mock('@/composables/usePinnedFields', () => ({ usePinnedFields }))
vi.mock('@/composables/useCustomizableLayout', () => ({ useCustomizableLayout }))
vi.mock('@/components/sidebar-v2/field-filter-dropdown.vue', () => ({
  default: { name: 'FieldFilterDropdown', template: '<div />' },
}))
vi.mock('@/components/detail-field-row/field-row.vue', () => ({
  default: {
    name: 'FieldRow',
    props: { label: String },
    template: '<div class="field-row" :data-label="label"><slot /></div>',
  },
}))

import SidebarV2 from '@/modules/asset-management/components/manage-baseline/baseline-detail/sidebar-v2/index.vue'

function mountSidebar(props = {}) {
  return mount(SidebarV2, {
    props: {
      resource: { id: 1, status: 'draft', technicianIds: [] },
      resourceId: 1,
      moduleName: 'baseline',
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
        MCollapsePanel: { template: '<section><slot name="header" /><slot /></section>' },
      },
    },
  })
}

describe('BaselineSidebarV2', () => {
  beforeEach(() => {
    usePinnedFields.mockClear()
    useCustomizableLayout.mockClear()
  })

  it('rails only the properties panel, as the legacy page had no notes or attachments', () => {
    const ids = mountSidebar()
      .findAll('[data-panel]')
      .map((b) => b.attributes('data-panel'))
    expect(ids).toEqual(['properties'])
  })

  it('falls back to properties for an unknown saved panel', () => {
    const w = mountSidebar({ activePanel: 'notes' })
    expect(w.findComponent({ name: 'BaselinePanelProperties' }).exists()).toBe(true)
  })

  it('emits panel-change from the rail', async () => {
    const w = mountSidebar()
    await w.find('[data-panel="properties"]').trigger('click')
    expect(w.emitted('panel-change')[0]).toEqual(['properties'])
  })

  // Admin detail pages carry no pin/unpin and no customised layout.
  it('never touches pin or layout preferences, and renders no layout footer', () => {
    const w = mountSidebar()
    expect(usePinnedFields).not.toHaveBeenCalled()
    expect(useCustomizableLayout).not.toHaveBeenCalled()
    expect(w.findComponent({ name: 'PanelLayoutFooter' }).exists()).toBe(false)
    expect(w.findComponent({ name: 'FieldPinButton' }).exists()).toBe(false)
  })

  it('renders every field read-only, key fields before system fields', () => {
    const labels = mountSidebar()
      .findAll('.field-row')
      .map((r) => r.attributes('data-label'))
    expect(labels).toEqual([
      'status',
      'asset_type',
      'published_on',
      'total_asset',
      'notify_to',
      'created_by',
      'created_date',
      'updated_on',
    ])
  })

  it('has no tour trigger on the rail', () => {
    expect(mountSidebar().findComponent({ name: 'DetailTourTrigger' }).exists()).toBe(false)
  })
})
