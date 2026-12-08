/**
 * Test type: Component
 * Covers: modules/purchase/components/detail/detail-v2.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { h, ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/composables/useDetailLayout', () => ({
  useDetailLayout: () => ({
    sidebarWidth: ref(444),
    activePanel: ref('properties'),
    isResizing: ref(false),
    startResize: vi.fn(),
    setActivePanel: vi.fn(),
  }),
}))

vi.mock('@/components/resize-handle.vue', () => ({
  default: { name: 'ResizeHandle', template: '<div />' },
}))
vi.mock('@/modules/purchase/components/detail/header-v2.vue', () => ({
  default: { name: 'HeaderV2', template: '<div class="stub-HeaderV2" />' },
}))
vi.mock('@/modules/purchase/components/detail/primary-row-v2.vue', () => ({
  default: { name: 'PrimaryRowV2', template: '<div />' },
}))
vi.mock('@/modules/purchase/components/detail/sidebar-v2/index.vue', () => ({
  default: { name: 'SidebarV2', template: '<div />' },
}))

import DetailV2 from '@/modules/purchase/components/detail/detail-v2.vue'

const TabBody = { name: 'TabBody', template: '<div class="tab-body" />' }

function mountDetail(slots = {}) {
  return mount(DetailV2, {
    slots,
    props: {
      resource: { id: 1, name: 'PO-1' },
      moduleName: 'purchase',
      updateApi: vi.fn(),
      allowedTabs: [{ id: 'overview', name: 'Overview' }],
      activeTabKey: 'overview',
      tabComponent: TabBody,
    },
  })
}

describe('PurchaseDetailV2 tabs slot', () => {
  it('renders the built-in tab bar and active tab body when no tabs slot is given', () => {
    const wrapper = mountDetail()
    expect(wrapper.find('.stub-MTab').exists()).toBe(true)
    expect(wrapper.find('.tab-body').exists()).toBe(true)
  })

  it('replaces the tab bar and body with a provided tabs slot', () => {
    const wrapper = mountDetail({ tabs: '<div class="approval-tabs" />' })
    expect(wrapper.find('.approval-tabs').exists()).toBe(true)
    expect(wrapper.find('.stub-MTab').exists()).toBe(false)
    expect(wrapper.find('.tab-body').exists()).toBe(false)
  })

  // The replacement strip pins itself to the scroll column, not the window.
  it('hands the tabs slot an affix container that resolves to the left scroll column', () => {
    let slotProps
    const wrapper = mountDetail({
      tabs: (props) => {
        slotProps = props
        return h('div', { class: 'approval-tabs' })
      },
    })
    expect(typeof slotProps.getAffixContainer).toBe('function')
    expect(slotProps.getAffixContainer()).toBe(wrapper.find('.detail-v2-left-scroll').element)
  })
})

describe('DetailV2 (purchase) — tour', () => {
  it('renders the tour in its detail variant', () => {
    const tour = mountDetail().findComponent({ name: 'GuidedTour' })
    expect(tour.exists()).toBe(true)
    expect(tour.props('variant') ?? tour.attributes('variant')).toBe('detail')
  })
})
