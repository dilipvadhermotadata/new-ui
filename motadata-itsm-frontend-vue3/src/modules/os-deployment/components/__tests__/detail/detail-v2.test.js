/**
 * Test type: Component
 * Covers: modules/os-deployment/components/detail/detail-v2.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref, markRaw, nextTick } from 'vue'

const setActivePanel = vi.fn()
const startResize = vi.fn()
vi.mock('@/composables/useDetailLayout', () => ({
  useDetailLayout: (opts) => ({
    storageKey: opts.storageKey,
    sidebarWidth: ref(440),
    activePanel: ref('properties'),
    isResizing: ref(false),
    startResize,
    setActivePanel,
  }),
}))
vi.mock('@/components/resize-handle.vue', () => ({
  default: {
    name: 'ResizeHandle',
    emits: ['resize-start'],
    template: '<div class="resize" />',
  },
}))
vi.mock('@/modules/os-deployment/components/detail/header-v2.vue', () => ({
  default: {
    name: 'HeaderV2',
    props: ['resource', 'moduleName'],
    template: '<div class="hdr"><slot name="before-title" /><slot name="actions" /></div>',
  },
}))
vi.mock('@/modules/os-deployment/components/detail/primary-row-v2.vue', () => ({
  default: { name: 'PrimaryRowV2', props: ['resource', 'image'], template: '<div class="pr" />' },
}))
vi.mock('@/modules/os-deployment/components/detail/sidebar-v2/index.vue', () => ({
  default: {
    name: 'SidebarV2',
    props: ['resource', 'image', 'moduleName', 'activePanel', 'sidebarWidth', 'isResizing'],
    emits: ['panel-change'],
    template: '<div class="sb" />',
  },
}))

import DetailV2 from '@/modules/os-deployment/components/detail/detail-v2.vue'

const TabBody = markRaw({
  name: 'TabBody',
  props: ['resourceId', 'moduleName'],
  template: '<div class="tab-body" />',
})

const TABS = [
  { id: 'installation-status', name: 'Installation Status' },
  { id: 'audit-trail', name: 'Audit Trail' },
]

const MTab = {
  name: 'MTab',
  props: ['activeKey'],
  emits: ['update:activeKey'],
  template: '<div class="tabs"><slot /></div>',
}
const MTabPane = { name: 'MTabPane', template: '<div class="pane"><slot name="tab" /></div>' }

function mountDetail({ slots = {}, ...props } = {}) {
  return mount(DetailV2, {
    slots,
    props: {
      resource: { id: 1, name: 'ODT-1' },
      image: { name: 'IMG-1' },
      moduleName: 'os_deployment',
      allowedTabs: TABS,
      activeTabKey: 'installation-status',
      tabComponent: TabBody,
      ...props,
    },
    global: { stubs: { MTab, MTabPane } },
  })
}

describe('OsDeploymentDetailV2', () => {
  it('renders the header, meta row and sidebar with the deployment and its image', () => {
    const w = mountDetail()
    expect(w.findComponent({ name: 'HeaderV2' }).props('resource').id).toBe(1)
    expect(w.findComponent({ name: 'PrimaryRowV2' }).props('image')).toEqual({ name: 'IMG-1' })
    const sidebar = w.findComponent({ name: 'SidebarV2' })
    expect(sidebar.props('image')).toEqual({ name: 'IMG-1' })
    expect(sidebar.props('moduleName')).toBe('os_deployment')
    expect(sidebar.props('sidebarWidth')).toBe(440)
  })

  it('lists one tab per allowed tab, labelled by name', () => {
    const w = mountDetail()
    expect(w.findAll('.pane').map((p) => p.text())).toEqual(['Installation Status', 'Audit Trail'])
    expect(w.findComponent({ name: 'MTab' }).props('activeKey')).toBe('installation-status')
  })

  it('emits the tab the user picks', async () => {
    const w = mountDetail()
    await w.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', 'audit-trail')
    expect(w.emitted('update:activeTabKey')[0]).toEqual(['audit-trail'])
  })

  it('renders the active tab body with the deployment id and its own props', () => {
    const w = mountDetail({ tabComponentProps: { moduleName: 'os_deployment' } })
    const body = w.findComponent({ name: 'TabBody' })
    expect(body.props('resourceId')).toBe(1)
    expect(body.props('moduleName')).toBe('os_deployment')
  })

  it('scrolls the column back to the top when the tab changes', async () => {
    const w = mountDetail()
    const scroller = w.find('.detail-v2-left-scroll').element
    scroller.scrollTop = 250
    await w.setProps({ activeTabKey: 'audit-trail' })
    await nextTick()
    expect(scroller.scrollTop).toBe(0)
  })

  it('wires the resize handle and the panel switch to the layout state', async () => {
    const w = mountDetail()
    await w.findComponent({ name: 'ResizeHandle' }).vm.$emit('resize-start', { clientX: 1 })
    expect(startResize).toHaveBeenCalled()
    await w.findComponent({ name: 'SidebarV2' }).vm.$emit('panel-change', 'properties')
    expect(setActivePanel).toHaveBeenCalledWith('properties')
  })

  it('passes the back button and the actions through to the header', () => {
    const w = mountDetail({
      slots: { 'before-title': '<a class="back" />', actions: '<button class="act" />' },
    })
    expect(w.find('.hdr .back').exists()).toBe(true)
    expect(w.find('.hdr .act').exists()).toBe(true)
  })
})
