import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import EntityCardItem from '@components/entity-card-item.vue'

vi.mock('vue-router', () => ({
  useRouter: () => ({ resolve: (to) => ({ href: `/resolved/${to.name}` }) }),
}))

// The global test-setup stub for every M* component only forwards the
// default slot (`<slot />`), not named slots — fine for MRow/MCol (which
// this app only ever uses with a default slot) but EntityCardItem genuinely
// needs MCard's #header/#extra, so this file overrides the stub locally to
// keep that fidelity without changing the shared stub for every other test.
const mcardStub = {
  name: 'MCard',
  template: `
    <div class="stub-MCard">
      <div class="stub-MCard-header"><slot name="header" /></div>
      <div class="stub-MCard-extra"><slot name="extra" /></div>
      <slot />
    </div>
  `,
}
const globalOpts = { stubs: { MCard: mcardStub } }

describe('EntityCardItem', () => {
  const item = { id: 1, ipAddress: '10.0.0.1', osName: 'Windows 11' }
  const columns = [
    { name: 'IP Address', key: 'ipAddress' },
    { name: 'OS Name', key: 'osName' },
  ]

  it('renders without errors', () => {
    const wrapper = mount(EntityCardItem, { props: { item, columns }, global: globalOpts })
    expect(wrapper.exists()).toBe(true)
  })

  it('shows the display id and title', () => {
    const wrapper = mount(EntityCardItem, {
      props: { item, columns, displayId: 'EP-1', title: 'my-host' },
      global: globalOpts,
    })
    expect(wrapper.text()).toContain('EP-1')
    expect(wrapper.text()).toContain('my-host')
  })

  it('falls back to --- when title is empty', () => {
    const wrapper = mount(EntityCardItem, { props: { item, columns }, global: globalOpts })
    expect(wrapper.text()).toContain('---')
  })

  it('renders every column label and its field value', () => {
    const wrapper = mount(EntityCardItem, { props: { item, columns }, global: globalOpts })
    expect(wrapper.text()).toContain('IP Address')
    expect(wrapper.text()).toContain('10.0.0.1')
    expect(wrapper.text()).toContain('OS Name')
    expect(wrapper.text()).toContain('Windows 11')
  })

  it('shows --- for a missing field value', () => {
    const wrapper = mount(EntityCardItem, {
      props: { item: { id: 1 }, columns: [{ name: 'IP Address', key: 'ipAddress' }] },
      global: globalOpts,
    })
    expect(wrapper.text()).toContain('---')
  })

  it('joins array field values with a comma', () => {
    const wrapper = mount(EntityCardItem, {
      props: {
        item: { id: 1, tags: ['a', 'b'] },
        columns: [{ name: 'Tags', key: 'tags' }],
      },
      global: globalOpts,
    })
    expect(wrapper.text()).toContain('a, b')
  })

  it('lets a caller override a field via the field-<key> slot', () => {
    const wrapper = mount(EntityCardItem, {
      props: { item, columns },
      global: globalOpts,
      slots: {
        'field-osName': '<span class="custom-os">Custom OS render</span>',
      },
    })
    expect(wrapper.find('.custom-os').text()).toBe('Custom OS render')
  })

  it('renders custom icon slot content instead of the default status dot', () => {
    const wrapper = mount(EntityCardItem, {
      props: { item, columns },
      global: globalOpts,
      slots: { icon: '<span class="my-icon">icon</span>' },
    })
    expect(wrapper.find('.my-icon').exists()).toBe(true)
  })

  it('shows a checkbox only when selectable', () => {
    const notSelectable = mount(EntityCardItem, {
      props: { item, columns },
      global: globalOpts,
    })
    expect(notSelectable.findComponent({ name: 'MCheckbox' }).exists()).toBe(false)

    const selectable = mount(EntityCardItem, {
      props: { item, columns, selectable: true },
      global: globalOpts,
    })
    expect(selectable.findComponent({ name: 'MCheckbox' }).exists()).toBe(true)
  })

  it('emits toggle-select when the checkbox changes', async () => {
    const wrapper = mount(EntityCardItem, {
      props: { item, columns, selectable: true },
      global: globalOpts,
    })
    await wrapper.findComponent({ name: 'MCheckbox' }).vm.$emit('change')
    expect(wrapper.emitted('toggle-select')).toHaveLength(1)
  })

  it('reflects isSelected on the checkbox', () => {
    // MCheckbox is auto-stubbed in this test environment, so its bound props
    // land as plain attributes on the stub rather than being readable via
    // .props().
    const wrapper = mount(EntityCardItem, {
      props: { item, columns, selectable: true, isSelected: true },
      global: globalOpts,
    })
    expect(wrapper.findComponent({ name: 'MCheckbox' }).attributes('checked')).toBe('true')
  })

  it('renders the actions slot only when provided', () => {
    const withoutActions = mount(EntityCardItem, {
      props: { item, columns },
      global: globalOpts,
    })
    expect(withoutActions.find('.card-actions').exists()).toBe(false)

    const withActions = mount(EntityCardItem, {
      props: { item, columns },
      global: globalOpts,
      slots: { actions: '<button class="my-action">x</button>' },
    })
    expect(withActions.find('.card-actions .my-action').exists()).toBe(true)
  })

  it('renders the title as a resolved link when link prop is set', () => {
    const wrapper = mount(EntityCardItem, {
      props: { item, columns, title: 'my-host', link: { name: 'computer.view' } },
      global: globalOpts,
    })
    const link = wrapper.find('a')
    expect(link.exists()).toBe(true)
    expect(link.attributes('href')).toBe('/resolved/computer.view')
    expect(link.text()).toBe('my-host')
  })

  it('uses a string link as the href verbatim', () => {
    const wrapper = mount(EntityCardItem, {
      props: {
        item,
        columns,
        displayId: 'PKG-1',
        title: 'pkg',
        link: 'admin/packages/42?disabled=true',
      },
      global: globalOpts,
    })
    expect(wrapper.find('a').attributes('href')).toBe('admin/packages/42?disabled=true')
  })

  it('truncates a long display id instead of overflowing', () => {
    const wrapper = mount(EntityCardItem, {
      props: { item, columns, displayId: 'A very long name that is not an id' },
      global: globalOpts,
    })
    const pill = wrapper.find('.resource-name-pill')
    expect(pill.classes()).toEqual(expect.arrayContaining(['max-w-full', 'text-ellipsis']))
    expect(pill.attributes('title')).toBe('A very long name that is not an id')
  })

  it('makes the id pill the link and keeps the title plain when both are given', () => {
    const wrapper = mount(EntityCardItem, {
      props: {
        item,
        columns,
        displayId: 'PCH-1',
        title: 'Edge',
        link: { name: 'patch.view' },
      },
      global: globalOpts,
    })
    const pill = wrapper.find('a.resource-name-pill')
    expect(pill.attributes('href')).toBe('/resolved/patch.view')
    expect(wrapper.find('.entity-card-title').element.tagName).toBe('SPAN')
    expect(wrapper.find('.entity-card-title').classes()).toContain('text-primary')
  })

  it('renders the status slot content when provided', () => {
    const wrapper = mount(EntityCardItem, {
      props: { item, columns },
      global: globalOpts,
      slots: { status: '<span class="my-status">Active</span>' },
    })
    expect(wrapper.find('.my-status').text()).toBe('Active')
  })

  it('renders on top of MCard with the shared interactive-card treatment', () => {
    const wrapper = mount(EntityCardItem, { props: { item, columns }, global: globalOpts })
    const card = wrapper.findComponent({ name: 'MCard' })
    expect(card.exists()).toBe(true)
    expect(card.classes()).toContain('m-interactive-card')
  })

  it('marks the card as highlighted when selected', () => {
    const wrapper = mount(EntityCardItem, {
      props: { item, columns, selectable: true, isSelected: true },
      global: globalOpts,
    })
    expect(wrapper.findComponent({ name: 'MCard' }).classes()).toContain('is-highlighted')
  })

  it('does not mark the card as highlighted when not selected', () => {
    const wrapper = mount(EntityCardItem, {
      props: { item, columns, selectable: true, isSelected: false },
      global: globalOpts,
    })
    expect(wrapper.findComponent({ name: 'MCard' }).classes()).not.toContain('is-highlighted')
  })
  it('keeps the title primary and underlines it on hover only when it is the link', () => {
    const plain = mount(EntityCardItem, {
      props: { item, columns, title: 'my-host' },
      global: globalOpts,
    })
    expect(plain.find('.entity-card-title').classes()).toContain('text-primary')

    const linked = mount(EntityCardItem, {
      props: { item, columns, title: 'my-host', link: { name: 'computer.view' } },
      global: globalOpts,
    })
    const classes = linked.find('.entity-card-title').classes()
    expect(classes).toContain('text-primary')
    expect(classes).toContain('hover:underline')
    expect(classes).not.toContain('text-page-link')
  })

  it('renders the before-fields slot above the field grid only when provided', () => {
    const without = mount(EntityCardItem, { props: { item, columns }, global: globalOpts })
    expect(without.find('.my-highlight').exists()).toBe(false)

    const wrapper = mount(EntityCardItem, {
      props: { item, columns },
      global: globalOpts,
      slots: { 'before-fields': '<span class="my-highlight">Chrome</span>' },
    })
    const highlight = wrapper.find('.my-highlight')
    expect(highlight.exists()).toBe(true)
    expect(
      highlight.element.compareDocumentPosition(wrapper.find('.card-fields').element) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
  })
})
