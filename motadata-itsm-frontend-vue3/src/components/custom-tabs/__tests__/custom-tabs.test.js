import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

import CustomTabs from '../custom-tabs.vue'

describe('CustomTabs', () => {
  const tabs = [
    { key: 'tab1', label: 'Tab One', icon: 'home', count: 5 },
    { key: 'tab2', label: 'Tab Two', icon: 'cog', count: 3 },
    { key: 'tab3', label: 'Tab Three', icon: 'user', count: 0 },
  ]

  const createWrapper = (props = {}) =>
    mount(CustomTabs, {
      props: { tabs, modelValue: 'tab1', ...props },
    })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.find('.custom-tabs').exists()).toBe(true)
  })

  it('renders all tab headers', () => {
    const wrapper = createWrapper()
    const headers = wrapper.findAll('.tab-header')
    expect(headers).toHaveLength(3)
  })

  it('displays tab labels', () => {
    const wrapper = createWrapper()
    expect(wrapper.text()).toContain('Tab One')
    expect(wrapper.text()).toContain('Tab Two')
    expect(wrapper.text()).toContain('Tab Three')
  })

  it('applies active-tab class to selected tab', () => {
    const wrapper = createWrapper({ modelValue: 'tab2' })
    const headers = wrapper.findAll('.tab-header')
    expect(headers[0].classes()).not.toContain('active-tab')
    expect(headers[1].classes()).toContain('active-tab')
    expect(headers[2].classes()).not.toContain('active-tab')
  })

  it('emits update:modelValue on tab click', async () => {
    const wrapper = createWrapper()
    const headers = wrapper.findAll('.tab-header')
    await headers[1].trigger('click')
    expect(wrapper.emitted('update:modelValue')).toEqual([['tab2']])
  })

  it('emits update:modelValue on Enter keydown', async () => {
    const wrapper = createWrapper()
    const headers = wrapper.findAll('.tab-header')
    await headers[2].trigger('keydown.enter')
    expect(wrapper.emitted('update:modelValue')).toEqual([['tab3']])
  })

  it('shows count badges when showCount is true', () => {
    const wrapper = createWrapper({ showCount: true })
    const badges = wrapper.findAll('.count-badge')
    expect(badges).toHaveLength(3)
    expect(badges[0].text()).toBe('5')
    expect(badges[1].text()).toBe('3')
    expect(badges[2].text()).toBe('0')
  })

  it('hides count badges when showCount is false', () => {
    const wrapper = createWrapper({ showCount: false })
    expect(wrapper.findAll('.count-badge')).toHaveLength(0)
  })

  // Per-tab opt-out: a tab with no `count` must not render a spurious badge,
  // while a real 0 still shows.
  it('skips the badge for a tab that carries no count', () => {
    const mixed = [
      { key: 'a', label: 'A', icon: 'home', count: 4 },
      { key: 'b', label: 'B', icon: 'cog' },
      { key: 'c', label: 'C', icon: 'user', count: 0 },
    ]
    const wrapper = createWrapper({ tabs: mixed, showCount: true })
    const badges = wrapper.findAll('.tab-headers .count-badge')
    expect(badges.map((b) => b.text())).toEqual(['4', '0'])
  })

  it('renders an iconless tab without a leading icon or its gap', () => {
    expect(createWrapper().find('.tab-header .icon').exists()).toBe(true)
    const wrapper = createWrapper({ tabs: [{ key: 'a', label: 'A' }], modelValue: 'a' })
    const header = wrapper.find('.tab-header')
    expect(header.find('.icon').exists()).toBe(false)
    expect(header.find('.tab-label').classes()).not.toContain('ml-1')
  })

  it('renders buttons slot', () => {
    const wrapper = mount(CustomTabs, {
      props: { tabs, modelValue: 'tab1' },
      slots: { buttons: '<button class="extra-btn">Extra</button>' },
    })
    expect(wrapper.find('.extra-btn').exists()).toBe(true)
  })

  it('renders default slot for tab content', () => {
    const wrapper = mount(CustomTabs, {
      props: { tabs, modelValue: 'tab1' },
      slots: { default: '<div class="content">Tab Content</div>' },
    })
    expect(wrapper.find('.content').exists()).toBe(true)
    expect(wrapper.text()).toContain('Tab Content')
  })

  // Collapse-to-dropdown: the strip measures itself against the space left by
  // the buttons group, so mock layout to simulate a narrow (split-panel) row.
  // MDropdown's global stub drops named slots — stub it locally so the trigger
  // and menu render.
  const dropdownStubs = {
    MDropdown: {
      name: 'MDropdown',
      template: '<div class="stub-MDropdown"><slot name="trigger" /><slot name="menu" /></div>',
    },
    MMenu: { name: 'MMenu', template: '<div class="stub-MMenu"><slot /></div>' },
    MMenuItem: { name: 'MMenuItem', template: '<div class="stub-MMenuItem"><slot /></div>' },
  }

  const mountWithWidths = ({ rootWidth, stripWidth, ...props }) => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(rootWidth)
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function () {
      // Only the offscreen measure strip reports the tabs' natural width; the
      // buttons wrapper (and anything else) measures as zero.
      return { width: this.classList?.contains('ct-measure') ? stripWidth : 0 }
    })
    return mount(CustomTabs, {
      props: { tabs, modelValue: 'tab1', showCount: true, ...props },
      global: { stubs: dropdownStubs },
    })
  }

  it('keeps the full tab strip when it fits beside the buttons', async () => {
    const wrapper = mountWithWidths({ rootWidth: 900, stripWidth: 400 })
    await flushPromises()
    expect(wrapper.findAll('.tab-header')).toHaveLength(3)
    expect(wrapper.find('.collapsed-tab-trigger').exists()).toBe(false)
  })

  it('collapses the strip into a dropdown carrying the active tab when it does not fit', async () => {
    const wrapper = mountWithWidths({ rootWidth: 300, stripWidth: 600, modelValue: 'tab2' })
    await flushPromises()
    const trigger = wrapper.find('.collapsed-tab-trigger')
    expect(trigger.exists()).toBe(true)
    expect(trigger.text()).toContain('Tab Two')
    expect(trigger.text()).toContain('3')
    // The tabs themselves now live only in the dropdown menu.
    expect(wrapper.findAll('.tab-header')).toHaveLength(1)
  })

  it('emits update:modelValue when a tab is picked from the collapsed dropdown', async () => {
    const wrapper = mountWithWidths({ rootWidth: 300, stripWidth: 600 })
    await flushPromises()
    const items = wrapper.findAll('.stub-MMenuItem')
    expect(items).toHaveLength(3)
    await items[2].trigger('click')
    expect(wrapper.emitted('update:modelValue')[0]).toEqual(['tab3'])
  })
})

describe('CustomTabs — bare strip', () => {
  const tabs = [
    { key: 'all', label: 'All', count: 9 },
    { key: 'open', label: 'Open', count: 2 },
  ]
  const mountBare = (props = {}) =>
    mount(CustomTabs, { props: { tabs, bare: true, modelValue: 'all', ...props } })

  it('renders the strip alone — no divider, no content wrapper', () => {
    const wrapper = mountBare()
    expect(wrapper.findAll('.tab-header')).toHaveLength(2)
    expect(wrapper.find('.tab-content').exists()).toBe(false)
  })

  it('drops the offscreen measure strip, since a bare row wraps instead of collapsing', () => {
    expect(mountBare().find('.ct-measure').exists()).toBe(false)
  })

  it('wraps rather than collapsing into a dropdown when the row is narrow', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(100)
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 600 })
    const wrapper = mountBare()
    await flushPromises()
    expect(wrapper.find('.collapsed-tab-trigger').exists()).toBe(false)
    expect(wrapper.find('.tab-headers').classes()).toContain('bare')
  })

  // Used as a filter row inside another tab's body, where no tab is selected yet.
  it('mounts with no modelValue selected', () => {
    const wrapper = mountBare({ modelValue: null })
    expect(wrapper.findAll('.active-tab')).toHaveLength(0)
  })
})
