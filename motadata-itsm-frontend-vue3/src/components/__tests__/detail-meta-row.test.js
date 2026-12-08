import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import DetailMetaRow from '../detail-card/detail-meta-row.vue'

// MDivider isn't in the global test stubs list — stub locally. MTooltip IS
// globally stubbed (tests/setup.js), but only as `<div><slot /></div>` — its
// named #trigger slot would be silently dropped, and detail-meta-row.vue
// puts the "+N" button there. Override it locally so both the trigger and
// the tooltip body (default slot) render as real, findable children.
const stubs = {
  MDivider: { name: 'MDivider', template: '<hr class="stub-MDivider" />' },
  MTooltip: {
    name: 'MTooltip',
    template: '<div class="stub-MTooltip"><slot name="trigger" /><slot /></div>',
  },
}

const ENTRIES = [
  { key: 'status', label: 'Status', value: 'Open', color: '#00c853' },
  { key: 'priority', label: 'Priority', value: 'High' },
  { key: 'owner', label: 'Owner', value: 'Jane Doe' },
]

// recomputeFit() runs onMounted and reads real layout (clientWidth,
// getBoundingClientRect) to decide how many entries fit before collapsing
// the rest behind "+N" — mock those two on the prototypes per test to
// simulate a wide vs. narrow container, then flushPromises() (the fit
// recompute is scheduled via nextTick) before asserting on the DOM.
describe('DetailMetaRow', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('renders every entry (all fit) when the container is wide enough', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(2000)
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 50 })

    const wrapper = mount(DetailMetaRow, { props: { entries: ENTRIES }, global: { stubs } })
    await flushPromises()
    const visibleLabels = wrapper.findAll('.detail-v2-meta > .detail-v2-meta-item .detail-label')
    expect(visibleLabels.map((l) => l.text())).toEqual(['Status', 'Priority', 'Owner'])
  })

  it('renders each entry label and value', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(2000)
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 50 })

    const wrapper = mount(DetailMetaRow, { props: { entries: ENTRIES }, global: { stubs } })
    await flushPromises()
    expect(wrapper.text()).toContain('Status')
    expect(wrapper.text()).toContain('Open')
    expect(wrapper.text()).toContain('Priority')
    expect(wrapper.text()).toContain('High')
  })

  it('renders a color dot only for entries that define a color', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(2000)
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 50 })

    const wrapper = mount(DetailMetaRow, { props: { entries: ENTRIES }, global: { stubs } })
    await flushPromises()
    const dots = wrapper.findAll('.detail-v2-meta > .detail-v2-meta-item .stub-FlotoDot')
    // only 'status' entry has a color
    expect(dots).toHaveLength(1)
  })

  it('collapses overflowing entries behind a "+N" trigger when the container is narrow', async () => {
    // Container is narrow (300px), each measured item reports 150px wide —
    // only the first entry fits before the reserve pushes past `available`.
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300)
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 150 })

    const wrapper = mount(DetailMetaRow, { props: { entries: ENTRIES }, global: { stubs } })
    await flushPromises()
    const trigger = wrapper.find('.dmr__more')
    expect(trigger.exists()).toBe(true)
    expect(trigger.text()).toBe('+2')
  })

  it('lists the overflowing entries inside the tooltip content', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300)
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 150 })

    const wrapper = mount(DetailMetaRow, { props: { entries: ENTRIES }, global: { stubs } })
    await flushPromises()
    const overflowRows = wrapper.findAll('.dmr__overflow-row')
    expect(overflowRows).toHaveLength(2)
    expect(overflowRows[0].text()).toContain('Priority')
    expect(overflowRows[1].text()).toContain('Owner')
  })

  it('always shows at least one entry even when the row is pathologically narrow', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(0)
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 500 })

    const wrapper = mount(DetailMetaRow, { props: { entries: ENTRIES }, global: { stubs } })
    await flushPromises()
    const visibleItems = wrapper.findAll('.detail-v2-meta > .detail-v2-meta-item')
    expect(visibleItems).toHaveLength(1)
  })

  it('does not render the "+N" trigger when nothing overflows', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(2000)
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 50 })

    const wrapper = mount(DetailMetaRow, { props: { entries: ENTRIES }, global: { stubs } })
    await flushPromises()
    expect(wrapper.find('.dmr__more').exists()).toBe(false)
  })

  // Tags sit last in the fit sequence, so they fold into "+N" before any
  // labelled entry does — the reference prototype collapses the SLA tag too
  // once the split panel is narrow.
  const TAGS = [{ key: 'sla', label: 'SLA Overdue', tone: 'danger' }]

  it('counts a tag that does not fit inside the "+N" total', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300)
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 150 })

    const wrapper = mount(DetailMetaRow, {
      props: { entries: ENTRIES, tags: TAGS },
      global: { stubs },
    })
    await flushPromises()
    // 2 overflowing entries + the tag
    expect(wrapper.find('.dmr__more').text()).toBe('+3')
    expect(wrapper.findAll('.dmr__overflow-tag')).toHaveLength(1)
    expect(wrapper.find('.dmr__overflow-tag').text()).toContain('SLA Overdue')
  })

  // Portal rows can have no field entries at all — the tags must still be
  // measured against the width instead of all folding into "+N".
  it('shows tags on the row when there are no entries and they fit', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(2000)
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 50 })

    const wrapper = mount(DetailMetaRow, {
      props: { entries: [], tags: [...TAGS, { key: 'reopened', label: 'Reopened' }] },
      global: { stubs },
    })
    await flushPromises()
    expect(wrapper.find('.dmr__more').exists()).toBe(false)
    expect(wrapper.findAll('.dmr__overflow-tag')).toHaveLength(0)
    // Both pills on the row itself, plus their offscreen measure copies.
    expect(wrapper.findAllComponents({ name: 'DetailTagPill' })).toHaveLength(4)
  })

  it('keeps the tag on the row when everything fits', async () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(2000)
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({ width: 50 })

    const wrapper = mount(DetailMetaRow, {
      props: { entries: ENTRIES, tags: TAGS },
      global: { stubs },
    })
    await flushPromises()
    expect(wrapper.find('.dmr__more').exists()).toBe(false)
    expect(wrapper.findAll('.dmr__overflow-tag')).toHaveLength(0)
    // Rendered once on the row itself, once in the offscreen measure strip.
    expect(wrapper.findAllComponents({ name: 'DetailTagPill' }).length).toBeGreaterThan(1)
  })
})
