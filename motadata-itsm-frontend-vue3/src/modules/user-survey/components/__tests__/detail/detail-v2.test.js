/**
 * Test type: Component
 * Covers: modules/user-survey/components/detail/detail-v2.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { h, ref, markRaw } from 'vue'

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
vi.mock('@/modules/user-survey/components/detail/header-v2.vue', () => ({
  default: {
    name: 'HeaderV2',
    props: ['disabled'],
    emits: ['edit'],
    template: '<div class="header"><slot name="actions" /></div>',
  },
}))
vi.mock('@/modules/user-survey/components/detail/primary-row-v2.vue', () => ({
  default: { name: 'PrimaryRowV2', template: '<div />' },
}))
vi.mock('@/modules/user-survey/components/detail/sidebar-v2/index.vue', () => ({
  default: {
    name: 'SidebarV2',
    props: ['disabled', 'watcher'],
    emits: ['update:modelValue'],
    template: '<div />',
  },
}))

import DetailV2 from '@/modules/user-survey/components/detail/detail-v2.vue'

const TabBody = markRaw({
  name: 'TabBody',
  props: ['disabled', 'watcher', 'allowComments'],
  emits: ['refresh'],
  template: '<div class="tab-body" />',
})

function mountDetail({ resource = {}, slots = {}, ...props } = {}) {
  return mount(DetailV2, {
    slots,
    props: {
      resource: { id: 1, name: 'SUR-1', ...resource },
      moduleName: 'user_survey',
      updateApi: vi.fn(),
      allowedTabs: [
        { id: 'survey_form_tab', name: 'Form' },
        { id: 'work', name: 'Collaboration' },
      ],
      activeTabKey: 'survey_form_tab',
      tabComponent: TabBody,
      ...props,
    },
  })
}

describe('UserSurveyDetailV2', () => {
  it('leads the description card with the creator and created time', () => {
    const wrapper = mountDetail({ resource: { createdBy: 9, createdAt: 100 } })
    expect(wrapper.find('.dv2-desc-header').text()).toContain('created_at_ago')
    expect(wrapper.find('.dv2-desc-text').exists()).toBe(false)
  })

  it('renders the description, sanitized, above the tabs', () => {
    const wrapper = mountDetail({
      resource: { description: '<p>Tell us</p><img src=x onerror="alert(1)">' },
    })
    const html = wrapper.find('.dv2-desc-text').html()
    expect(html).toContain('Tell us')
    expect(html).not.toContain('onerror')
  })

  it('treats an empty rich-text description as none', () => {
    const wrapper = mountDetail({ resource: { description: '<p>&nbsp;</p>' } })
    expect(wrapper.find('.dv2-desc-text').exists()).toBe(false)
  })

  // Legacy order: the host's `disabled` first, then the tab's own (survey form's design lock).
  it("lets the tab's own disabled win over the host's", () => {
    const locked = mountDetail({ tabsDisabled: true, tabComponentProps: { disabled: false } })
    expect(locked.findComponent(TabBody).props('disabled')).toBe(false)
    const hostOnly = mountDetail({ tabsDisabled: true })
    expect(hostOnly.findComponent(TabBody).props('disabled')).toBe(true)
  })

  it('gates tabs on tabsDisabled, not on the closed/cancelled state', () => {
    const tab = mountDetail({ disabled: true, tabsDisabled: false }).findComponent(TabBody)
    expect(tab.props('disabled')).toBeFalsy()
  })

  it('hands the tab its props, and the notification recipients to the sidebar', () => {
    const wrapper = mountDetail({
      tabComponentProps: { allowComments: true },
      watcher: { emails: ['a@b.c'] },
    })
    expect(wrapper.findComponent(TabBody).props('allowComments')).toBe(true)
    expect(wrapper.findComponent({ name: 'SidebarV2' }).props('watcher')).toEqual({
      emails: ['a@b.c'],
    })
  })

  it('re-emits a tab refresh to the host', () => {
    const wrapper = mountDetail()
    wrapper.findComponent(TabBody).vm.$emit('refresh', ['activity'])
    expect(wrapper.emitted('refresh')[0]).toEqual([['activity']])
  })

  it('re-emits edit from the header and field changes from the sidebar', () => {
    const wrapper = mountDetail()
    wrapper.findComponent({ name: 'HeaderV2' }).vm.$emit('edit')
    wrapper.findComponent({ name: 'SidebarV2' }).vm.$emit('update:modelValue', { tags: [] })
    expect(wrapper.emitted('edit')).toHaveLength(1)
    expect(wrapper.emitted('update:model-value')[0]).toEqual([{ tags: [] }])
  })

  it('locks the header edit and sidebar when disabled', () => {
    const wrapper = mountDetail({ disabled: true })
    expect(wrapper.findComponent({ name: 'HeaderV2' }).props('disabled')).toBe(true)
    expect(wrapper.findComponent({ name: 'SidebarV2' }).props('disabled')).toBe(true)
  })

  it('lets a host replace the tab region through the tabs slot', () => {
    let slotProps
    const wrapper = mountDetail({
      slots: {
        tabs: (p) => {
          slotProps = p
          return h('div', { class: 'custom-tabs' })
        },
      },
    })
    expect(wrapper.find('.custom-tabs').exists()).toBe(true)
    expect(wrapper.find('.tab-body').exists()).toBe(false)
    expect(slotProps.getAffixContainer()).toBe(wrapper.find('.detail-v2-left-scroll').element)
  })

  it('emits tab changes to the host', () => {
    const wrapper = mountDetail()
    wrapper.vm.$.setupState.localActiveTabKey = 'work'
    expect(wrapper.emitted('update:activeTabKey')[0]).toEqual(['work'])
  })

  it('skips tabs flagged disabled, as the legacy strip did', () => {
    const wrapper = mountDetail({
      allowedTabs: [
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B', disabled: true },
      ],
    })
    expect(wrapper.vm.$.setupState.visibleTabs.map((t) => t.id)).toEqual(['a'])
  })

  it('renders no guided tour', () => {
    expect(mountDetail().findComponent({ name: 'GuidedTour' }).exists()).toBe(false)
  })
})
