import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ResourceRowCard from '../detail-card/resource-row-card.vue'

const stubs = {
  MIcon: { name: 'MIcon', template: '<i class="stub-MIcon" />', props: ['name', 'size'] },
  MTooltip: {
    name: 'MTooltip',
    props: ['disabled', 'placement'],
    template:
      '<div class="tooltip-stub" :data-disabled="String(!!disabled)"><slot name="trigger" /><span class="tooltip-content"><slot /></span></div>',
  },
}

const mountCard = (props = {}, slots = {}) =>
  mount(ResourceRowCard, { props, slots, global: { stubs } })

describe('ResourceRowCard', () => {
  it('renders the icon and title', () => {
    const wrapper = mount(ResourceRowCard, {
      props: { icon: 'file', title: 'report.pdf' },
      global: { stubs },
    })
    expect(wrapper.findComponent({ name: 'MIcon' }).props('name')).toBe('file')
    expect(wrapper.find('.rrc__title').text()).toBe('report.pdf')
  })

  it('tints the leading tile with the brand tone unless iconTone says otherwise', () => {
    const tone = (props) =>
      mountCard({ icon: 'file', title: 'x', ...props })
        .findComponent({ name: 'IconTile' })
        .props('tone')
    expect(tone()).toBe('primary')
    expect(tone({ iconTone: 'info' })).toBe('info')
  })

  it('renders the subtitle when provided', () => {
    const wrapper = mount(ResourceRowCard, {
      props: { icon: 'file', title: 'report.pdf', subtitle: '2.4 MB' },
      global: { stubs },
    })
    expect(wrapper.find('.rrc__subtitle').text()).toBe('2.4 MB')
  })

  it('does not render the subtitle block when subtitle is absent', () => {
    const wrapper = mount(ResourceRowCard, {
      props: { icon: 'file', title: 'report.pdf' },
      global: { stubs },
    })
    expect(wrapper.find('.rrc__subtitle').exists()).toBe(false)
  })

  it('falls back to "---" when title is absent', () => {
    const wrapper = mount(ResourceRowCard, {
      props: { icon: 'file' },
      global: { stubs },
    })
    expect(wrapper.find('.rrc__title').text()).toBe('---')
  })

  it('applies the wrap modifier class when titleWrap is true', () => {
    const wrapper = mount(ResourceRowCard, {
      props: { icon: 'file', title: 'report.pdf', titleWrap: true },
      global: { stubs },
    })
    expect(wrapper.find('.rrc__title').classes()).toContain('rrc__title--wrap')
  })

  it('applies the interactive modifier class by default', () => {
    const wrapper = mount(ResourceRowCard, {
      props: { icon: 'file', title: 'report.pdf' },
      global: { stubs },
    })
    expect(wrapper.classes()).toContain('rrc--interactive')
  })

  it('omits the interactive modifier class when interactive is false', () => {
    const wrapper = mount(ResourceRowCard, {
      props: { icon: 'file', title: 'report.pdf', interactive: false },
      global: { stubs },
    })
    expect(wrapper.classes()).not.toContain('rrc--interactive')
  })

  it('applies the flat modifier class and drops the bordered/interactive classes when noBorder is true', () => {
    const wrapper = mount(ResourceRowCard, {
      props: { icon: 'file', title: 'report.pdf', noBorder: true },
      global: { stubs },
    })
    expect(wrapper.classes()).toContain('rrc--flat')
    expect(wrapper.classes()).not.toContain('resource-row-card')
    expect(wrapper.classes()).not.toContain('rrc--interactive')
  })

  it('renders actions slot content when provided', () => {
    const wrapper = mount(ResourceRowCard, {
      props: { icon: 'file', title: 'report.pdf' },
      slots: { actions: '<button class="my-action">Download</button>' },
      global: { stubs },
    })
    expect(wrapper.find('.my-action').exists()).toBe(true)
  })

  it('does not render the actions wrapper when no actions slot is given', () => {
    const wrapper = mount(ResourceRowCard, {
      props: { icon: 'file', title: 'report.pdf' },
      global: { stubs },
    })
    expect(wrapper.find('.rrc__actions').exists()).toBe(false)
  })

  // ── new-design chrome: the soft-filled card used inside sidebar panels ──

  it('stacks the pill above the title by default', () => {
    const wrapper = mountCard({ pill: 'REQ-8901', title: 'Laptop offline' })
    expect(wrapper.find('.rrc__pill').text()).toBe('REQ-8901')
    expect(wrapper.find('.rrc__id--inline').exists()).toBe(false)
    // The top-aligned variant — status and actions sit against the first line.
    expect(wrapper.classes()).toContain('rrc--stacked')
  })

  it('puts the pill beside the title when asked', () => {
    const wrapper = mountCard({ pill: 'X', title: 'T', pillPlacement: 'inline' })
    expect(wrapper.find('.rrc__id--inline').exists()).toBe(true)
    expect(wrapper.classes()).not.toContain('rrc--stacked')
  })

  it('tints a status from its own colour', () => {
    const status = mountCard({ title: 'T', status: { text: 'Open', color: '#f59e0b' } }).find(
      '.rrc__status'
    )
    expect(status.text()).toBe('Open')
    expect(status.attributes('style')).toContain('--dtp-color: #f59e0b')
    expect(status.classes()).toContain('dtp--round')
    expect(status.classes()).toContain('dtp--tinted')
  })

  // The colour form and the tone form are mutually exclusive — a tone class
  // alongside an inline colour would leave the winner to stylesheet order.
  it('uses the tone ramp instead when no colour is given', () => {
    const status = mountCard({ title: 'T', status: { text: 'Active', tone: 'success' } }).find(
      '.rrc__status'
    )
    expect(status.classes()).toContain('dtp--success')
    expect(status.attributes('style')).toBeFalsy()
  })

  it('falls back to the neutral tone', () => {
    expect(
      mountCard({ title: 'T', status: { text: '?' } })
        .find('.rrc__status')
        .classes()
    ).toContain('dtp--neutral')
  })

  it('renders an inline status as a square chip beside the title', () => {
    const wrapper = mountCard({
      title: 'T',
      status: { text: 'Active', tone: 'success' },
      statusPlacement: 'inline',
    })
    expect(wrapper.find('.rrc__id .rrc__status.dtp--square').exists()).toBe(true)
    expect(wrapper.find('.rrc__aside .rrc__status').exists()).toBe(false)
  })

  it('lets #pill and #status replace the default chips', () => {
    const wrapper = mountCard(
      { title: 'T', pill: 'REQ-1', status: { text: 'Open' } },
      { pill: '<span class="my-pill">custom</span>', status: '<span class="my-status">live</span>' }
    )
    expect(wrapper.find('.my-pill').exists()).toBe(true)
    expect(wrapper.find('.my-status').exists()).toBe(true)
    // Replaced outright, not wrapped — no default chrome left behind.
    expect(wrapper.find('.rrc__pill').exists()).toBe(false)
    expect(wrapper.find('.rrc__status').exists()).toBe(false)
  })

  it('renders a #status slot with no status prop, and stacks for a #pill slot', () => {
    const wrapper = mountCard(
      { title: 'T' },
      { pill: '<span>P</span>', status: '<span class="my-status">live</span>' }
    )
    expect(wrapper.find('.rrc__aside .my-status').exists()).toBe(true)
    expect(wrapper.classes()).toContain('rrc--stacked')
  })

  it('leaves out the aside when only an inline status is present', () => {
    const wrapper = mountCard({
      title: 'T',
      status: { text: 'Active' },
      statusPlacement: 'inline',
    })
    expect(wrapper.find('.rrc__aside').exists()).toBe(false)
  })

  // ui/style/utils.less ships an unlayered `.opacity-0`, which beat the layered
  // group-hover utility — the actions were invisible on every hover.
  it('reveals hover actions with an important utility', () => {
    const classes = mountCard({ title: 'T', hoverActions: true }, { actions: '<b>a</b>' })
      .find('.rrc__actions')
      .classes()
    expect(classes).toContain('opacity-0')
    expect(classes).toContain('group-hover:opacity-100!')
  })

  it('keeps an inline status on the title line without a pill', () => {
    const wrapper = mountCard({
      title: 'Karan Malhotra',
      status: { text: 'Disabled', tone: 'danger' },
      statusPlacement: 'inline',
    })
    expect(wrapper.find('.rrc__title-line .rrc__title').exists()).toBe(true)
    expect(wrapper.find('.rrc__title-line .rrc__status').exists()).toBe(true)
  })

  it('emits activate on click and on Enter once activatable', async () => {
    const wrapper = mountCard({ title: 'T', activatable: true })
    await wrapper.find('.rrc__head').trigger('click')
    await wrapper.find('.rrc__head').trigger('keydown.enter')
    expect(wrapper.emitted('activate')).toHaveLength(2)
  })

  // Patch file previews are cards but not links — they must stay inert.
  it('stays inert and untabbable by default', async () => {
    const wrapper = mountCard({ title: 'T' })
    expect(wrapper.find('.rrc__head').attributes('tabindex')).toBeUndefined()
    await wrapper.find('.rrc__head').trigger('click')
    expect(wrapper.emitted('activate')).toBeUndefined()
  })

  // Row actions are their own targets — bubbling would open the record too.
  it('does not activate the card from the actions slot', async () => {
    const wrapper = mountCard(
      { title: 'T', activatable: true },
      { actions: '<button class="x" />' }
    )
    await wrapper.find('.rrc__actions .x').trigger('click')
    expect(wrapper.emitted('activate')).toBeUndefined()
  })

  it('renders the body only while open', async () => {
    const wrapper = mountCard({ title: 'T', chevron: true }, { body: '<p class="b">detail</p>' })
    expect(wrapper.find('.rrc__body').exists()).toBe(false)
    expect(wrapper.classes()).not.toContain('is-open')

    await wrapper.setProps({ open: true })
    expect(wrapper.find('.rrc__body .b').exists()).toBe(true)
    expect(wrapper.classes()).toContain('is-open')
  })

  it('swaps the leading icon for a custom avatar', () => {
    const wrapper = mountCard({ title: 'T' }, { leading: '<i class="av" />' })
    expect(wrapper.find('.rrc__leading .av').exists()).toBe(true)
    expect(wrapper.findComponent({ name: 'MIcon' }).exists()).toBe(false)
  })

  it('drops the leading block entirely with neither icon nor avatar', () => {
    expect(mountCard({ title: 'T' }).find('.rrc__leading').exists()).toBe(false)
  })

  it('tints on hover only while activatable', () => {
    expect(mountCard({ title: 'T', noBorder: true }).classes()).not.toContain('rrc--hover-tint')
    expect(mountCard({ title: 'T', noBorder: true, activatable: true }).classes()).toContain(
      'rrc--hover-tint'
    )
  })

  // A card that only expands in place is not navigating anywhere, so the
  // reference draws no hover on it (the notification card).
  it('drops the hover tint when hoverTint is off', () => {
    const wrapper = mountCard({ title: 'T', noBorder: true, activatable: true, hoverTint: false })
    expect(wrapper.classes()).not.toContain('rrc--hover-tint')
    // Still activatable — only the tint goes away, not the interaction.
    expect(wrapper.classes()).toContain('rrc--activatable')
    expect(wrapper.find('.rrc__head').attributes('tabindex')).toBe('0')
  })
})
