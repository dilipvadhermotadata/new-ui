/**
 * Test type: Component
 * Covers: modules/contracts/components/detail/detail-v2.vue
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

vi.mock('@/modules/contracts/components/detail/header-v2.vue', () => ({
  default: {
    name: 'HeaderV2',
    props: ['resource', 'moduleName', 'disabled', 'updateApi'],
    emits: ['relation-added', 'edit'],
    template:
      '<div class="stub-HeaderV2"><slot name="before-title" /><slot name="actions" /></div>',
  },
}))
vi.mock('@/modules/contracts/components/detail/primary-row-v2.vue', () => ({
  default: {
    name: 'PrimaryRowV2',
    props: ['resource', 'moduleName', 'vendorName', 'contractTypeName'],
    template: '<div class="stub-PrimaryRowV2" />',
  },
}))
vi.mock('@/modules/contracts/components/detail/sidebar-v2/index.vue', () => ({
  default: {
    name: 'ContractSidebarV2',
    props: [
      'resource',
      'resourceId',
      'moduleName',
      'disabled',
      'updateApi',
      'activePanel',
      'sidebarWidth',
      'isResizing',
      'notificationWatcher',
    ],
    emits: ['panel-change', 'refresh', 'edit'],
    template: '<div class="stub-ContractSidebarV2" />',
  },
}))

const MTabPaneStub = {
  name: 'MTabPane',
  template: '<div class="stub-MTabPane"><slot name="tab" /></div>',
}
const MTabStub = {
  name: 'MTab',
  props: ['activeKey'],
  emits: ['update:activeKey'],
  template: '<div class="stub-MTab"><slot /></div>',
}
const MAffixStub = { name: 'MAffix', template: '<div><slot /></div>' }

vi.mock('@/modules/contracts/components/detail/edit-contract-popover.vue', () => ({
  default: {
    name: 'EditContractPopover',
    props: ['open', 'resource', 'moduleName', 'updateApi'],
    emits: ['update:open'],
    template: '<div class="stub-EditContractPopover" />',
  },
}))

import DetailV2 from '@/modules/contracts/components/detail/detail-v2.vue'

const TabBodyStub = {
  name: 'TabBody',
  props: ['disabled', 'resourceId', 'moduleName', 'resource', 'updateApi'],
  template: '<div class="stub-TabBody" />',
}

function mountDetail(props = {}, slots = {}) {
  return mount(DetailV2, {
    slots,
    props: {
      resource: { id: 11, name: 'AMC 2026' },
      moduleName: 'contract',
      updateApi: vi.fn(),
      allowedTabs: [
        { id: 'overview', name: 'Overview' },
        { id: 'relations', name: 'Relations' },
      ],
      activeTabKey: 'overview',
      tabComponent: TabBodyStub,
      ...props,
    },
    global: {
      stubs: { MTab: MTabStub, MTabPane: MTabPaneStub, MAffix: MAffixStub },
    },
  })
}

describe('ContractDetailV2 — tabs', () => {
  it('renders a pane per allowed tab, in order', () => {
    const names = mountDetail()
      .findAll('.stub-MTabPane')
      .map((p) => p.text())
    expect(names).toEqual(['Overview', 'Relations'])
  })

  it('binds the active tab key and emits update:activeTabKey through v-model', () => {
    const wrapper = mountDetail({ activeTabKey: 'relations' })
    const tab = wrapper.findComponent({ name: 'MTab' })
    expect(tab.props('activeKey')).toBe('relations')
    tab.vm.$emit('update:activeKey', 'overview')
    expect(wrapper.emitted('update:activeTabKey')).toEqual([['overview']])
  })

  it('scrolls the left column back to the top when the tab changes', async () => {
    const wrapper = mountDetail()
    const scroller = wrapper.find('.detail-v2-left-scroll')
    scroller.element.scrollTop = 250
    await wrapper.setProps({ activeTabKey: 'relations' })
    await new Promise((resolve) => setTimeout(resolve))
    expect(scroller.element.scrollTop).toBe(0)
  })
})

describe('ContractDetailV2 — tab body props', () => {
  it('passes the record down and inherits the shell disabled state', () => {
    const body = mountDetail({ disabled: true }).findComponent({ name: 'TabBody' })
    expect(body.props('resourceId')).toBe(11)
    expect(body.props('moduleName')).toBe('contract')
    expect(body.props('disabled')).toBe(true)
  })

  // Notifications stayed editable on a cancelled contract, as the old tab was.
  it('keeps an alwaysEditable tab enabled on a read-only contract', () => {
    const wrapper = mountDetail({ disabled: true, tabComponentProps: { alwaysEditable: true } })
    expect(wrapper.findComponent({ name: 'TabBody' }).props('disabled')).toBe(false)
  })

  it("honours a tab's own disabled flag on an editable contract", () => {
    const wrapper = mountDetail({ tabComponentProps: { disabled: true } })
    expect(wrapper.findComponent({ name: 'TabBody' }).props('disabled')).toBe(true)
  })

  it('remounts the tab body when the render key is bumped', async () => {
    const wrapper = mountDetail({ tabRenderKey: 0 })
    const before = wrapper.findComponent({ name: 'TabBody' })
    await wrapper.setProps({ tabRenderKey: 1 })
    expect(wrapper.findComponent({ name: 'TabBody' }).vm).not.toBe(before.vm)
  })

  it('re-emits refresh, relation-added and relation-removed from the tab body', () => {
    const wrapper = mountDetail()
    const body = wrapper.findComponent({ name: 'TabBody' })
    body.vm.$emit('relation-added', { id: 2 })
    body.vm.$emit('relation-removed', { id: 3 })
    body.vm.$emit('refresh')
    expect(wrapper.emitted('relation-added')).toEqual([[{ id: 2 }]])
    expect(wrapper.emitted('relation-removed')).toEqual([[{ id: 3 }]])
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })

  it('routes a tab-body navigate-tab request through update:activeTabKey', () => {
    const wrapper = mountDetail()
    wrapper.findComponent({ name: 'TabBody' }).vm.$emit('navigate-tab', 'relations')
    expect(wrapper.emitted('update:activeTabKey')).toEqual([['relations']])
  })
})

describe('ContractDetailV2 — meta bar and sidebar', () => {
  it('passes the resolved vendor and type names to the meta bar', () => {
    const row = mountDetail({ vendorName: 'Acme', contractTypeName: 'AMC' }).findComponent({
      name: 'PrimaryRowV2',
    })
    expect(row.props('vendorName')).toBe('Acme')
    expect(row.props('contractTypeName')).toBe('AMC')
  })

  it('forwards the layout state and notification defaults to the sidebar', () => {
    const watcher = { recipients: ['a@b.c'] }
    const sidebar = mountDetail({ disabled: true, notificationWatcher: watcher }).findComponent({
      name: 'ContractSidebarV2',
    })
    expect(sidebar.props('sidebarWidth')).toBe(420)
    expect(sidebar.props('activePanel')).toBe('properties')
    expect(sidebar.props('disabled')).toBe(true)
    expect(sidebar.props('notificationWatcher')).toEqual(watcher)
  })

  it('hands a sidebar panel change to the layout composable, which persists it', () => {
    const wrapper = mountDetail()
    wrapper.findComponent({ name: 'ContractSidebarV2' }).vm.$emit('panel-change', 'attachments')
    expect(mockLayout.setActivePanel).toHaveBeenCalledWith('attachments')
    expect(mockLayout.args[0]).toEqual({ storageKey: 'contract-detail-v2-layout' })
  })

  it('re-emits refresh from the sidebar', () => {
    const wrapper = mountDetail()
    wrapper.findComponent({ name: 'ContractSidebarV2' }).vm.$emit('refresh')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })
})

describe('ContractDetailV2 — slots', () => {
  it('lets the page replace the header, meta bar and tab body', () => {
    const wrapper = mountDetail(
      {},
      {
        header: '<div class="own-header" />',
        'primary-row': '<div class="own-row" />',
        'tab-content': '<div class="own-body" />',
      }
    )
    expect(wrapper.find('.own-header').exists()).toBe(true)
    expect(wrapper.find('.own-row').exists()).toBe(true)
    expect(wrapper.find('.own-body').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'HeaderV2' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'TabBody' }).exists()).toBe(false)
  })

  it('renders the context slot above the tab bar', () => {
    const wrapper = mountDetail({}, { context: '<div class="own-context" />' })
    expect(wrapper.find('.own-context').exists()).toBe(true)
    expect(wrapper.find('.stub-MTab').exists()).toBe(true)
  })

  // RelationContainer reads this to hide module chips with no relations.
  it('provides the shared V2 flag to descendants', () => {
    const Probe = {
      name: 'Probe',
      inject: ['ticketDetailV2'],
      template: '<div class="probe">{{ ticketDetailV2 }}</div>',
    }
    const wrapper = mount(DetailV2, {
      props: {
        resource: { id: 11 },
        moduleName: 'contract',
        updateApi: vi.fn(),
        allowedTabs: [],
        activeTabKey: 'overview',
      },
      slots: { context: Probe },
      global: { stubs: { MTab: MTabStub, MTabPane: MTabPaneStub, MAffix: MAffixStub } },
    })
    expect(wrapper.find('.probe').text()).toBe('true')
  })
})

describe('ContractDetailV2 — edit popover', () => {
  const popover = (wrapper) => wrapper.findComponent({ name: 'EditContractPopover' })

  it('starts closed and opens from the header pencil', async () => {
    const wrapper = mountDetail()
    expect(popover(wrapper).props('open')).toBe(false)
    wrapper.findComponent({ name: 'HeaderV2' }).vm.$emit('edit')
    await wrapper.vm.$nextTick()
    expect(popover(wrapper).props('open')).toBe(true)
  })

  it('opens from the sidebar expand icon too', async () => {
    const wrapper = mountDetail()
    wrapper.findComponent({ name: 'ContractSidebarV2' }).vm.$emit('edit')
    await wrapper.vm.$nextTick()
    expect(popover(wrapper).props('open')).toBe(true)
  })

  it('closes when the popover asks to', async () => {
    const wrapper = mountDetail()
    wrapper.findComponent({ name: 'HeaderV2' }).vm.$emit('edit')
    await wrapper.vm.$nextTick()
    popover(wrapper).vm.$emit('update:open', false)
    await wrapper.vm.$nextTick()
    expect(popover(wrapper).props('open')).toBe(false)
  })

  it('is not mounted on a cancelled contract', () => {
    expect(popover(mountDetail({ disabled: true })).exists()).toBe(false)
  })
})

describe('DetailV2 (contracts) — tour', () => {
  it('renders the tour in its detail variant', () => {
    const tour = mountDetail().findComponent({ name: 'GuidedTour' })
    expect(tour.exists()).toBe(true)
    expect(tour.props('variant') ?? tour.attributes('variant')).toBe('detail')
  })
})
