import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import SuggestionRow from '../suggestion-row.vue'

const BASE = {
  pill: 'KB-1024',
  title: 'SolarWinds Setup Guide',
  status: { text: 'Published', color: '#89c540' },
  authorId: 42,
}

const stubs = {
  MTooltip: {
    name: 'MTooltip',
    props: ['disabled', 'placement'],
    template:
      '<div class="tooltip-stub" :data-disabled="String(!!disabled)"><slot name="trigger" /><span class="tooltip-content"><slot /></span></div>',
  },
}

const mountRow = (props = {}, slots = {}) =>
  mount(SuggestionRow, { props: { ...BASE, ...props }, slots, global: { stubs } })

describe('SuggestionRow', () => {
  it('stacks the pill above the title', () => {
    const wrapper = mountRow()
    expect(wrapper.find('.rrc__pill').text()).toBe('KB-1024')
    expect(wrapper.find('.rrc__title').text()).toBe('SolarWinds Setup Guide')
    // Both in the same column — that is what puts them on separate lines.
    expect(wrapper.find('.rrc__id .rrc__pill').exists()).toBe(true)
    expect(wrapper.find('.rrc__id .rrc__title').exists()).toBe(true)
  })

  it('tints the status pill from its own colour', () => {
    const status = mountRow().find('.rrc__status')
    expect(status.text()).toBe('Published')
    expect(status.attributes('style')).toContain('--dtp-color: #89c540')
  })

  it('omits the status pill when there is no status', () => {
    expect(mountRow({ status: undefined }).find('.rrc__status').exists()).toBe(false)
  })

  it('renders the author line when there is an author', () => {
    expect(mountRow().find('.rrc__subtitle').exists()).toBe(true)
  })

  it('omits the author line with neither author nor meta', () => {
    const wrapper = mountRow({ authorId: undefined, author: undefined, meta: undefined })
    expect(wrapper.find('.rrc__subtitle').exists()).toBe(false)
  })

  // The payload already carries the name (requesterData); relying on the id
  // alone leaves FlotoUserDrawer to resolve it, which renders blank on a miss.
  it('passes a pre-resolved author object straight through', () => {
    // The global FlotoUserDrawer stub declares no props, so it cannot report
    // what it received — this one can.
    const FlotoUserDrawer = {
      name: 'FlotoUserDrawer',
      props: ['userId', 'user'],
      template: '<span class="drawer">{{ user && user.name }}</span>',
    }
    const wrapper = mount(SuggestionRow, {
      props: { ...BASE, authorId: undefined, author: { id: 5, name: 'Test', email: 't@x.io' } },
      global: { stubs: { FlotoUserDrawer } },
    })
    expect(wrapper.find('.rrc__subtitle').exists()).toBe(true)
    expect(wrapper.find('.drawer').text()).toBe('Test')
  })

  // Sending both makes FlotoUserDrawer re-resolve from the technician store and
  // overwrite the object — it rendered the technician in a requester's row.
  it('suppresses user-id whenever a resolved author object is given', () => {
    const FlotoUserDrawer = {
      name: 'FlotoUserDrawer',
      props: ['userId', 'user'],
      template: '<span class="drawer" />',
    }
    const withBoth = mount(SuggestionRow, {
      props: { ...BASE, authorId: 7, author: { id: 5, name: 'Test' } },
      global: { stubs: { FlotoUserDrawer } },
    })
    expect(withBoth.findComponent({ name: 'FlotoUserDrawer' }).props('userId')).toBeUndefined()

    const idOnly = mount(SuggestionRow, {
      props: { ...BASE, authorId: 7, author: undefined },
      global: { stubs: { FlotoUserDrawer } },
    })
    expect(idOnly.findComponent({ name: 'FlotoUserDrawer' }).props('userId')).toBe(7)
  })

  it('renders a trailing meta note beside the author', () => {
    expect(mountRow({ meta: '85% match' }).find('.sg-row__meta').text()).toBe('85% match')
  })

  it('keeps the meta line when there is no author', () => {
    const wrapper = mountRow({ authorId: undefined, meta: '85% match' })
    expect(wrapper.find('.rrc__subtitle').exists()).toBe(true)
  })

  it('emits activate on click and on Enter', async () => {
    const wrapper = mountRow()
    await wrapper.find('.rrc__head').trigger('click')
    await wrapper.find('.rrc__head').trigger('keydown.enter')
    expect(wrapper.emitted('activate')).toHaveLength(2)
  })

  it('renders the actions slot only when provided', () => {
    expect(mountRow().find('.rrc__actions').exists()).toBe(false)
    const withActions = mountRow({}, { actions: '<button class="x">link</button>' })
    expect(withActions.find('.rrc__actions .x').exists()).toBe(true)
  })
})
