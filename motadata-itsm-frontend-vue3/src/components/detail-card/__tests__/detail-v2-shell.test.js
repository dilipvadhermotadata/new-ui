/**
 * Test type: Component
 * Covers: components/detail-card/detail-v2-shell.vue
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref, h } from 'vue'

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
const mockTour = { isTourOpen: ref(false), tourSteps: ref([]), onTourFinish: vi.fn() }
vi.mock('@/composables/useDetailTour', () => ({
  useDetailTour: (...args) => {
    mockTour.args = args
    return mockTour
  },
}))
vi.mock('@/components/detail-card/detail-description.vue', () => ({
  default: { name: 'DetailDescription', props: ['description'], template: '<p class="desc" />' },
}))
vi.mock('@/components/resize-handle.vue', () => ({
  default: {
    name: 'ResizeHandle',
    emits: ['resize-start'],
    template: '<div class="stub-ResizeHandle" @mousedown="$emit(\'resize-start\', $event)" />',
  },
}))
vi.mock('@/components/guided-tour.vue', () => ({
  default: { name: 'GuidedTour', props: ['open', 'variant', 'steps'], template: '<div />' },
}))

import DetailV2Shell from '../detail-v2-shell.vue'

const MTabStub = {
  name: 'MTab',
  props: ['activeKey'],
  emits: ['update:activeKey'],
  template: '<div class="stub-MTab"><slot /><slot name="rightExtra" /></div>',
}
const MTabPaneStub = {
  name: 'MTabPane',
  template: '<div class="stub-MTabPane"><slot name="tab" /></div>',
}
const MAffixStub = { name: 'MAffix', props: ['getAffixContainer'], template: '<div><slot /></div>' }

const tabs = [
  { id: 'overview', name: 'Overview' },
  { id: 'relations', name: 'Relations', disabled: true },
]

const mountShell = (props = {}, slots = {}) =>
  mount(DetailV2Shell, {
    props: {
      resource: { id: 1, description: 'desc' },
      allowedTabs: tabs,
      activeTabKey: 'overview',
      layoutStorageKey: 'demo-layout',
      tourKey: 'demo',
      ...props,
    },
    slots,
    global: { stubs: { MTab: MTabStub, MTabPane: MTabPaneStub, MAffix: MAffixStub } },
  })

beforeEach(() => {
  mockLayout.setActivePanel.mockClear()
})

describe('DetailV2Shell', () => {
  it('keys the sidebar layout and the tour on the props it is given', () => {
    mountShell()
    expect(mockLayout.args[0]).toEqual({ storageKey: 'demo-layout' })
    expect(mockTour.args[0]).toMatchObject({ tourKey: 'demo' })
  })

  it('renders every allowed tab, dropping disabled ones only when asked', () => {
    expect(mountShell().findAll('.stub-MTabPane')).toHaveLength(2)
    expect(mountShell({ hideDisabledTabs: true }).findAll('.stub-MTabPane')).toHaveLength(1)
  })

  it('relays the tab bar selection as update:activeTabKey', () => {
    const wrapper = mountShell()
    wrapper.findComponent(MTabStub).vm.$emit('update:activeKey', 'relations')
    expect(wrapper.emitted('update:activeTabKey')).toEqual([['relations']])
  })

  it('affixes the tab bar against the scroll column, not the window', () => {
    const wrapper = mountShell()
    const container = wrapper.findComponent(MAffixStub).props('getAffixContainer')()
    expect(container).toBe(wrapper.find('.detail-v2-left-scroll').element)
  })

  it('hands the same affix container to a custom tabs slot', () => {
    let slotProps
    const wrapper = mountShell(
      {},
      {
        tabs: (p) => {
          slotProps = p
          return h('div', { class: 'custom-tabs' })
        },
      }
    )
    expect(wrapper.find('.custom-tabs').exists()).toBe(true)
    expect(slotProps.getAffixContainer()).toBe(wrapper.find('.detail-v2-left-scroll').element)
  })

  it('scrolls the column back to the top on tab change only when opted in', async () => {
    const silent = mountShell()
    silent.find('.detail-v2-left-scroll').element.scrollTop = 200
    await silent.setProps({ activeTabKey: 'relations' })
    await silent.vm.$nextTick()
    expect(silent.find('.detail-v2-left-scroll').element.scrollTop).toBe(200)

    const resetting = mountShell({ scrollTopOnTabChange: true })
    resetting.find('.detail-v2-left-scroll').element.scrollTop = 200
    await resetting.setProps({ activeTabKey: 'relations' })
    await resetting.vm.$nextTick()
    expect(resetting.find('.detail-v2-left-scroll').element.scrollTop).toBe(0)
  })

  it('exposes the layout state to the sidebar slot and starts a resize from the handle', () => {
    let slotProps
    const wrapper = mountShell(
      {},
      {
        sidebar: (p) => {
          slotProps = p
          return h('aside', { class: 'side' })
        },
      }
    )
    expect(slotProps).toMatchObject({
      activePanel: 'properties',
      sidebarWidth: 420,
      isResizing: false,
    })
    slotProps.setActivePanel('activity')
    expect(mockLayout.setActivePanel).toHaveBeenCalledWith('activity')
    wrapper.find('.stub-ResizeHandle').trigger('mousedown')
    expect(mockLayout.startResize).toHaveBeenCalled()
  })

  it('renders the tab-extra slot in the bar and the tab-content slot in the column', () => {
    const wrapper = mountShell(
      {},
      {
        'tab-extra': () => h('span', { class: 'extra' }),
        'tab-content': (p) => h('div', { class: 'body' }, p.activeTabKey),
      }
    )
    expect(wrapper.find('.stub-MTab .extra').exists()).toBe(true)
    expect(wrapper.find('.detail-v2-tab-content .body').text()).toBe('overview')
  })
})
