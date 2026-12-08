import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

// Real refs, not plain objects — the template unwraps them into props.
const { layout } = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  return {
    layout: {
      sidebarWidth: ref(380),
      activePanel: ref('properties'),
      isResizing: ref(false),
      startResize: vi.fn(),
      setActivePanel: vi.fn(),
    },
  }
})
vi.mock('@/composables/useDetailLayout', () => ({
  useDetailLayout: vi.fn(() => layout),
}))

import { useDetailLayout } from '@/composables/useDetailLayout'
import DetailV2 from '@/modules/computer/components/detail/detail-v2.vue'
import SidebarV2 from '@/modules/computer/components/detail/sidebar-v2/index.vue'
import HeaderV2 from '@/modules/computer/components/detail/header-v2.vue'
import PrimaryRowV2 from '@/modules/computer/components/detail/primary-row-v2.vue'

const TabStub = {
  name: 'TabStub',
  props: ['resource', 'resourceId', 'moduleName', 'disabled', 'updateApi'],
  template: '<div class="tab-stub" />',
}

const baseResource = { id: 7, name: 'AGT-7', hostName: 'DESKTOP-1' }

function mountDetail(props = {}, options = {}) {
  return shallowMount(DetailV2, {
    props: {
      resource: baseResource,
      moduleName: 'patch_computers',
      updateApi: vi.fn(),
      tabComponent: TabStub,
      allowedTabs: [
        { id: 'patches', name: 'Patches', icon: 'icon-patches' },
        { id: 'note', name: 'Notes', icon: 'icon-note' },
      ],
      activeTabKey: 'patches',
      ...props,
    },
    ...options,
    // The layout lives in the shared shell; render it so its slots reach the tab body.
    global: { stubs: { DetailV2Shell: false } },
  })
}

const tabBody = (wrapper) => wrapper.findComponent(TabStub)

describe('ComputerDetailV2 — shell composition', () => {
  it('renders the header, meta strip and sidebar by default', () => {
    const wrapper = mountDetail()
    expect(wrapper.findComponent(HeaderV2).exists()).toBe(true)
    expect(wrapper.findComponent(PrimaryRowV2).exists()).toBe(true)
    expect(wrapper.findComponent(SidebarV2).exists()).toBe(true)
  })

  it('lets a parent replace the header and meta strip wholesale', () => {
    const wrapper = mountDetail(
      {},
      { slots: { header: '<div class="own-header" />', 'primary-row': '<div class="own-row" />' } }
    )
    expect(wrapper.find('.own-header').exists()).toBe(true)
    expect(wrapper.findComponent(HeaderV2).exists()).toBe(false)
    expect(wrapper.find('.own-row').exists()).toBe(true)
    expect(wrapper.findComponent(PrimaryRowV2).exists()).toBe(false)
  })

  it('scopes the layout state to this module’s own storage key', () => {
    mountDetail()
    expect(useDetailLayout).toHaveBeenCalledWith({ storageKey: 'computer-detail-v2-layout' })
  })
})

describe('ComputerDetailV2 — tab body', () => {
  it('passes the resource, its id and the update api down to the active tab', () => {
    const updateApi = vi.fn()
    const body = tabBody(mountDetail({ updateApi }))
    expect(body.props('resource')).toEqual(baseResource)
    expect(body.props('resourceId')).toBe(7)
    expect(body.props('updateApi')).toBe(updateApi)
  })

  // The explicit :disabled merge and :module-name fallback are written AFTER
  // v-bind="tabComponentProps" so the merge survives — reversing that order
  // silently drops the page-level disabled.
  it('ORs the page-level disabled with the tab’s own', () => {
    expect(tabBody(mountDetail()).props('disabled')).toBeFalsy()
    expect(tabBody(mountDetail({ disabled: true })).props('disabled')).toBe(true)
    expect(tabBody(mountDetail({ tabComponentProps: { disabled: true } })).props('disabled')).toBe(
      true
    )
  })

  it('keeps the page-level disabled even when the tab explicitly sets false', () => {
    const wrapper = mountDetail({ disabled: true, tabComponentProps: { disabled: false } })
    expect(tabBody(wrapper).props('disabled')).toBe(true)
  })

  // The audit tab runs against VULN_ENDPOINT_SCOPE regardless of which endpoint
  // list opened the page, so a tab must be able to override the module name.
  it('lets a tab override the module name it is scoped to', () => {
    const wrapper = mountDetail({ tabComponentProps: { moduleName: 'vuln_endpoint_scope' } })
    expect(tabBody(wrapper).props('moduleName')).toBe('vuln_endpoint_scope')
  })

  it('falls back to the page module name when the tab does not set one', () => {
    expect(tabBody(mountDetail()).props('moduleName')).toBe('patch_computers')
  })

  it('remounts the tab body when the render key is bumped', async () => {
    const wrapper = mountDetail()
    const before = tabBody(wrapper).element
    await wrapper.setProps({ tabRenderKey: 1 })
    expect(tabBody(wrapper).element).not.toBe(before)
  })

  it('lets a parent take over the whole tab body', () => {
    const wrapper = mountDetail({}, { slots: { 'tab-content': '<div class="own-body" />' } })
    expect(wrapper.find('.own-body').exists()).toBe(true)
    expect(tabBody(wrapper).exists()).toBe(false)
  })
})

describe('ComputerDetailV2 — event plumbing', () => {
  it('re-emits a tab refresh with its payload', () => {
    const wrapper = mountDetail()
    tabBody(wrapper).vm.$emit('refresh', ['patches'])
    expect(wrapper.emitted('refresh')[0]).toEqual([['patches']])
  })

  it('re-emits a sidebar field change to the orchestrator', () => {
    const wrapper = mountDetail()
    wrapper.findComponent(SidebarV2).vm.$emit('update:model-value', { tags: ['eu'] })
    expect(wrapper.emitted('update:model-value')[0]).toEqual([{ tags: ['eu'] }])
  })

  it('emits the tab key upward instead of mutating the prop', () => {
    const wrapper = mountDetail()
    wrapper.findComponent({ name: 'DetailV2Shell' }).vm.$.setupState.localActiveTabKey = 'note'
    expect(wrapper.emitted('update:activeTabKey')[0]).toEqual(['note'])
  })

  it('switches tabs when a tab asks to navigate to another', () => {
    const wrapper = mountDetail()
    tabBody(wrapper).vm.$emit('navigate-tab', 'note')
    expect(wrapper.emitted('update:activeTabKey')[0]).toEqual(['note'])
  })

  it('routes a tab’s open-panel request into the layout composable', () => {
    const wrapper = mountDetail()
    tabBody(wrapper).vm.$emit('open-panel', 'properties')
    expect(layout.setActivePanel).toHaveBeenCalledWith('properties')
  })
})

describe('ComputerDetailV2 — sidebar wiring', () => {
  it('hands the sidebar only what its single panel needs', () => {
    const sidebar = mountDetail({ disabled: true }).findComponent(SidebarV2)
    expect(sidebar.props('resource')).toEqual(baseResource)
    expect(sidebar.props('disabled')).toBe(true)
    expect(sidebar.props('activePanel')).toBe('properties')
    expect(sidebar.props('sidebarWidth')).toBe(380)
  })
})

describe('DetailV2 (computer) — tour', () => {
  it('renders the tour in its detail variant', () => {
    const tour = mountDetail().findComponent({ name: 'GuidedTour' })
    expect(tour.exists()).toBe(true)
    expect(tour.props('variant') ?? tour.attributes('variant')).toBe('detail')
  })
})
