import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const viewport = ref({ zoom: 1 })
vi.mock('@vue-flow/core', () => ({
  useVueFlow: () => ({ viewport }),
}))

import GraphNodeHoverCard from '../graph-node-hover-card.vue'

const stubs = {
  MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
  MIcon: { name: 'MIcon', props: ['name', 'size'], template: '<i class="m-icon" />' },
  MButton: {
    name: 'MButton',
    emits: ['click'],
    template: '<button @click="$emit(\'click\', $event)"><slot /></button>',
  },
  FlotoDot: { name: 'FlotoDot', props: ['bg', 'size'], template: '<i class="dot" />' },
  FlotoUserDrawer: {
    name: 'FlotoUserDrawer',
    props: ['userId'],
    template: '<span class="user" />',
  },
}

const CARD = '[data-test="node-card"]'
const mountCard = (props = {}) =>
  mount(GraphNodeHoverCard, {
    props: { open: true, id: 'AST-2', title: 'Node 1', ...props },
    slots: { icon: '<i class="slot-icon" />' },
    global: { stubs },
  })

describe('GraphNodeHoverCard', () => {
  beforeEach(() => {
    viewport.value = { zoom: 1 }
  })

  it('renders nothing while closed', () => {
    expect(mountCard({ open: false }).find(CARD).exists()).toBe(false)
  })

  it('shows the id pill, title and the icon slot', () => {
    const w = mountCard()
    expect(w.find('.resource-name-pill').text()).toBe('AST-2')
    expect(w.text()).toContain('Node 1')
    expect(w.find('.slot-icon').exists()).toBe(true)
  })

  it('wraps the title in a tooltip carrying the full text', () => {
    const w = mountCard({ title: 'A very long cumulative update title' })
    const title = w.find('[data-test="node-card-title"]')
    expect(title.text()).toBe('A very long cumulative update title')
    const tooltip = w
      .findAllComponents({ name: 'MTooltip' })
      .find((c) => c.find('[data-test="node-card-title"]').exists())
    expect(tooltip).toBeDefined()
    expect(tooltip.text()).toContain('A very long cumulative update title')
  })

  it('hides the pill when no id is given', () => {
    expect(mountCard({ id: '' }).find('.resource-name-pill').exists()).toBe(false)
  })

  it('renders plain, dot and user rows from the row model', () => {
    const w = mountCard({
      rows: [
        { key: 'type', label: 'type', value: 'Windows Desktop' },
        { key: 'status', label: 'status', value: 'In Use', color: '#0f0' },
        { key: 'managed_by', label: 'managed_by', userId: 7 },
      ],
    })
    expect(w.find('[data-test="node-card-row-type"]').text()).toContain('Windows Desktop')
    const status = w.find('[data-test="node-card-row-status"]')
    expect(status.text()).toContain('In Use')
    expect(status.findComponent({ name: 'FlotoDot' }).props('bg')).toBe('#0f0')
    const managed = w.find('[data-test="node-card-row-managed_by"]')
    expect(managed.findComponent({ name: 'FlotoUserDrawer' }).props('userId')).toBe(7)
  })

  it('omits the row section entirely with no rows and nothing loading', () => {
    const w = mountCard()
    expect(w.findAll('[data-test^="node-card-row-"]')).toHaveLength(0)
    expect(w.find('.fa-spin').exists()).toBe(false)
  })

  it('shows a spinner while rows load', () => {
    expect(mountCard({ loading: true }).find('.fa-spin').exists()).toBe(true)
  })

  it('offers the open action only when allowed, and emits open', async () => {
    expect(mountCard().find('[data-test="node-card-open"]').exists()).toBe(false)
    const w = mountCard({ canOpen: true })
    await w.find('[data-test="node-card-open"]').trigger('click')
    await flushPromises()
    expect(w.emitted('open')).toHaveLength(1)
  })

  it('counter-scales against the canvas zoom', () => {
    viewport.value = { zoom: 0.5 }
    expect(mountCard().find(CARD).attributes('style')).toContain('scale(2)')
  })
})
