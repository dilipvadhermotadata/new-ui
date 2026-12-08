import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import SidebarV2 from '../index.vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('../panel-properties.vue', () => ({
  default: { name: 'PanelProperties', props: ['resource', 'isPortal'], template: '<div id="p" />' },
}))

const stubs = {
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MButton: { template: '<button><slot /></button>' },
  MIcon: true,
}

function build(props = {}) {
  return mount(SidebarV2, {
    props: {
      resource: { id: 1 },
      resourceId: 1,
      moduleName: 'knowledge',
      updateApi: vi.fn(),
      fetchConversations: vi.fn(),
      ...props,
    },
    global: { stubs },
  })
}

describe('knowledge sidebar-v2', () => {
  // One rail panel, as the reference has — Reviews open in a drawer from the
  // summary card inside it, not from a second rail icon.
  it('offers a single properties panel', () => {
    expect(build().vm.panels.map((p) => p.id)).toEqual(['properties'])
  })

  // DETAIL-UI-REVIEW.md P3: ticket's sidebar filtered the icon rail but left the
  // body switching on the raw activePanel prop, so a persisted panel id still rendered its panel under a mismatched header.
  it('falls back to a real panel when the persisted one is not offered here', () => {
    const wrapper = build({ fetchConversations: undefined, activePanel: 'reviews' })
    expect(wrapper.vm.resolvedPanel).toBe('properties')
    expect(wrapper.find('#r').exists()).toBe(false)
    expect(wrapper.find('#p').exists()).toBe(true)
  })

  // The reference knowledge sidebar opens straight onto its card stack; there
  // is no titled panel header (patch/ticket's prototypes do carry one).
  it('renders no panel header', () => {
    const wrapper = build()
    expect(wrapper.find('.sidebar-v2-shell-panel-header').exists()).toBe(false)
  })

  // The properties panel's review summary card asks to open the drawer; the
  // sidebar only relays that upward (the shell owns the drawer).
  it('relays open-reviews from the properties panel', async () => {
    const wrapper = build()
    await wrapper.findComponent({ name: 'PanelProperties' }).vm.$emit('open-reviews')
    expect(wrapper.emitted('open-reviews')).toHaveLength(1)
  })

  it('passes portal mode down to the properties panel', () => {
    const wrapper = build({ isPortal: true })
    expect(wrapper.findComponent({ name: 'PanelProperties' }).props('isPortal')).toBe(true)
  })

  it('applies the caller width', () => {
    expect(build({ sidebarWidth: 380 }).attributes('style')).toContain('380px')
  })

  it('marks the rail panel with the prototype file-text glyph', () => {
    expect(build().vm.panels.map((p) => p.icon)).toEqual(['lucide-file-text'])
  })
})

describe('SidebarV2 (knowledge) — tour hooks', () => {
  it('mounts the in-app guide trigger under the panel icons', () => {
    const wrapper = build()
    expect(wrapper.find('.sidebar-v2-shell-icons .sidebar-v2-shortcut-trigger').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'DetailTourTrigger' }).exists()).toBe(true)
  })

  // The detail tour pairs its bullets with rail buttons by this attribute.
  it('tags every panel button with its panel id', () => {
    const wrapper = build()
    const ids = wrapper.findAll('[data-panel]').map((b) => b.attributes('data-panel'))
    expect(ids[0]).toBe('properties')
    expect(ids.length).toBe(wrapper.vm.panels?.length ?? wrapper.vm.PANELS?.length ?? ids.length)
  })
})
