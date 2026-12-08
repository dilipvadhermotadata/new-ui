import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PanelTabTooltip from '../panel-tab-tooltip.vue'

const panel = (overrides = {}) => ({
  id: 32,
  moduleName: 'request',
  name: 'INC-32',
  subject: 'My Internet Down',
  meta: null,
  ...overrides,
})

const route = { name: 'ticket.view', params: { id: 32, ticketType: 'request' } }

// The harness's global MTooltip stub renders its default slot only; the link
// lives in the trigger slot.
const MTooltip = { template: '<div class="stub-MTooltip"><slot name="trigger" /></div>' }

const mountCard = (p, props = {}) =>
  mount(PanelTabTooltip, { props: { panel: panel(p), ...props }, global: { stubs: { MTooltip } } })

const metaLabels = (wrapper) =>
  wrapper.findAll('.dsv-tt-meta-item').map((n) => n.text().replace(/\s+/g, ' ').trim())

describe('PanelTabTooltip', () => {
  it('shows the id pill and the full untruncated subject', () => {
    const wrapper = mountCard()
    expect(wrapper.find('.dsv-tt-id').text()).toBe('INC-32')
    expect(wrapper.find('.dsv-tt-subject').text()).toBe('My Internet Down')
  })

  it('shows a name-only record (a report) as the title, not as an id pill', () => {
    const wrapper = mountCard({ name: 'SLA Breach Summary', subject: null })
    expect(wrapper.find('.dsv-tt-id').exists()).toBe(false)
    expect(wrapper.find('.dsv-tt-subject').text()).toBe('SLA Breach Summary')
  })

  it('renders no meta row when the module published nothing', () => {
    expect(mountCard().find('.dsv-tt-meta').exists()).toBe(false)
  })

  it('renders the entries in the order the module published them', () => {
    const wrapper = mountCard({
      meta: {
        entries: [
          { key: 'status', label: 'Open', color: '#3d8bd0' },
          { key: 'priority', label: 'High', color: '#dc2626' },
          { key: 'assignee', label: 'Sarah Johnson', user: true },
        ],
      },
    })
    expect(metaLabels(wrapper)).toEqual(['Open', 'High', 'Sarah Johnson'])
  })

  it('draws a dot for a coloured entry and a user icon for a person', () => {
    const wrapper = mountCard({
      meta: {
        entries: [
          { key: 'status', label: 'Open', color: '#3d8bd0' },
          { key: 'assignee', label: 'Unassigned', user: true },
        ],
      },
    })
    const items = wrapper.findAll('.dsv-tt-meta-item')
    expect(items[0].findComponent({ name: 'FlotoDot' }).attributes('bg')).toBe('#3d8bd0')
    expect(items[1].findComponent({ name: 'FlotoDot' }).exists()).toBe(false)
    expect(items[1].findComponent({ name: 'MIcon' }).exists()).toBe(true)
  })

  it('prints a prefixed entry as a faint label before its value', () => {
    const wrapper = mountCard({
      meta: { entries: [{ key: 'type', prefix: 'Type', label: 'Mac Laptop' }] },
    })
    const spans = wrapper.find('.dsv-tt-meta-item').findAll('span')
    expect(spans.map((s) => s.text())).toEqual(['Type', 'Mac Laptop'])
    expect(spans[0].classes()).toContain('dsv-tt-label')
    expect(spans[1].classes()).toContain('dsv-tt-value')
  })

  it('drops an entry the module could not resolve a label for', () => {
    const wrapper = mountCard({ meta: { entries: [{ key: 'status', color: '#3d8bd0' }, null] } })
    expect(wrapper.find('.dsv-tt-meta').exists()).toBe(false)
  })

  it('ignores a meta persisted in the pre-entries shape', () => {
    const wrapper = mountCard({ meta: { assignee: 'Sarah Johnson', status: { label: 'Open' } } })
    expect(wrapper.find('.dsv-tt-meta').exists()).toBe(false)
  })

  it('shows a note line above the entries when the module published one', () => {
    const wrapper = mountCard({
      meta: {
        note: { label: 'Approval pending', color: 'var(--secondary-orange)' },
        entries: [{ key: 'severity', prefix: 'Severity', label: 'High' }],
      },
    })
    const note = wrapper.find('.dsv-tt-note')
    expect(note.text()).toBe('Approval pending')
    expect(note.attributes('style')).toContain('--secondary-orange')
    expect(note.findComponent({ name: 'FlotoDot' }).attributes('bg')).toBe(
      'var(--secondary-orange)'
    )
    expect(
      mountCard({ meta: { entries: [] } })
        .find('.dsv-tt-note')
        .exists()
    ).toBe(false)
  })

  it('links to the record page in a new tab when a route is given', () => {
    const link = mountCard({}, { to: route }).findComponent({ name: 'FlotoLink' })
    expect(link.exists()).toBe(true)
    expect(link.attributes('target')).toBe('_blank')
    expect(link.findComponent({ name: 'MIcon' }).exists()).toBe(true)
  })

  it('offers no link for a panel that has no route to open', () => {
    expect(mountCard().findComponent({ name: 'FlotoLink' }).exists()).toBe(false)
  })

  it('survives a tab whose record has not loaded yet', () => {
    const wrapper = mountCard({ name: null, subject: null })
    expect(wrapper.find('.dsv-tt-id').exists()).toBe(false)
    expect(wrapper.find('.dsv-tt-subject').exists()).toBe(false)
  })

  it('labels an approval with an Approval chip before the id', () => {
    const wrapper = mountCard({ moduleName: 'my-approval' })
    expect(wrapper.find('.dsv-tt-approval').text()).toBe('approval')
    expect(mountCard().find('.dsv-tt-approval').exists()).toBe(false)
  })
})
