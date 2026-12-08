/**
 * Test type: Component
 * Covers: modules/software-license/components/detail/detail-v2.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const mockLayout = {
  sidebarWidth: ref(420),
  activePanel: ref('properties'),
  isResizing: ref(false),
  startResize: vi.fn(),
  setActivePanel: vi.fn(),
}
vi.mock('@/composables/useDetailLayout', () => ({
  useDetailLayout: (...args) => {
    mockLayout.args = args
    return mockLayout
  },
}))

vi.mock('@/modules/software-license/components/detail/header-v2.vue', () => ({
  default: {
    name: 'HeaderV2',
    props: ['resource', 'moduleName', 'disabled', 'updateApi', 'canAllocate'],
    emits: ['allocate', 'edit'],
    template:
      '<div class="stub-HeaderV2"><slot name="before-title" /><slot name="actions" /></div>',
  },
}))
vi.mock('@/modules/software-license/components/detail/primary-row-v2.vue', () => ({
  default: {
    name: 'PrimaryRowV2',
    props: ['resource', 'moduleName', 'productName', 'licenseTypeName'],
    template: '<div class="stub-PrimaryRowV2" />',
  },
}))
vi.mock('@/modules/software-license/components/detail/sidebar-v2/index.vue', () => ({
  default: {
    name: 'LicenseSidebarV2',
    props: ['resource', 'disabled', 'activePanel', 'sidebarWidth', 'isResizing'],
    emits: ['panel-change', 'refresh', 'edit', 'update:model-value'],
    template: '<div class="stub-LicenseSidebarV2" />',
  },
}))
vi.mock('@/modules/software-license/components/detail/edit-license-popover.vue', () => ({
  default: {
    name: 'EditLicensePopover',
    props: ['open', 'resource', 'moduleName', 'updateApi'],
    emits: ['update:open'],
    template: '<div class="stub-EditLicensePopover" />',
  },
}))

const MTabStub = {
  name: 'MTab',
  props: ['activeKey'],
  emits: ['update:activeKey'],
  template: '<div class="stub-MTab"><slot /></div>',
}
const MTabPaneStub = {
  name: 'MTabPane',
  template: '<div class="stub-MTabPane"><slot name="tab" /></div>',
}
const MAffixStub = { name: 'MAffix', template: '<div><slot /></div>' }

import DetailV2 from '@/modules/software-license/components/detail/detail-v2.vue'

const openAllocate = vi.fn()
const TabBodyStub = {
  name: 'TabBody',
  props: ['disabled', 'resourceId', 'moduleName', 'resource', 'updateApi', 'licenseType'],
  template: '<div class="stub-TabBody" />',
  methods: { openAllocate },
}

function mountDetail(props = {}) {
  return mount(DetailV2, {
    props: {
      resource: { id: 5, name: 'LIC-5' },
      moduleName: 'software_license',
      updateApi: vi.fn(),
      allowedTabs: [
        { id: 'overview', name: 'Overview' },
        { id: 'allocation', name: 'Allocation' },
      ],
      activeTabKey: 'overview',
      tabComponent: TabBodyStub,
      licenseType: { name: 'Per device' },
      productName: 'Office',
      ...props,
    },
    global: { stubs: { MTab: MTabStub, MTabPane: MTabPaneStub, MAffix: MAffixStub } },
  })
}
const popover = (wrapper) => wrapper.findComponent({ name: 'EditLicensePopover' })

describe('SoftwareLicenseDetailV2 — tabs', () => {
  it('renders a pane per allowed tab and routes the v-model through update:activeTabKey', () => {
    const wrapper = mountDetail({ activeTabKey: 'allocation' })
    expect(wrapper.findAll('.stub-MTabPane').map((p) => p.text())).toEqual([
      'Overview',
      'Allocation',
    ])
    const tab = wrapper.findComponent({ name: 'MTab' })
    expect(tab.props('activeKey')).toBe('allocation')
    tab.vm.$emit('update:activeKey', 'overview')
    expect(wrapper.emitted('update:activeTabKey')).toEqual([['overview']])
  })

  it('scrolls the left column back to the top when the tab changes', async () => {
    const wrapper = mountDetail()
    const scroller = wrapper.find('.detail-v2-left-scroll')
    scroller.element.scrollTop = 250
    await wrapper.setProps({ activeTabKey: 'allocation' })
    await new Promise((resolve) => setTimeout(resolve))
    expect(scroller.element.scrollTop).toBe(0)
  })

  it('passes the record and license type to the tab body, which inherits disabled', () => {
    const body = mountDetail({ disabled: true }).findComponent({ name: 'TabBody' })
    expect(body.props()).toMatchObject({
      resourceId: 5,
      moduleName: 'software_license',
      disabled: true,
      licenseType: { name: 'Per device' },
    })
  })

  it('keeps an alwaysEditable tab enabled and honours a tab-level disabled flag', () => {
    const editable = mountDetail({ disabled: true, tabComponentProps: { alwaysEditable: true } })
    expect(editable.findComponent({ name: 'TabBody' }).props('disabled')).toBe(false)
    const locked = mountDetail({ tabComponentProps: { disabled: true } })
    expect(locked.findComponent({ name: 'TabBody' }).props('disabled')).toBe(true)
  })

  it('remounts the tab body when the render key is bumped', async () => {
    const wrapper = mountDetail({ tabRenderKey: 0 })
    const before = wrapper.findComponent({ name: 'TabBody' }).vm
    await wrapper.setProps({ tabRenderKey: 1 })
    expect(wrapper.findComponent({ name: 'TabBody' }).vm).not.toBe(before)
  })

  it('re-emits refresh and navigate-tab from the tab body', () => {
    const wrapper = mountDetail()
    const body = wrapper.findComponent({ name: 'TabBody' })
    body.vm.$emit('refresh')
    body.vm.$emit('navigate-tab', 'allocation')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
    expect(wrapper.emitted('update:activeTabKey')).toEqual([['allocation']])
  })
})

describe('SoftwareLicenseDetailV2 — meta bar and sidebar', () => {
  it('passes product and license-type names to the meta bar', () => {
    const row = mountDetail().findComponent({ name: 'PrimaryRowV2' })
    expect(row.props('productName')).toBe('Office')
    expect(row.props('licenseTypeName')).toBe('Per device')
  })

  it('forwards the layout state to the sidebar and persists panel changes', () => {
    const wrapper = mountDetail({ disabled: true })
    const sidebar = wrapper.findComponent({ name: 'LicenseSidebarV2' })
    expect(sidebar.props()).toMatchObject({ sidebarWidth: 420, activePanel: 'properties' })
    sidebar.vm.$emit('panel-change', 'notes')
    expect(mockLayout.setActivePanel).toHaveBeenCalledWith('notes')
    expect(mockLayout.args[0]).toEqual({ storageKey: 'software-license-detail-v2-layout' })
  })

  it('re-emits refresh and field edits from the sidebar', () => {
    const wrapper = mountDetail()
    const sidebar = wrapper.findComponent({ name: 'LicenseSidebarV2' })
    sidebar.vm.$emit('refresh')
    sidebar.vm.$emit('update:model-value', { name: 'x' })
    expect(wrapper.emitted('refresh')).toHaveLength(1)
    expect(wrapper.emitted('update:model-value')).toEqual([[{ name: 'x' }]])
  })
})

describe('SoftwareLicenseDetailV2 — allocate shortcut', () => {
  it('offers Allocate only when an allocation tab exists', () => {
    expect(mountDetail().findComponent({ name: 'HeaderV2' }).props('canAllocate')).toBe(true)
    const wrapper = mountDetail({ allowedTabs: [{ id: 'overview', name: 'Overview' }] })
    expect(wrapper.findComponent({ name: 'HeaderV2' }).props('canAllocate')).toBe(false)
  })

  it('treats the user-allocation tab as the allocation tab', async () => {
    const wrapper = mountDetail({ allowedTabs: [{ id: 'user_allocation', name: 'Users' }] })
    wrapper.findComponent({ name: 'HeaderV2' }).vm.$emit('allocate')
    await new Promise((resolve) => setTimeout(resolve))
    expect(wrapper.emitted('update:activeTabKey')).toEqual([['user_allocation']])
  })

  it('switches to the tab, then opens the tab body allocate drawer', async () => {
    openAllocate.mockClear()
    const wrapper = mountDetail()
    wrapper.findComponent({ name: 'HeaderV2' }).vm.$emit('allocate')
    await new Promise((resolve) => setTimeout(resolve))
    expect(wrapper.emitted('update:activeTabKey')).toEqual([['allocation']])
    expect(openAllocate).toHaveBeenCalledTimes(1)
  })

  it('does nothing when there is no allocation tab', async () => {
    openAllocate.mockClear()
    const wrapper = mountDetail({ allowedTabs: [{ id: 'overview', name: 'Overview' }] })
    wrapper.findComponent({ name: 'HeaderV2' }).vm.$emit('allocate')
    await new Promise((resolve) => setTimeout(resolve))
    expect(wrapper.emitted('update:activeTabKey')).toBeUndefined()
    expect(openAllocate).not.toHaveBeenCalled()
  })
})

describe('SoftwareLicenseDetailV2 — edit popover', () => {
  it('opens from the header pencil and the sidebar expand icon, and closes on request', async () => {
    const wrapper = mountDetail()
    expect(popover(wrapper).props('open')).toBe(false)
    wrapper.findComponent({ name: 'HeaderV2' }).vm.$emit('edit')
    await wrapper.vm.$nextTick()
    expect(popover(wrapper).props('open')).toBe(true)
    popover(wrapper).vm.$emit('update:open', false)
    await wrapper.vm.$nextTick()
    expect(popover(wrapper).props('open')).toBe(false)
    wrapper.findComponent({ name: 'LicenseSidebarV2' }).vm.$emit('edit')
    await wrapper.vm.$nextTick()
    expect(popover(wrapper).props('open')).toBe(true)
  })

  it('is not mounted on a read-only license', () => {
    expect(popover(mountDetail({ disabled: true })).exists()).toBe(false)
  })
})
