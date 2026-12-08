/**
 * Test type: Component
 * Covers: modules/asset-management/components/asset-configuration/detail/detail-v2.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref, markRaw } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useDetailLayout', () => ({
  useDetailLayout: () => ({
    sidebarWidth: ref(440),
    activePanel: ref('properties'),
    isResizing: ref(false),
    startResize: vi.fn(),
    setActivePanel: vi.fn(),
  }),
}))
vi.mock('@/components/resize-handle.vue', () => ({
  default: { name: 'ResizeHandle', template: '<div />' },
}))
vi.mock('@/modules/asset-management/components/asset-configuration/detail/header-v2.vue', () => ({
  default: {
    name: 'HeaderV2',
    template: '<div class="header"><slot name="before-title" /><slot name="actions" /></div>',
  },
}))
vi.mock(
  '@/modules/asset-management/components/asset-configuration/detail/primary-row-v2.vue',
  () => ({
    default: { name: 'PrimaryRowV2', template: '<div />' },
  })
)
vi.mock(
  '@/modules/asset-management/components/asset-configuration/detail/sidebar-v2/index.vue',
  () => ({
    default: { name: 'SidebarV2', props: ['disabled'], template: '<div />' },
  })
)

import DetailV2 from '@/modules/asset-management/components/asset-configuration/detail/detail-v2.vue'

const TabBody = markRaw({
  name: 'TabBody',
  props: ['disabled', 'resourceId', 'moduleName', 'resource', 'updateApi'],
  emits: ['refresh'],
  template: '<div class="tab-body" />',
})

function mountDetail({ resource = {}, slots = {}, ...props } = {}) {
  return mount(DetailV2, {
    slots,
    props: {
      resource: { id: 1, name: 'AC-1', displayName: 'USB block', ...resource },
      moduleName: 'asset_configuration',
      updateApi: vi.fn(),
      allowedTabs: [
        { id: 'computers', name: 'Endpoints' },
        { id: 'activity', name: 'Audit' },
      ],
      activeTabKey: 'computers',
      tabComponent: TabBody,
      ...props,
    },
    global: { stubs: { FlotoUserDrawer: { template: '<i class="creator" />' } } },
  })
}

describe('AssetConfigurationDetailV2', () => {
  it('leads with the creator line the legacy header carried', () => {
    const wrapper = mountDetail({ resource: { createdById: 9, createdAt: 100 } })
    expect(wrapper.find('.dv2-desc-header .creator').exists()).toBe(true)
    expect(wrapper.find('.dv2-desc-time').text()).toBe('created_at_ago')
  })

  it('hides the creator line without a creator, as legacy did', () => {
    expect(mountDetail().find('.dv2-desc-header').exists()).toBe(false)
  })

  it('renders a description above the tabs when the record has one', () => {
    const wrapper = mountDetail({ resource: { description: '<p>Blocks USB</p>' } })
    expect(wrapper.find('.dv2-desc-text').html()).toContain('Blocks USB')
  })

  it('passes the record, module and update api to the tab body', () => {
    const updateApi = vi.fn()
    const tab = mountDetail({
      updateApi,
      tabComponentProps: { moduleName: 'audit_mod' },
    }).findComponent(TabBody)
    expect(tab.props()).toMatchObject({
      resourceId: 1,
      moduleName: 'audit_mod',
      updateApi,
    })
    expect(tab.props('disabled')).toBeFalsy()
  })

  it('disables the tab body on a disabled host or a disabled tab', () => {
    expect(mountDetail({ disabled: true }).findComponent(TabBody).props('disabled')).toBe(true)
    expect(
      mountDetail({ tabComponentProps: { disabled: true } })
        .findComponent(TabBody)
        .props('disabled')
    ).toBe(true)
  })

  it('relays a tab refresh to the host', () => {
    const wrapper = mountDetail()
    wrapper.findComponent(TabBody).vm.$emit('refresh')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })

  it('emits tab changes to the host', () => {
    const wrapper = mountDetail()
    wrapper.vm.$.setupState.localActiveTabKey = 'activity'
    expect(wrapper.emitted('update:activeTabKey')[0]).toEqual(['activity'])
  })

  it('relays sidebar edits to the host', () => {
    const wrapper = mountDetail()
    wrapper.findComponent({ name: 'SidebarV2' }).vm.$emit('update:model-value', { a: 1 })
    expect(wrapper.emitted('update:model-value')[0]).toEqual([{ a: 1 }])
  })

  it('forwards the before-title and actions slots into the header', () => {
    const wrapper = mountDetail({
      slots: { 'before-title': '<a class="back" />', actions: '<b class="menu" />' },
    })
    expect(wrapper.find('.header .back').exists()).toBe(true)
    expect(wrapper.find('.header .menu').exists()).toBe(true)
  })

  it('renders no guided tour', () => {
    expect(mountDetail().findComponent({ name: 'GuidedTour' }).exists()).toBe(false)
  })
})
