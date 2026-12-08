/**
 * Test type: Component
 * Covers: modules/asset-management/components/manage-baseline/baseline-detail/detail-v2.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { h, ref, markRaw } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useDetailLayout', () => ({
  useDetailLayout: (opts) => {
    layoutKeys.push(opts.storageKey)
    return {
      sidebarWidth: ref(440),
      activePanel: ref('properties'),
      isResizing: ref(false),
      startResize: vi.fn(),
      setActivePanel: vi.fn(),
    }
  },
}))
vi.mock('@/components/resize-handle.vue', () => ({
  default: { name: 'ResizeHandle', template: '<div />' },
}))
vi.mock(
  '@/modules/asset-management/components/manage-baseline/baseline-detail/header-v2.vue',
  () => ({
    default: { name: 'HeaderV2', template: '<div><slot name="actions" /></div>' },
  })
)
vi.mock(
  '@/modules/asset-management/components/manage-baseline/baseline-detail/primary-row-v2.vue',
  () => ({ default: { name: 'PrimaryRowV2', template: '<div />' } })
)
vi.mock(
  '@/modules/asset-management/components/manage-baseline/baseline-detail/sidebar-v2/index.vue',
  () => ({ default: { name: 'SidebarV2', props: ['disabled', 'moduleName'], template: '<div />' } })
)
const layoutKeys = []

import DetailV2 from '@/modules/asset-management/components/manage-baseline/baseline-detail/detail-v2.vue'

const TabBody = markRaw({
  name: 'TabBody',
  props: ['disabled', 'resource'],
  emits: ['refresh'],
  template: '<div class="tab-body" />',
})

function mountDetail({ resource = {}, slots = {}, ...props } = {}) {
  return mount(DetailV2, {
    slots,
    props: {
      resource: { id: 1, name: 'BSL-1', createdById: 2, createdAt: 10, ...resource },
      moduleName: 'baseline',
      updateApi: vi.fn(),
      allowedTabs: [{ id: 'baselineAttributeTab', name: 'attribute' }],
      activeTabKey: 'baselineAttributeTab',
      tabComponent: TabBody,
      tabComponentProps: { disabled: true },
      ...props,
    },
  })
}

describe('BaselineDetailV2', () => {
  it('leads the description card with the creator and created time', () => {
    const w = mountDetail()
    expect(w.find('.dv2-desc-header').text()).toContain('created_at_ago')
    expect(w.find('.dv2-desc-text').exists()).toBe(false)
  })

  it('renders the description, sanitised, above the tabs', () => {
    const w = mountDetail({ resource: { description: 'Hi<script>x()</script>' } })
    const html = w.find('.dv2-desc-text').html()
    expect(html).toContain('Hi')
    expect(html).not.toContain('<script>')
  })

  it('hands the tab the live record and its read-only gate', () => {
    const tab = mountDetail().findComponent(TabBody)
    expect(tab.props()).toMatchObject({ disabled: true, resource: { id: 1 } })
  })

  it('relays a tab refresh to the host', () => {
    const w = mountDetail()
    w.findComponent(TabBody).vm.$emit('refresh', ['x'])
    expect(w.emitted('refresh')[0]).toEqual([['x']])
  })

  it('emits tab changes to the host', () => {
    const w = mountDetail()
    w.vm.$.setupState.localActiveTabKey = 'baselineAutoAssignmentTab'
    expect(w.emitted('update:activeTabKey')[0]).toEqual(['baselineAutoAssignmentTab'])
  })

  it('lets a host replace the tab region, handing it the affix container', () => {
    let slotProps
    const w = mountDetail({
      slots: {
        tabs: (p) => {
          slotProps = p
          return h('div', { class: 'host-tabs' })
        },
      },
    })
    expect(w.find('.host-tabs').exists()).toBe(true)
    expect(w.find('.tab-body').exists()).toBe(false)
    expect(slotProps.getAffixContainer()).toBe(w.find('.detail-v2-left-scroll').element)
  })

  it('keeps its own sidebar layout key and passes disabled to the sidebar', () => {
    const w = mountDetail({ disabled: true })
    expect(layoutKeys).toContain('baseline-detail-v2-layout')
    expect(w.findComponent({ name: 'SidebarV2' }).props()).toMatchObject({
      disabled: true,
      moduleName: 'baseline',
    })
  })

  it('renders no guided tour', () => {
    expect(mountDetail().findComponent({ name: 'GuidedTour' }).exists()).toBe(false)
  })
})
